const assert=require('node:assert/strict')
const {spawn,spawnSync}=require('node:child_process')
const {once}=require('node:events')
const {setTimeout:delay}=require('node:timers/promises')
const path=require('node:path')
const fs=require('node:fs/promises')
const SampleProject=require('../project')
const ProjectReplay=require('../project-replay')
const {withFolderLock}=require('../project-folder-state.cjs')

const methods=['camera','xrd','rings','powder','pattern','spots','grains','blind','penta','gan','sic','tin','measure','petro','rbs','ion','transport','scan','lab']

function invocation(executable,args){
 const directory=path.dirname(executable)
 const bundle=path.join(directory,'resources','app','lab','project-cli.cjs')
 const windows=process.platform==='win32'
 const command=windows?executable:path.join(directory,'analytics-replay')
 const env={...process.env}
 if(windows)env.ELECTRON_RUN_AS_NODE='1'
 delete env.DISPLAY
 delete env.WAYLAND_DISPLAY
 return {command,args:windows?[bundle,...args]:args,env}
}

function launcher(executable){
 return (args,status)=>{
  const command=invocation(executable,args)
  const timeout=['--batch','--batch-dir'].includes(args[0])?360000:120000
  const result=spawnSync(command.command,command.args,{env:command.env,encoding:'utf8',timeout,maxBuffer:16*1024*1024})
  assert.equal(result.status,status,result.stderr||String(result.error??''))
  return result.stdout
 }
}

async function checkReport(archive,raw,gui){
 const {project}=await SampleProject.unpack(new Blob([await fs.readFile(archive)]))
 const report=JSON.parse(raw)
 assert.equal(report.format,'analytics-studio-cli-recalculation')
 assert.equal(report.version,1)
 assert.deepEqual(report.methods,methods)
 assert.deepEqual(report.project,{id:project.id,name:project.name})
 assert.equal(report.results.length,project.results.length)
 assert.deepEqual(report.results.map(({files,recipe,computed,...result})=>result),gui.results)
 for(const [index,result] of report.results.entries()){
  const entry=project.results[index]
  assert.deepEqual(result.files,entry.files)
  assert.deepEqual(result.recipe,entry.recipe)
  if(['match','different','shape'].includes(result.state)){
   assert.equal(result.computed.rows.length,result.rows)
   assert(result.computed.columns.length)
  }else assert.equal(result.computed,undefined)
 }
 return report
}

function batchArgs(archives,directory,...options){
 return ['--batch','--output-dir',directory,...options,'--',...archives]
}

async function checkBatch(run,root,archive,mixed,raw,mixedRaw){
 const invalid=path.resolve(root,'invalid.asproj'),directory=path.resolve(root,'cli-batch')
 const corrupted=await fs.readFile(archive)
 corrupted[corrupted.length-1]^=1
 await fs.writeFile(invalid,corrupted)
 const args=batchArgs([archive,invalid,mixed],directory)
 const rawSummary=run(args,2)
 const summary=JSON.parse(rawSummary)
 assert.equal(summary.format,'analytics-studio-cli-batch-summary')
 assert.equal(summary.version,1)
 assert.equal(summary.appVersion,JSON.parse(raw).appVersion)
 assert.equal(summary.exitCode,2)
 assert.deepEqual(summary.totals,{total:3,match:1,needs_review:1,error:1})
 assert.deepEqual(summary.methods,methods)
 assert.deepEqual(summary.projects.map(({source,report,status,exitCode})=>[source,report,status,exitCode]),[
  ['sample.asproj','project-001.json','match',0],
  ['invalid.asproj','project-002.json','error',2],
  ['mixed.asproj','project-003.json','needs_review',1]
 ])
 assert.deepEqual(summary.projects[0].project,JSON.parse(raw).project)
 assert.deepEqual(summary.projects[2].project,JSON.parse(mixedRaw).project)
 assert.equal(summary.projects[1].error.code,'invalid_original_digest')
 const read=name=>fs.readFile(path.join(directory,name),'utf8')
 assert.equal(await read('project-001.json'),raw)
 assert.equal(await read('project-003.json'),mixedRaw)
 assert.deepEqual(JSON.parse(await read('project-002.json')),{
  format:'analytics-studio-cli-project-failure',version:1,appVersion:summary.appVersion,source:'invalid.asproj',error:summary.projects[1].error
 })
 assert.equal(await read('summary.json'),rawSummary)
 assert.equal(run(args,2),'')
 assert.equal(await read('summary.json'),rawSummary)

 const duplicate=path.resolve(root,'batch-input','sample.asproj')
 await fs.mkdir(path.dirname(duplicate),{recursive:true})
 await fs.copyFile(mixed,duplicate)
 const filtered=path.resolve(root,'cli-batch-filtered')
 const selection=['--method','camera']
 const filteredSummary=JSON.parse(run(batchArgs([archive,duplicate],filtered,...selection),1))
 assert.deepEqual(filteredSummary.methods,['camera'])
 assert.deepEqual(filteredSummary.projects.map(({source,status})=>[source,status]),[['sample.asproj','match'],['sample.asproj','needs_review']])
 assert.deepEqual(filteredSummary.totals,{total:2,match:1,needs_review:1,error:0})
 for(const {report} of filteredSummary.projects){
  const payload=JSON.parse(await fs.readFile(path.join(filtered,report),'utf8'))
  assert.deepEqual(payload.results.map(result=>result.method),['camera'])
 }
 const clean=path.resolve(root,'cli-batch-match')
 assert.equal(JSON.parse(run(batchArgs([archive],clean,...selection),0)).exitCode,0)
 console.log('Packaged batch CLI wrote a report for each project, preserved duplicate filenames, and continued after archive corruption.')
}

function folderArgs(input,output){
 return ['--batch-dir',input,'--output-dir',output]
}

async function checkFolderBatch(run,root,archive,mixed,raw,mixedRaw){
 const input=path.resolve(root,'folder-input'),output=path.resolve(root,'cli-folder')
 const clean='01 образец.asproj'
 const invalid='01 образец.json/глубже/повреждён.ASPROJ'
 const changed='02 серия/01 образец.asproj'
 for(const [original,relative] of [[archive,clean],[path.resolve(root,'invalid.asproj'),invalid],[mixed,changed]]){
  const destination=path.join(input,relative)
  await fs.mkdir(path.dirname(destination),{recursive:true})
  await fs.copyFile(original,destination)
 }
 await fs.writeFile(path.join(input,'не архив.txt'),'ignored')
 await fs.mkdir(path.join(input,'пустая папка'))

 const args=folderArgs(input,output)
 const rawSummary=run(args,2)
 const summary=JSON.parse(rawSummary)
 const read=relative=>fs.readFile(path.join(output,relative),'utf8')
 assert.equal(summary.exitCode,2)
 assert.deepEqual(summary.totals,{total:3,match:1,needs_review:1,error:1})
 assert.deepEqual(summary.projects.map(({source,report,status})=>[source,report,status]),[
  [clean,'reports/project-1.json','match'],
  [invalid,'reports/01 образец.json/глубже/повреждён.json','error'],
  [changed,'reports/02 серия/01 образец.json','needs_review']
 ])
 const [first,broken,last]=summary.projects
 assert.equal(await read(first.report),raw)
 assert.equal(await read(last.report),mixedRaw)
 const failure=JSON.parse(await read(broken.report))
 assert.equal(failure.source,invalid)
 assert.equal(failure.error.code,'invalid_original_digest')
 assert.deepEqual(failure.error,broken.error)
 assert.equal(await read('summary.json'),rawSummary)
 assert.equal(run(args,2),'')
 assert.equal(await read('summary.json'),rawSummary)
 assert.deepEqual((await fs.readdir(output)).sort(),['batch-state','reports','summary.json'])
 assert.equal(run(folderArgs(path.join(input,'пустая папка'),path.join(root,'no-reports')),2),'')
 await assert.rejects(fs.stat(path.join(root,'no-reports')),error=>error.code==='ENOENT')
 console.log('Folder batch preserved relative paths, duplicate names, and a conflicting folder name. The damaged archive got a diagnostic report.')
}

async function interruptFolder(executable,input,output,firstReport){
 const call=invocation(executable,[...folderArgs(input,output),'--method','camera'])
 const child=spawn(call.command,call.args,{env:call.env,stdio:['ignore','ignore','pipe']})
 let diagnostic=''
 child.stderr.setEncoding('utf8').on('data',chunk=>{diagnostic+=chunk})
 const closed=once(child,'close')
 try{
  const until=Date.now()+30000
  while(!await fs.stat(firstReport).then(()=>true,error=>{if(error.code==='ENOENT')return false;throw error})){
   assert.equal(child.exitCode,null,diagnostic)
   assert(Date.now()<until,'No report was committed before the interruption deadline')
   await delay(5)
  }
  assert(child.kill(),'The batch finished before interruption')
 }finally{
  if(!child.killed&&child.exitCode===null&&child.signalCode===null)child.kill()
  await closed
 }
 await assert.rejects(fs.stat(path.join(output,'summary.json')),error=>error.code==='ENOENT')
}

async function compareFolderReports(actual,expected){
 const filename='summary.json'
 const bytes=await fs.readFile(path.join(expected,filename),'utf8')
 const summary=JSON.parse(bytes)
 assert.equal(await fs.readFile(path.join(actual,filename),'utf8'),bytes)
 for(const {report} of summary.projects)assert.deepEqual(await fs.readFile(path.join(actual,report)),await fs.readFile(path.join(expected,report)),report)
}

async function checkErrorRetry(run,input,original,destination){
 const tree=path.join(destination,'input')
 const output=path.join(destination,'output')
 await fs.mkdir(destination,{recursive:true})
 await fs.cp(input,tree,{recursive:true})
 await fs.cp(original,output,{recursive:true,preserveTimestamps:true})
 const initial=JSON.parse(await fs.readFile(path.join(original,'summary.json'),'utf8'))
 const stable=initial.projects.filter(row=>row.status!=='error')
 const failed=initial.projects.find(row=>row.status==='error')
 assert.equal(initial.totals.error,1)
 const timestamps=await Promise.all(stable.map(async row=>(await fs.stat(path.join(output,row.report))).mtimeMs))
 const args=[...folderArgs(tree,output),'--retry-errors']
 const bad=path.join(tree,failed.source)
 const alternate=path.join(tree,'серия','01.asproj')
 assert.deepEqual(JSON.parse(run(args,2)).totals,initial.totals)
 const summaryPath=path.join(output,'summary.json')
 const prior=await fs.readFile(summaryPath)
 const failedReport=path.join(output,failed.report)
 const diagnostic=await fs.readFile(failedReport)
 const good=await fs.readFile(alternate)
 await fs.copyFile(alternate,bad)
 assert.equal(run([...folderArgs(tree,output),'--resume'],2),'')
 await fs.appendFile(alternate,'changed')
 assert.equal(run(args,2),'')
 assert.deepEqual(await fs.readFile(summaryPath),prior)
 await fs.writeFile(alternate,good)
 const summary=JSON.parse(run(args,0))
 assert.deepEqual(summary.totals,{total:25,match:25,needs_review:0,error:0})
 assert.equal(summary.projects.find(row=>row.source===failed.source).status,'match')
 const pending=path.join(output,'batch-state','job-'+(initial.projects.indexOf(failed)+1)+'.retry-2','report.json')
 await fs.rename(failedReport,pending)
 await fs.writeFile(failedReport,diagnostic)
 await fs.writeFile(summaryPath,prior)
 assert.deepEqual(JSON.parse(run([...folderArgs(tree,output),'--resume'],0)),summary)
 assert.equal(run(args,0),await fs.readFile(summaryPath,'utf8'))
 assert.equal(run([...folderArgs(tree,output),'--resume'],0),await fs.readFile(summaryPath,'utf8'))
 for(const [index,row] of stable.entries()){
  assert.equal((await fs.stat(path.join(output,row.report))).mtimeMs,timestamps[index])
  assert.deepEqual(await fs.readFile(path.join(output,row.report)),await fs.readFile(path.join(original,row.report)))
 }
 console.log('Error-only retry repaired one archive and preserved all 24 successful reports and timestamps.')
 return output
}

async function retrySnapshot(directory){
 const snapshot=[]
 for(const file of (await fs.readdir(directory,{recursive:true})).sort()){
  const full=path.join(directory,file)
  const stat=await fs.stat(full)
  snapshot.push([file,stat.mtimeMs,stat.isFile()?await fs.readFile(full):null])
 }
 return snapshot
}

// Simulate process death after committing A but before publishing its new
// report. Keep both the previous file and summary visible, as on disk.
async function interruptSelection(sourceDir,input,output,prepared,first,second){
 const transfer=path.resolve(sourceDir,'cli-interrupted-selection')
 await fs.cp(input,path.join(transfer,'input'),{recursive:true})
 const out=path.join(transfer,'output')
 await fs.cp(output,out,{recursive:true})
 const old=path.join(prepared,'output')
 await fs.copyFile(path.join(old,'summary.json'),path.join(out,'summary.json'))
 const plan=JSON.parse(await fs.readFile(path.join(out,'batch-state','plan.json'),'utf8'))
 const position=plan.queue.findIndex(entry=>entry.source===first)
 assert(position>=0)
 const report=plan.queue[position].report
 await fs.rename(path.join(out,report),path.join(out,'batch-state','job-'+(position+1)+'.retry-1','report.json'))
 await fs.copyFile(path.join(old,report),path.join(out,report))
 const list={format:'analytics-studio-retry-selection',version:1,methods:['camera'],sources:[first,second]}
 await fs.writeFile(path.join(transfer,'retry.json'),JSON.stringify(list))
}

async function resumeSelection(run,sourceDir,destination,complete){
 const transfer=path.resolve(sourceDir,'cli-interrupted-selection')
 const restored=path.resolve(destination,'cli-recovered-selection')
 await fs.cp(transfer,restored,{recursive:true})
 const output=path.join(restored,'output')
 const args=[...folderArgs(path.join(restored,'input'),output),'--retry-errors','--selection',path.join(restored,'retry.json')]
 const snapshot=await retrySnapshot(output)
 const preview=JSON.parse(run([...args,'--dry-run'],0))
 assert.deepEqual(preview.totals,{total:3,retry:1,keep:2})
 assert.equal(preview.projects.find(row=>row.source==='A/опыт.asproj').action,'keep')
 assert.equal(preview.projects.find(row=>row.source==='B/опыт.asproj').action,'retry')
 assert.deepEqual(await retrySnapshot(output),snapshot)
 assert.equal(run(args,0),await fs.readFile(path.join(complete,'summary.json'),'utf8'))
 await compareFolderReports(output,complete)
 const slots=await fs.readdir(path.join(output,'batch-state'))
 assert.equal(slots.filter(name=>name.endsWith('.retry-1')).length,2)
 assert(!slots.some(name=>name.endsWith('.retry-2')))
 const final=await retrySnapshot(output)
 assert.equal(run(args,2),'') // No stale summary remains to justify the selection.
 assert.deepEqual(await retrySnapshot(output),final)
 console.log('Interrupted retry selection: both original paths accepted, one staged report restored, one retry, no extra generations.')
}

async function checkSelectiveRetry(run,sourceDir,destination){
 const prepared=path.resolve(sourceDir,'cli-selective-initial')
 const input=path.resolve(destination,'cli-selective-input')
 const output=path.resolve(destination,'cli-selective-output')
 const first='A/опыт.asproj',second='B/опыт.asproj'
 const control='серия/01.asproj'
 if(sourceDir===destination){
  const tree=path.join(prepared,'input')
  for(const name of [first,second,control]){
   const file=path.join(tree,name)
   await fs.mkdir(path.dirname(file),{recursive:true})
   if(name===control)await fs.copyFile(path.join(sourceDir,'resume-input',control),file)
   else await fs.copyFile(path.join(sourceDir,'invalid.asproj'),file)
  }
  run([...folderArgs(tree,path.join(prepared,'output')),'--method','camera'],2)
 }
 await fs.cp(path.join(prepared,'input'),input,{recursive:true})
 await fs.cp(path.join(prepared,'output'),output,{recursive:true})
 const summaryFile=path.join(output,'summary.json')
 const initial=JSON.parse(await fs.readFile(summaryFile,'utf8'))
 assert.deepEqual(initial.totals,{total:3,match:1,needs_review:0,error:2})
 const untouched=path.join(output,initial.projects.find(row=>row.source===second).report)
 const original=await fs.readFile(untouched)
 const before=(await fs.stat(untouched)).mtimeMs
 const args=folderArgs(input,output)
 const retry=[...args,'--retry-errors']
 const selected=[...retry,'--only',first]
 await fs.copyFile(path.join(input,control),path.join(input,first))
 const snapshot=await retrySnapshot(output)
 const preview=JSON.parse(run([...selected,'--dry-run'],0))
 assert.deepEqual(preview.totals,{total:3,retry:1,keep:2})
 assert.deepEqual(preview.projects.map(({source,report,status,action})=>({source,report,status,action})),
  initial.projects.map(({source,report,status})=>({source,report,status,action:source===first?'retry':'keep'})))
 const both=JSON.parse(run([...selected,'--only',second,'--dry-run'],0))
 assert.deepEqual(both.totals,{total:3,retry:2,keep:1})
 for(const name of [control,'missing.asproj']){
  assert.equal(run([...selected,'--only',name],2),'')
 }
 const selection=path.resolve(destination,'cli-selective-selection.json')
 const fromFile=[...retry,'--selection',selection]
 const bundle={format:'analytics-studio-retry-selection',version:1,methods:['camera'],sources:[first]}
 const writeBundle=value=>fs.writeFile(selection,JSON.stringify(value))
 await fs.writeFile(selection,'{invalid')
 assert.equal(run(fromFile,2),'')
 for(const invalid of [
  {format:'other'},{version:2},{methods:['rings']},{sources:[]},{sources:[first,first]},
  {sources:['../'+first]},{sources:['/'+first]},{sources:['C:/'+first]},
  {sources:[first,control]},{sources:[first,'missing.asproj']}
 ]){
  await writeBundle({...bundle,...invalid})
  assert.equal(run(fromFile,2),'')
 }
 await writeBundle({...bundle,sources:[first,second]})
 assert.deepEqual(JSON.parse(run([...fromFile,'--dry-run'],0)).projects,both.projects)
 await writeBundle(bundle)
 assert.equal(run([...fromFile,'--only',first],2),'')
 assert.equal(run([...args,'--selection',selection],2),'')
 assert.deepEqual(JSON.parse(run([...fromFile,'--dry-run'],0)).projects,preview.projects)
 assert.deepEqual(await retrySnapshot(output),snapshot)
 const partial=JSON.parse(run(fromFile,2))
 assert.deepEqual(partial.totals,{total:3,match:2,needs_review:0,error:1})
 assert.equal(partial.projects.find(row=>row.source===first).status,'match')
 assert.equal(partial.projects.find(row=>row.source===second).status,'error')
 assert.deepEqual(await fs.readFile(untouched),original)
 assert.equal((await fs.stat(untouched)).mtimeMs,before)
 assert.deepEqual(JSON.parse(await fs.readFile(summaryFile,'utf8')),partial)
 await fs.copyFile(path.join(input,control),path.join(input,second))
 if(sourceDir===destination)await interruptSelection(sourceDir,input,output,prepared,first,second)
 const final=run(retry,0)
 assert.deepEqual(JSON.parse(final).totals,{total:3,match:3,needs_review:0,error:0})
 assert.equal(await fs.readFile(summaryFile,'utf8'),final)
 const altered=JSON.parse(final)
 altered.totals.match=0
 const damaged=JSON.stringify(altered)
 await fs.writeFile(summaryFile,damaged)
 assert.equal(run([...args,'--resume'],2),'')
 assert.equal(await fs.readFile(summaryFile,'utf8'),damaged)
 await fs.writeFile(summaryFile,final)
 await resumeSelection(run,sourceDir,destination,output)
 if(sourceDir!==destination)await compareFolderReports(output,path.join(sourceDir,'cli-selective-output'))
 console.log('Retry selection JSON matched --only, preserved the output on invalid selections and repaired one failed archive.')
 console.log('Selective retry: read-only preview, two failed namesakes, partial and full repair, and altered summary rejection passed.')
}

async function concurrentRetry(executable,args,onWait){
 const call=invocation(executable,args)
 const child=spawn(call.command,call.args,{env:call.env,stdio:['ignore','pipe','pipe'],timeout:120000})
 let raw='',diagnostic=''
 child.stdout.setEncoding('utf8').on('data',chunk=>{raw+=chunk})
 child.stderr.setEncoding('utf8').on('data',chunk=>{
  diagnostic+=chunk
  if(diagnostic.includes('Waiting for another folder batch'))onWait()
 })
 const [code,signal]=await once(child,'close')
 assert.equal(signal,null,diagnostic)
 assert(raw,diagnostic||'Concurrent retry produced no summary')
 const summary=JSON.parse(raw)
 assert.equal(code,summary.exitCode,diagnostic)
 return {raw,code,summary}
}

async function checkConcurrentRetries(executable,sourceDir,destination){
 const run=launcher(executable)
 const prepared=path.resolve(sourceDir,'cli-concurrent-initial')
 const input=path.resolve(destination,'cli-concurrent-input')
 const healthy='control.asproj'
 const failures=Array.from({length:8},(_,index)=>'case-'+index+'.asproj')
 if(sourceDir===destination){
  const tree=path.join(prepared,'input')
  await fs.mkdir(tree,{recursive:true})
  const control=path.resolve(__dirname,'../docs/acceptance/0.70.0/reference-project.asproj')
  await fs.copyFile(control,path.join(tree,healthy))
  for(const name of failures)await fs.writeFile(path.join(tree,name),'invalid archive')
  const raw=run([...folderArgs(tree,path.join(prepared,'output')),'--method','camera'],2)
  assert.deepEqual(JSON.parse(raw).totals,{total:9,match:1,needs_review:0,error:8})
 }
 await fs.cp(path.join(prepared,'input'),input,{recursive:true})
 for(const name of failures)await fs.copyFile(path.join(input,healthy),path.join(input,name))
 for(const mode of ['all','disjoint']){
  const output=path.resolve(destination,'cli-concurrent-'+mode)
  await fs.cp(path.join(prepared,'output'),output,{recursive:true})
  const stable=path.join(output,'reports','control.json')
  const marker=new Date('2001-01-01T00:00:00Z')
  await fs.utimes(stable,marker,marker)
  const before=await fs.stat(stable)
  const bytes=await fs.readFile(stable)
  const args=folderArgs(input,output)
  let pending
  await withFolderLock(output,{timeout:30,onWait:async()=>{}},async()=>{
   if(mode==='all'){
    const busy=invocation(executable,[...args,'--retry-errors','--lock-timeout','0'])
    const result=spawnSync(busy.command,busy.args,{env:busy.env,encoding:'utf8',timeout:30000})
    assert.equal(result.status,2,result.stderr||String(result.error??''))
    assert.equal(result.stdout,'')
    assert.match(result.stderr,/busy/i)
   }
   const ready=[Promise.withResolvers(),Promise.withResolvers()]
   pending=Promise.all(ready.map(({resolve},worker)=>{
    const selected=mode==='all'?[]:failures.filter((_,index)=>index%2===worker)
    return concurrentRetry(executable,[...args,'--retry-errors',...selected.flatMap(name=>['--only',name])],resolve)
   }))
   // Hold the real lock until both children confirm contention, regardless of startup speed.
   await Promise.race([
    Promise.all(ready.map(item=>item.promise)),
    pending.then(()=>assert.fail('Retries finished before the folder lock was released'))
   ])
  })
  const attempts=await pending
  const final=await fs.readFile(path.join(output,'summary.json'),'utf8')
  assert.deepEqual(attempts.map(result=>result.code).sort(),mode==='all'?[0,0]:[0,2])
  for(const [worker,result] of attempts.entries()){
   if(result.code===0)assert.equal(result.raw,final)
   else{
    assert.deepEqual(result.summary.totals,{total:9,match:5,needs_review:0,error:4})
    assert.deepEqual(result.summary.projects.filter(row=>row.status==='error').map(row=>row.source),
     failures.filter((_,index)=>index%2!==worker))
   }
  }
  const summary=JSON.parse(final)
  assert.deepEqual(summary.totals,{total:9,match:9,needs_review:0,error:0})
  assert.deepEqual(summary.projects.map(row=>row.source),[...failures,healthy])
  for(const row of summary.projects)assert.deepEqual(await fs.readFile(path.join(output,row.report)),bytes)
  assert.equal((await fs.stat(stable)).mtimeMs,before.mtimeMs)
  const state=path.join(output,'batch-state')
  const retries=(await fs.readdir(state)).filter(name=>name.includes('.retry-')).sort()
  assert.deepEqual(retries,failures.map((_,index)=>'job-'+(index+1)+'.retry-1'))
  assert.equal(run([...args,'--resume'],0),final)
  if(sourceDir!==destination)await compareFolderReports(output,path.join(sourceDir,'cli-concurrent-'+mode))
 }
 console.log('Waiting for another folder batch was observed in both workers. Zero-timeout retry returned busy.')
 console.log('Concurrent full and disjoint retries each repaired eight archives once, retained the successful control and passed resume.')
}

async function checkInterruptedFolder(executable,root){
 const run=launcher(executable)
 const input=path.resolve(root,'resume-input'),partial=path.resolve(root,'cli-folder-interrupted')
 const resumed=path.resolve(root,'cli-folder-resumed'),fresh=path.resolve(root,'cli-folder-fresh')
 const nestedOutput=path.join(input,'серия','01.json')
 const first='reports/серия/01.json'
 const control=path.resolve(__dirname,'../docs/acceptance/0.70.0/reference-project.asproj')
 await fs.mkdir(path.join(input,'серия'),{recursive:true})
 for(let i=1;i<=24;i++)await fs.copyFile(control,path.join(input,'серия',String(i).padStart(2,'0')+'.asproj'))
 await fs.copyFile(path.resolve(root,'invalid.asproj'),path.join(input,'повреждён.asproj'))
 const firstReport=path.join(nestedOutput,first)
 await interruptFolder(executable,input,nestedOutput,firstReport)
 const marker=new Date('2001-01-01T00:00:00Z')
 await fs.utimes(firstReport,marker,marker)
 const old=(await fs.stat(firstReport)).mtimeMs
 const receipts=(await fs.readdir(path.join(nestedOutput,'batch-state'))).filter(name=>name.startsWith('job-')).length
 assert(receipts>0&&receipts<25)

 await fs.cp(nestedOutput,partial,{recursive:true,preserveTimestamps:true})
 const summary=JSON.parse(run([...folderArgs(input,nestedOutput),'--resume'],2))
 assert.equal((await fs.stat(firstReport)).mtimeMs,old)
 await fs.rename(nestedOutput,resumed)
 const stable=path.join(resumed,first)
 const previous=(await fs.stat(stable)).mtimeMs
 assert.deepEqual(summary.totals,{total:25,match:24,needs_review:0,error:1})
 assert.deepEqual(summary.methods,['camera'])
 assert.equal((await fs.stat(stable)).mtimeMs,previous)

 run([...folderArgs(input,fresh),'--method','camera'],2)
 await compareFolderReports(resumed,fresh)
 // Move one committed report back into staging to reproduce interruption after the receipt.
 const plan=JSON.parse(await fs.readFile(path.join(resumed,'batch-state','plan.json'),'utf8'))
 const jobIndex=plan.queue.findIndex(job=>job.report===first)
 assert(jobIndex>=0)
 const staged=path.join(resumed,'batch-state','job-'+(jobIndex+1),'report.json')
 await fs.rename(stable,staged)
 const restored=run([...folderArgs(input,resumed),'--resume'],2)
 assert.equal(restored,await fs.readFile(path.join(fresh,'summary.json'),'utf8'))
 assert.equal((await fs.stat(stable)).mtimeMs,previous)
 await compareFolderReports(resumed,fresh)
 assert.equal(run([...folderArgs(input,resumed),'--method','rings','--resume'],2),'')
 const altered=path.resolve(root,'resume-altered-input')
 await fs.cp(input,altered,{recursive:true})
 await fs.appendFile(path.join(altered,'серия','01.asproj'),'changed')
 assert.equal(run([...folderArgs(altered,resumed),'--resume'],2),'')
 await compareFolderReports(resumed,fresh)
 console.log('Folder restart skipped committed reports, recovered staged output, and rejected changed inputs and filters.')
 await checkErrorRetry(run,input,resumed,path.join(root,'cli-folder-retry'))
 await checkSelectiveRetry(run,root,root)
 await checkConcurrentRetries(executable,root,root)
}

async function checkPackagedReplay(executable,root){
 const run=launcher(executable)
 const archive=path.resolve(root,'sample.asproj'),mixed=path.resolve(root,'mixed.asproj')
 const readGui=async name=>JSON.parse(await fs.readFile(path.join(root,name),'utf8'))
 const raw=run([archive],0)
 const report=await checkReport(archive,raw,await readGui('recalculation.json'))
 assert.equal(report.appVersion,require(path.join(path.dirname(executable),'resources','app','package.json')).version)
 assert.deepEqual(report.results.map(row=>row.method),methods)
 const ion=report.results.find(row=>row.method==='ion')
 const map=ion.computed.map
 assert.equal(map.format,'rbs-f64le')
 assert.equal(map.encoding,'base64')
 const decoded=Uint8Array.from(Buffer.from(map.data,'base64')).buffer
 const shape=ProjectReplay.mapShape(decoded)
 assert(shape)
 assert.equal(shape.bins*shape.angles,ion.cells)
 const saved=await SampleProject.unpack(new Blob([await fs.readFile(archive)]))
 const original=saved.files.find(file=>file.meta.hash===ion.recipe.expectedHash)
 assert.deepEqual(Buffer.from(decoded),Buffer.from(await original.blob.arrayBuffer()))

 const mixedRaw=run([mixed],1)
 await checkReport(mixed,mixedRaw,await readGui('differences.json'))
 const args=[archive,'--method','rings','--method','penta']
 const selected=run(args,0)
 assert.deepEqual(JSON.parse(selected).results.map(row=>row.method),['rings','penta'])
 assert.equal(run([archive,'--method','unknown'],2),'')
 const destination=path.resolve(root,'cli-selected.json')
 assert.equal(run([...args,'--output',destination],0),'')
 assert.equal(await fs.readFile(destination,'utf8'),selected)
 assert.equal(run([...args,'--output',destination],2),'')
 await fs.writeFile(path.join(root,'cli-recalculation.json'),raw)
 await fs.writeFile(path.join(root,'cli-differences.json'),mixedRaw)
 console.log('Packaged CLI matched the GUI for all 19 methods, including image inputs and all RBS map channels.')
 await checkBatch(run,root,archive,mixed,raw,mixedRaw)
 await checkFolderBatch(run,root,archive,mixed,raw,mixedRaw)
 await checkInterruptedFolder(executable,root)
}

async function checkTransferredReplay(executable,archive,mixedArchive,destination){
 const run=launcher(executable),sourceDir=path.dirname(archive)
 await fs.mkdir(destination,{recursive:true})
 for(const [file,status,name] of [[archive,0,'cli-recalculation.json'],[mixedArchive,1,'cli-differences.json']]){
  const raw=run([path.resolve(file)],status)
  const expected=JSON.parse(await fs.readFile(path.join(sourceDir,name),'utf8'))
  assert.deepEqual(JSON.parse(raw),expected)
  await fs.writeFile(path.join(destination,name),raw)
 }
 console.log('CLI on Linux ARM64 reproduced both original Windows x64 JSON reports, including every calculated row and RBS map value.')
 const directory=path.resolve(destination,'cli-batch')
 const projects=[archive,path.join(sourceDir,'invalid.asproj'),mixedArchive]
 const args=batchArgs(projects.map(source=>path.resolve(source)),directory)
 const summary=JSON.parse(run(args,2))
 for(const name of ['summary.json',...summary.projects.map(project=>project.report)]){
  assert.deepEqual(await fs.readFile(path.join(directory,name)),await fs.readFile(path.join(sourceDir,'cli-batch',name)),name)
 }
 console.log('Batch transfer reproduced the Windows x64 summary and three reports byte for byte on Linux ARM64.')
 const folderOutput=path.resolve(destination,'cli-folder')
 const tree=path.resolve(sourceDir,'folder-input')
 const windowsReports=path.resolve(sourceDir,'cli-folder')
 const folderSummary=run(folderArgs(tree,folderOutput),2)
 assert.equal(folderSummary,await fs.readFile(path.join(windowsReports,'summary.json'),'utf8'))
 for(const name of ['summary.json',...JSON.parse(folderSummary).projects.map(project=>project.report)]){
  assert.deepEqual(await fs.readFile(path.join(folderOutput,name)),await fs.readFile(path.join(windowsReports,name)),name)
 }
 console.log('Folder transfer reproduced the Windows x64 directory layout, summary, and nested reports byte for byte on Linux ARM64.')
 const interrupted=path.resolve(sourceDir,'cli-folder-interrupted')
 const resumed=path.resolve(destination,'cli-folder-resumed')
 const restartInput=path.resolve(sourceDir,'resume-input')
 await fs.cp(interrupted,resumed,{recursive:true,preserveTimestamps:true})
 const savedReport=path.join(resumed,'reports','серия','01.json')
 const before=await fs.stat(savedReport)
 run([...folderArgs(restartInput,resumed),'--resume'],2)
 assert.equal((await fs.stat(savedReport)).mtimeMs,before.mtimeMs)
 await compareFolderReports(resumed,path.join(sourceDir,'cli-folder-resumed'))
 console.log('Linux ARM64 resumed the interrupted Windows x64 folder batch without rewriting its completed report.')
 const retried=await checkErrorRetry(run,restartInput,resumed,path.join(destination,'cli-folder-retry'))
 await compareFolderReports(retried,path.join(sourceDir,'cli-folder-retry','output'))
 await checkSelectiveRetry(run,sourceDir,destination)
 await checkConcurrentRetries(executable,sourceDir,destination)
 console.log('Linux ARM64 error-only retry matched the Windows x64 summary and every report byte for byte.')
}

module.exports={checkPackagedReplay,checkTransferredReplay,launcher}
