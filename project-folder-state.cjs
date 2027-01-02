const {createHash}=require('node:crypto')
const {createServer}=require('node:net')
const {once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const {summary:batchSummary}=require('./batch-summary')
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

// Kernel-owned IPC names disappear when the owning process exits, including on an
// interrupted batch. There is no lock file to copy, reclaim or remove on dry runs.
async function withFolderLock(directory,{timeout=600,onWait,shouldStop},operation){
 const absolute=path.resolve(directory)
 let root=await optional(()=>realpath(absolute))
 if(!root)root=path.join(await realpath(path.dirname(absolute)),path.basename(absolute))
 const key=process.platform==='win32'?root.toLowerCase():root
 const id=createHash('sha256').update(key).digest('hex')
 const endpoint=process.platform==='win32'?'\\\\.\\pipe\\analytics-batch-'+id:'\0analytics-batch-'+id
 const deadline=performance.now()+timeout*1000
 let waited=false
 for(;;){
  if(shouldStop?.())throw Object.assign(Error('Stopped while waiting for the folder.'),{code:'stopped-before-start'})
  const guard=createServer(client=>client.destroy())
  try{
   guard.listen({path:endpoint,exclusive:true})
   await once(guard,'listening')
  }catch(error){
   if(error.code!=='EADDRINUSE')throw error
   const remaining=deadline-performance.now()
   if(remaining<=0)throw Error('Output directory is busy. Another folder batch is active: '+root)
   if(!waited&&onWait)await onWait()
   waited=true
   await delay(Math.min(remaining,150))
   continue
  }
  try{
   return await operation(root)
  }finally{
   await new Promise(resolve=>guard.close(resolve))
  }
 }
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

function validateReport(job,bytes,receipt,methods){
 const body=JSON.parse(bytes.toString('utf8'))
 const {row}=receipt
 const valid=row.status==='error'
  ?body.format==='analytics-studio-cli-project-failure'&&body.source===job.source&&
    body.error&&equal(body.error,row.error)&&!row.project
  :body.format==='analytics-studio-cli-recalculation'&&equal(body.methods,methods)&&
    body.project&&equal(body.project,row.project)&&!row.error&&Array.isArray(body.results)&&
    body.results.length>0&&body.results.every(result=>result.state==='match')===(row.status==='match')
 if(!valid)throw Error('Checkpoint status does not match report: '+job.source)
}

async function checkedReport(filename){
 const entry=await optional(()=>lstat(filename))
 if(!entry)return
 if(!entry.isFile())throw Error('Not a regular report file: '+filename)
 const bytes=await readFile(filename)
 return {bytes,digest:createHash('sha256').update(bytes).digest('hex')}
}

async function inspect(job,slot,root,retryErrors,methods,verifyInput=true){
 const receipt=await readReceipt(job,slot)
 if(verifyInput&&!(retryErrors&&receipt.row.status==='error')&&!equal(receipt.input,await inputFingerprint(job.input)))
  throw Error('Archive changed since its checkpoint: '+job.source)
 const visible=await reportDirectory(root,job.report,false)
 const output=visible?await checkedReport(path.join(root,job.report)):undefined
 const pending=output?.digest!==receipt.reportHash
 if(pending&&output&&output.digest!==receipt.previousHash)
  throw Error('Checkpoint report is missing or changed: '+job.report)
 const report=pending?await checkedReport(path.join(slot,'report.json')):output
 if(report?.digest!==receipt.reportHash)throw Error('Checkpoint report is missing or changed: '+job.report)
 validateReport(job,report.bytes,receipt,methods)
 return {receipt,pending}
}

async function verifySummary(root,entries,methods,versions){
 const file=path.join(root,'summary.json')
 const recovered=new Set()
 if(!await optional(()=>lstat(file)))return recovered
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
  // Only a proven, older error in the still-visible summary permits reuse
  // of a selected path whose new checkpoint already succeeded.
  if(receipt.row.status!=='error')recovered.add(job.source)
 }
 if(!equal(summary,batchSummary(rows,methods,summary.appVersion)))throw invalid()
 return recovered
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

async function calculate(job,slot,state,makeReport,previousHash,approvedInput){
 const input=await inputFingerprint(job.input)
 if(approvedInput&&!equal(input,approvedInput))throw previewChanged()
 const work=await mkdtemp(path.join(state,'work-'))
 try{
  const staged=path.join(work,'report.json')
  const row=await makeReport(job,staged)
  if(!equal(input,await inputFingerprint(job.input))||(!input.sha256&&row.exitCode!==2))
   throw Error('Archive changed during recalculation: '+job.source)
  const receipt={input,row,reportHash:await hash(staged),previousHash}
  await writeFile(path.join(work,'receipt.json'),JSON.stringify(receipt)+'\n',{flag:'wx'})
  // The committed slot remains recoverable if publication is interrupted.
  await rename(work,slot)
  return receipt
 }finally{await rm(work,{recursive:true,force:true})}
}

const continuationFormat='analytics-studio-desktop-retry'
const continuationName='desktop-retry.json'
const supportedVersions=appVersion=>['0.74.1','0.75.0','0.76.0','0.77.0','0.77.1','0.78.0','0.79.0','0.79.1','0.80.0','0.80.1','0.80.2','0.81.0',appVersion]

async function readContinuation(filename,methods,jobs){
 if(!await optional(()=>lstat(filename)))return
 const saved=await readJson(filename)
 const allowed=new Set(jobs.map(job=>job.source))
 const seen=new Set()
 if(saved?.format!==continuationFormat||saved.version!==1||!equal(saved.methods,methods)||
    !Array.isArray(saved.archives)||!saved.archives.length)
  throw Error('Invalid saved desktop retry.')
 for(const archive of saved.archives){
  if(!allowed.has(archive?.source)||seen.has(archive.source)||
     !Number.isSafeInteger(archive.generation)||archive.generation<0)
   throw Error('Invalid archive in the saved desktop retry.')
  seen.add(archive.source)
 }
 return saved
}

async function saveContinuation(state,filename,methods,archives){
 const temp=await mkdtemp(path.join(state,'work-'))
 try{
  const file=path.join(temp,'desktop-retry.json')
  await writeFile(file,JSON.stringify({format:continuationFormat,version:1,methods,archives})+'\n',{flag:'wx'})
  await rename(file,filename)
 }finally{await rm(temp,{recursive:true,force:true})}
}

function continuationError(code,message){
 return Object.assign(Error(message),{code})
}

function previewChanged(){
 return Object.assign(Error('The queue or an archive changed after preview.'),{code:'preview-changed'})
}

async function folderRun(directory,jobs,options,makeReport){
 const {appVersion,selected,methods,resume,retryErrors,only=[],dryRun,explicitMethods,
  approval,onProgress=()=>{},shouldStop=()=>false}=options
 if(!resume&&!retryErrors)await mkdir(directory)
 const root=await realpath(directory)
 const state=path.join(root,'batch-state')
 const planPath=path.join(state,'plan.json')
 const queue=jobs.map(({source,report})=>({source,report}))
 const plan={format:'analytics-studio-folder-batch',version:1,appVersion,methods:selected,queue}
 const versions=supportedVersions(appVersion)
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

 const continuationFile=path.join(state,continuationName)
 const savedRetry=approval?await readContinuation(continuationFile,plan.methods,jobs):undefined
 if(approval?.resume&&!savedRetry)
  throw continuationError('no-continuation','This report folder has no saved desktop retry.')
 if(savedRetry&&!approval.resume)
  throw continuationError('resume-required','This report folder has a saved retry. Resume it from the project queue.')
 const generationsAtStart=new Map(savedRetry?.archives.map(({source,generation})=>[source,generation]))
 const entries=[]
 const histories=await generations(state,jobs.length)
 const requested=new Set(savedRetry?generationsAtStart.keys():only)
 const missing=new Set(requested)
 onProgress({phase:'checking',completed:0,total:jobs.length})
 for(const [index,job] of jobs.entries()){
  const base=path.join(state,'job-'+(index+1))
  const history=histories[index]
  const checkpoint=history.at(-1)??{slot:base,index:0}
  const {receipt,pending}=history.length?await inspect(job,checkpoint.slot,root,retryErrors,plan.methods):{}
  if(retryErrors&&!receipt)throw Error('Resume the incomplete batch before retrying errors.')
  const initial=generationsAtStart.get(job.source)
  if(initial!==undefined&&initial>=history.length)throw Error('Missing checkpoint for saved retry: '+job.source)
  const completed=initial!==undefined&&checkpoint.index>initial
  const retry=retryErrors&&!completed&&receipt.row.status==='error'&&(!requested.size||requested.has(job.source))
  if(retry||completed)missing.delete(job.source)
  entries.push({base,...checkpoint,job,receipt,history,retry,pending,completed})
  onProgress({phase:'checking',completed:index+1,total:jobs.length})
 }
 if(resume||retryErrors){
  const recovered=await verifySummary(root,entries,plan.methods,versions)
  for(const source of recovered)missing.delete(source)
 }
 if(missing.size)throw Error('Expected failed archive paths from summary.json: '+[...missing].join(', '))
 let token
 if(approval){
  const digest=createHash('sha256')
  digest.update(JSON.stringify([plan,savedRetry]))
  for(const entry of entries){
   if(entry.retry)entry.approvedInput=await inputFingerprint(entry.job.input)
   digest.update(JSON.stringify([entry.job.source,entry.index,entry.receipt?.reportHash,
    entry.pending,entry.retry,entry.approvedInput]))
  }
  token=digest.digest('hex')
  if(!dryRun&&token!==approval.token)throw previewChanged()
 }
 const completedEarlier=entries.filter(entry=>entry.completed).length
 const remaining=entries.filter(entry=>entry.retry)
 if(dryRun){
  const projects=entries.map(({job,receipt,retry,index})=>({
   source:job.source,report:job.report,status:receipt.row.status,action:retry?'retry':'keep',
   attempts:index+1,error:receipt.row.error
  }))
  const retry=remaining.length
  const continuation=savedRetry?{sources:[...requested],completed:completedEarlier}:undefined
  return {token,preview:{format:'analytics-studio-retry-preview',version:1,appVersion,methods:plan.methods,
   totals:{total:projects.length,retry,keep:projects.length-retry},projects,continuation}}
 }
 if(approval&&!savedRetry&&remaining.length){
  const archives=remaining.map(({job,index})=>({source:job.source,generation:index}))
  await saveContinuation(state,continuationFile,plan.methods,archives)
 }
 const projects=[]
 let reused=0,retried=0
 const total=completedEarlier+remaining.length
 const progress=(source,status)=>onProgress({phase:'running',completed:completedEarlier+retried,total,source,status})
 progress()
 for(const {base,slot,index,job,receipt,retry,pending,approvedInput} of entries){
  const run=(entry,file)=>makeReport(entry,plan.methods,file)
  if(pending)await publish(job,slot,root,receipt)
  if(retry&&!shouldStop()){
   const next=base+'.retry-'+(index+1)
   progress(job.source)
   const replacement=await calculate(job,next,state,run,receipt.reportHash,approvedInput)
   await publish(job,next,root,replacement)
   projects.push(replacement.row)
   retried++
   progress(job.source,replacement.row.status)
  }else if(receipt){
   projects.push(receipt.row)
   reused++
  }else{
   const result=await calculate(job,slot,state,run)
   await publish(job,slot,root,result)
   projects.push(result.row)
  }
 }
 const paused=!!approval&&retried<remaining.length
 return {projects,selected:plan.methods,reused,retried,paused,completed:completedEarlier+retried,total,
  continuationFile:approval?continuationFile:undefined,refreshSummary:
  plan.appVersion!==appVersion||retried>0||entries.some(entry=>entry.index>0)}
}

// Report-side validation is also used before a portable snapshot is copied.
// A later resume still checks the fingerprints of the actual input archives.
async function inspectFolderReports(root,summary,appVersion,collectFiles=true){
 if(!summary.folder)throw Error('Only folder batches have portable checkpoints.')
 const state=path.join(root,'batch-state')
 await verifyDirectory(state)
 const queue=summary.projects.map(({source,report})=>({source,report}))
 const saved=await readContinuation(path.join(state,continuationName),summary.methods,queue)
 const plan=await readJson(path.join(state,'plan.json'))
 const versions=supportedVersions(appVersion)
 if(!versions.includes(plan?.appVersion)||!equal(plan,{
  format:'analytics-studio-folder-batch',version:1,appVersion:plan.appVersion,methods:summary.methods,queue
 }))throw Error('The saved retry belongs to a different archive tree or version.')
 const histories=await generations(state,queue.length)
 const bySource=new Map(saved?.archives.map(({source,generation})=>[source,generation]))
 const entries=[],files=['summary.json','batch-state/plan.json']
 if(saved)files.push('batch-state/'+continuationName)
 let completed=0
 for(const [index,job] of queue.entries()){
  const history=histories[index]
  const latest=history.at(-1)
  if(!latest)throw Error('Missing checkpoint: '+job.source)
  const {receipt}=await inspect(job,latest.slot,root,true,plan.methods,false)
  const generation=bySource.get(job.source)
  if(generation!==undefined){
   if(generation>latest.index)throw Error('Missing checkpoint for saved retry: '+job.source)
   if(generation<latest.index)completed++
  }
  entries.push({job,history,receipt})
  if(collectFiles){
   const visible=await reportDirectory(root,job.report,false)
   if(visible&&await optional(()=>lstat(path.join(root,job.report))))files.push(job.report)
   for(const entry of history){
    const recorded=await readReceipt(job,entry.slot)
    const slot='batch-state/'+path.basename(entry.slot)
    files.push(slot+'/receipt.json')
    const staged=await checkedReport(path.join(entry.slot,'report.json'))
    if(staged){
     if(staged.digest!==recorded.reportHash)throw Error('Staged report has changed: '+job.report)
     validateReport(job,staged.bytes,recorded,plan.methods)
     files.push(slot+'/report.json')
    }
   }
  }
 }
 await verifySummary(root,entries,plan.methods,versions)
 const continuation=saved?{completed,total:saved.archives.length,
  summary:batchSummary(entries.map(e=>e.receipt.row),plan.methods,summary.appVersion)}:undefined
 return {files,continuation}
}

async function inspectContinuation(root,summary,appVersion){
 if(!summary.folder)return
 const state=path.join(root,'batch-state')
 if(!await optional(()=>lstat(state)))return
 await verifyDirectory(state)
 if(!await optional(()=>lstat(path.join(state,continuationName))))return
 return (await inspectFolderReports(root,summary,appVersion,false)).continuation
}

module.exports={folderRun,withFolderLock,inspectContinuation,inspectFolderReports}
