const {createHash}=require('node:crypto')
const {createReadStream}=require('node:fs')
const {lstat,mkdir,mkdtemp,readFile,realpath,rename,rm,writeFile}=require('node:fs/promises')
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

async function inspect(job,slot,root){
 const entry=await optional(()=>lstat(slot))
 if(!entry)return
 if(!entry.isDirectory())throw Error('Invalid batch checkpoint: '+job.source)
 const receipt=await readJson(path.join(slot,'receipt.json'))
 const row=receipt?.row
 if(!row||row.source!==job.source||row.report!==job.report||!Number.isInteger(row.exitCode)||
    !states.includes(row.status)||states[row.exitCode]!==row.status||!isHash(receipt.reportHash))
  throw Error('Invalid batch checkpoint: '+job.source)
 if(!equal(receipt.input,await inputFingerprint(job.input)))throw Error('Archive changed since its checkpoint: '+job.source)

 const visible=await reportDirectory(root,job.report,false)
 const output=visible?await reportHash(path.join(root,job.report)):undefined
 const saved=path.join(slot,'report.json')
 const actual=output??await reportHash(saved)??await reportHash(path.join(root,job.report))
 if(actual!==receipt.reportHash)throw Error('Checkpoint report is missing or changed: '+job.report)
 return receipt
}

async function publish(job,slot,root,receipt){
 await reportDirectory(root,job.report,true)
 const output=path.join(root,job.report)
 const existing=await reportHash(output)
 if(existing===receipt.reportHash)return
 if(existing!==undefined)throw Error('Checkpoint report changed: '+job.report)
 try{await rename(path.join(slot,'report.json'),output)}
 catch(error){if(await reportHash(output)!==receipt.reportHash)throw error}
}

async function calculate(job,slot,state,root,makeReport){
 const work=await mkdtemp(path.join(state,'work-'))
 try{
  const input=await inputFingerprint(job.input)
  const staged=path.join(work,'report.json')
  const row=await makeReport(job,staged)
  if(!equal(input,await inputFingerprint(job.input))||(!input.sha256&&row.exitCode!==2))
   throw Error('Archive changed during recalculation: '+job.source)
  const receipt={input,row,reportHash:await hash(staged)}
  await writeFile(path.join(work,'receipt.json'),JSON.stringify(receipt)+'\n',{flag:'wx'})
  try{
   // A nonempty directory is a write-once checkpoint, even if two resumes overlap.
   await rename(work,slot)
   return receipt
  }catch(error){
   const winner=await inspect(job,slot,root)
   if(winner)return winner
   throw error
  }
 }finally{await rm(work,{recursive:true,force:true})}
}

async function folderRun(directory,jobs,{appVersion,selected,methods,resume,explicitMethods},makeReport){
 if(!resume)await mkdir(directory)
 const root=await realpath(directory)
 const state=path.join(root,'batch-state')
 const planPath=path.join(state,'plan.json')
 const queue=jobs.map(({source,report})=>({source,report}))
 const plan={format:'analytics-studio-folder-batch',version:1,appVersion,methods:selected,queue}
 if(resume){
  await verifyDirectory(state)
  const saved=await readJson(planPath)
  if(!explicitMethods&&Array.isArray(saved?.methods)&&saved.methods.length&&
     new Set(saved.methods).size===saved.methods.length&&saved.methods.every(method=>methods.includes(method)))
   plan.methods=saved.methods
  if(!equal(saved,plan))throw Error('Batch checkpoint does not match this archive tree, method selection, or application version.')
 }else{
  await mkdir(state)
  const pending=path.join(state,'plan.json.tmp')
  await writeFile(pending,JSON.stringify(plan)+'\n',{flag:'wx'})
  await rename(pending,planPath)
 }

 const slots=jobs.map((_,index)=>path.join(state,'job-'+(index+1)))
 const receipts=[]
 // Validate existing results before writing any new reports.
 for(const [index,job] of jobs.entries())receipts.push(await inspect(job,slots[index],root))
 const reused=receipts.filter(Boolean).length
 const projects=[]
 for(const [index,job] of jobs.entries()){
  const slot=slots[index]
  const receipt=receipts[index]??await calculate(job,slot,state,root,(entry,file)=>makeReport(entry,plan.methods,file))
  await publish(job,slot,root,receipt)
  projects.push(receipt.row)
 }
 return {projects,selected:plan.methods,reused}
}

module.exports=folderRun
