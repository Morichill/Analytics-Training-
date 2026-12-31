const {createHash}=require('node:crypto')
const {createReadStream}=require('node:fs')
const {lstat,mkdir,mkdtemp,readFile,readdir,realpath,rename,rm,writeFile}=require('node:fs/promises')
const path=require('node:path')
const {isDeepStrictEqual:equal}=require('node:util')

const states=['match','needs_review','error']
const isHash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)

async function optional(operation){
 try{return await operation()}
 catch(error){if(error.code!=='ENOENT')throw error}
}

async function hash(filename){
 const digest=createHash('sha256')
 for await(const chunk of createReadStream(filename))digest.update(chunk)
 return digest.digest('hex')
}

async function inputFingerprint(filename){
 try{return {sha256:await hash(filename)}}
 catch(error){
  if(!error.code)throw error
  return {error:error.code}
 }
}

async function reportHash(filename){
 const entry=await optional(()=>lstat(filename))
 if(!entry)return
 if(!entry.isFile())throw Error('Not a regular report file: '+filename)
 return optional(()=>hash(filename))
}

async function verifyDirectory(directory){
 if(!(await lstat(directory)).isDirectory())throw Error('Not a regular batch directory: '+directory)
}

async function readJson(filename){
 if(!(await lstat(filename)).isFile())throw Error('Not a regular checkpoint file: '+filename)
 return JSON.parse(await readFile(filename,'utf8'))
}

async function reportDirectory(root,report,create){
 let directory=root
 for(const part of report.split('/').slice(0,-1)){
  directory=path.join(directory,part)
  if(create)await mkdir(directory).catch(error=>{if(error.code!=='EEXIST')throw error})
  const entry=await optional(()=>lstat(directory))
  if(!entry)return
  if(!entry.isDirectory())throw Error('Not a regular report directory: '+directory)
 }
 return directory
}

function batchSummary(projects,methods,appVersion){
 const totals={total:projects.length,match:0,needs_review:0,error:0}
 for(const project of projects)totals[project.status]++
 const exitCode=totals.error?2:totals.needs_review?1:0
 return {format:'analytics-studio-cli-batch-summary',version:1,appVersion,methods,totals,exitCode,projects}
}

async function generations(state,count){
 const slots=Array.from({length:count},()=>[])
 for(const name of await readdir(state)){
  if(!name.startsWith('job-'))continue
  const match=/^job-([1-9]\d*)(?:\.retry-([1-9]\d*))?$/.exec(name)
  const list=match&&slots[Number(match[1])-1]
  if(!list)throw Error('Unexpected checkpoint: '+name)
  list.push({index:Number(match[2]??0),slot:path.join(state,name)})
 }
 for(const list of slots){
  list.sort((a,b)=>a.index-b.index)
  if(list.some((entry,index)=>entry.index!==index))throw Error('Incomplete retry history: '+list[0].slot)
 }
 return slots
}

async function readReceipt(job,slot){
 await verifyDirectory(slot)
 const receipt=await readJson(path.join(slot,'receipt.json'))
 const row=receipt?.row
 if(!row||row.source!==job.source||row.report!==job.report||!Number.isInteger(row.exitCode)||
    !states.includes(row.status)||states[row.exitCode]!==row.status||!isHash(receipt.reportHash))
  throw Error('Invalid batch checkpoint: '+job.source)
 return receipt
}

async function validateReport(job,filename,receipt,methods){
 const body=await readJson(filename)
 const {row}=receipt
 const valid=row.status==='error'
  ?body.format==='analytics-studio-cli-project-failure'&&body.source===job.source&&
    body.error&&equal(body.error,row.error)&&!row.project
  :body.format==='analytics-studio-cli-recalculation'&&equal(body.methods,methods)&&
    body.project&&equal(body.project,row.project)&&!row.error&&Array.isArray(body.results)&&
    body.results.length>0&&body.results.every(result=>result.state==='match')===(row.status==='match')
 if(!valid)throw Error('Checkpoint status does not match report: '+job.source)
}

async function inspect(job,slot,root,retryErrors,methods){
 const receipt=await readReceipt(job,slot)
 if(!(retryErrors&&receipt.row.status==='error')&&!equal(receipt.input,await inputFingerprint(job.input)))
  throw Error('Archive changed since its checkpoint: '+job.source)
 const visible=await reportDirectory(root,job.report,false)
 const output=path.join(root,job.report)
 const saved=path.join(slot,'report.json')
 let filename=output
 if(!visible||await reportHash(output)!==receipt.reportHash){
  const staged=await reportHash(saved)
  const current=await reportHash(output)
  if(current!==receipt.reportHash){
   if(staged!==receipt.reportHash||(current!==undefined&&current!==receipt.previousHash))
    throw Error('Checkpoint report is missing or changed: '+job.report)
   filename=saved
  }
 }
 await validateReport(job,filename,receipt,methods)
 return receipt
}

async function verifySummary(root,entries,methods,versions){
 const file=path.join(root,'summary.json')
 if(!await optional(()=>lstat(file)))return
 const summary=await readJson(file)
 const rows=summary.projects
 const invalid=()=>Error('Existing batch summary differs from its checkpoints.')
 if(!Array.isArray(rows)||rows.length!==entries.length||!versions.includes(summary.appVersion))throw invalid()
 for(const [i,{job,history,receipt}] of entries.entries()){
  if(!receipt)throw invalid()
  if(equal(rows[i],receipt.row))continue
  // An interrupted repair can leave a summary describing an earlier failed attempt.
  if(rows[i]?.status!=='error')throw invalid()
  let found=false
  for(const previous of history.slice(0,-1)){
   const saved=await readReceipt(job,previous.slot)
   if(equal(saved.row,rows[i])){found=true;break}
  }
  if(!found)throw invalid()
 }
 if(!equal(summary,batchSummary(rows,methods,summary.appVersion)))throw invalid()
}

async function publish(job,slot,root,receipt){
 await reportDirectory(root,job.report,true)
 const output=path.join(root,job.report)
 const existing=await reportHash(output)
 if(existing===receipt.reportHash){
  if(receipt.previousHash===existing)await rm(path.join(slot,'report.json'),{force:true})
  return
 }
 if(existing!==undefined&&existing!==receipt.previousHash)throw Error('Checkpoint report changed: '+job.report)
 try{await rename(path.join(slot,'report.json'),output)}
 catch(error){if(await reportHash(output)!==receipt.reportHash)throw error}
}

async function calculate(job,slot,state,root,methods,makeReport,previousHash){
 const work=await mkdtemp(path.join(state,'work-'))
 try{
  const input=await inputFingerprint(job.input)
  const staged=path.join(work,'report.json')
  const row=await makeReport(job,staged)
  if(!equal(input,await inputFingerprint(job.input))||(!input.sha256&&row.exitCode!==2))
   throw Error('Archive changed during recalculation: '+job.source)
  const receipt={input,row,reportHash:await hash(staged),previousHash}
  await writeFile(path.join(work,'receipt.json'),JSON.stringify(receipt)+'\n',{flag:'wx'})
  try{
   // A nonempty directory is a write-once checkpoint, even if two resumes overlap.
   await rename(work,slot)
   return receipt
  }catch(error){
   if(!await optional(()=>lstat(slot)))throw error
   return inspect(job,slot,root,false,methods)
  }
 }finally{await rm(work,{recursive:true,force:true})}
}

async function folderRun(directory,jobs,{appVersion,selected,methods,resume,retryErrors,only=[],dryRun,explicitMethods},makeReport){
 if(!resume&&!retryErrors)await mkdir(directory)
 const root=await realpath(directory)
 const state=path.join(root,'batch-state')
 const planPath=path.join(state,'plan.json')
 const queue=jobs.map(({source,report})=>({source,report}))
 const plan={format:'analytics-studio-folder-batch',version:1,appVersion,methods:selected,queue}
 const versions=['0.74.1','0.75.0',appVersion]
 if(resume||retryErrors){
  await verifyDirectory(state)
  const saved=await readJson(planPath)
  if(!explicitMethods&&Array.isArray(saved?.methods)&&saved.methods.length&&
     new Set(saved.methods).size===saved.methods.length&&saved.methods.every(method=>methods.includes(method)))
   plan.methods=saved.methods
  // The previous release used the same replay engine and checkpoint format.
  if(versions.includes(saved?.appVersion))plan.appVersion=saved.appVersion
  if(!equal(saved,plan))throw Error('Batch checkpoint does not match this archive tree, method selection, or application version.')
 }else{
  await mkdir(state)
  const pending=path.join(state,'plan.json.tmp')
  await writeFile(pending,JSON.stringify(plan)+'\n',{flag:'wx'})
  await rename(pending,planPath)
 }

 const entries=[]
 const histories=await generations(state,jobs.length)
 const requested=new Set(only)
 const missing=new Set(requested)
 for(const [index,job] of jobs.entries()){
  const base=path.join(state,'job-'+(index+1))
  const history=histories[index]
  const checkpoint=history.at(-1)??{slot:base,index:0}
  const receipt=history.length?await inspect(job,checkpoint.slot,root,retryErrors,plan.methods):undefined
  if(retryErrors&&!receipt)throw Error('Resume the incomplete batch before retrying errors.')
  const retry=retryErrors&&receipt.row.status==='error'&&(!requested.size||requested.has(job.source))
  if(retry)missing.delete(job.source)
  entries.push({base,...checkpoint,job,receipt,history,retry})
 }
 if(missing.size)throw Error('Expected failed archive paths from summary.json: '+[...missing].join(', '))
 if(resume||retryErrors)await verifySummary(root,entries,plan.methods,versions)
 if(dryRun){
  const projects=entries.map(({job,receipt,retry,index})=>({
   source:job.source,report:job.report,status:receipt.row.status,action:retry?'retry':'keep',
   attempts:index+1,error:receipt.row.error
  }))
  const retry=projects.filter(row=>row.action==='retry').length
  return {preview:{format:'analytics-studio-retry-preview',version:1,appVersion,methods:plan.methods,
   totals:{total:projects.length,retry,keep:projects.length-retry},projects}}
 }
 const projects=[]
 let reused=0,retried=0
 for(const {base,slot,index,job,receipt,retry} of entries){
  const run=(entry,file)=>makeReport(entry,plan.methods,file)
  if(retry){
   await publish(job,slot,root,receipt)
   const next=base+'.retry-'+(index+1)
   const replacement=await calculate(job,next,state,root,plan.methods,run,receipt.reportHash)
   await publish(job,next,root,replacement)
   projects.push(replacement.row)
   retried++
  }else{
   const result=receipt??await calculate(job,slot,state,root,plan.methods,run)
   await publish(job,slot,root,result)
   projects.push(result.row)
   if(receipt)reused++
  }
 }
 return {projects,selected:plan.methods,reused,retried,refreshSummary:
  plan.appVersion!==appVersion||retried>0||entries.some(entry=>entry.index>0)}
}

module.exports={folderRun,batchSummary}
