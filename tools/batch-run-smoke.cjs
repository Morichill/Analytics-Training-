const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs/promises')
const {launcher}=require('./project-cli-smoke.cjs')

const selected='A/опыт.asproj'
const second='B/опыт.asproj'
const reference='серия/01.asproj'

async function snapshot(root){
 const out=[]
 for(const file of (await fs.readdir(root,{recursive:true,withFileTypes:true})).filter(file=>file.isFile())){
  const full=path.join(file.parentPath,file.name)
  out.push([path.relative(root,full),await fs.readFile(full,'utf8')])
 }
 return out.sort(([a],[b])=>a<b?-1:a>b?1:0)
}

async function chooseDirectories(page,app,input,output){
 await app.evaluate(({dialog},queue)=>{
  globalThis.originalBatchDialog??=dialog.showOpenDialog
  dialog.showOpenDialog=async()=>({canceled:false,filePaths:[queue.shift()]})
 },[input,output])
 await page.locator('#batchRunInput').press('Enter')
 await page.waitForFunction(value=>document.querySelector('#batchRunInputPath').textContent===value,input)
 await page.locator('#batchRunOutput').press('Enter')
 await page.waitForFunction(value=>document.querySelector('#batchRunOutputPath').textContent===value,output)
}

async function openQueue(page,output,source){
 await page.locator('#batchNav').press('Enter')
 const close=page.locator('#batchClose')
 // The previous summary stays visible until File.text() and validation finish.
 // Clear it so a matching row cannot be selected in the previous document.
 if(await close.isEnabled()){
  await close.press('Enter')
  await page.locator('#batchQueueRows').waitFor({state:'detached'})
 }
 await page.locator('#batchSummaryFile').setInputFiles(path.join(output,'summary.json'))
 const pick=page.locator('#batchQueueRows input[type=checkbox]').filter({visible:true})
 await page.getByRole('checkbox',{name:source,exact:true}).waitFor()
 await page.getByRole('checkbox',{name:source,exact:true}).check()
 assert(await pick.count()>=1)
 await page.locator('#batchRunOpen:enabled').press('Enter')
 await page.locator('#batchRunDialog').waitFor()
 assert(await page.locator('#batchRunStart').isDisabled())
}

async function preview(page,source){
 await page.locator('#batchRunPreview').press('Enter')
 await page.waitForFunction(()=>!document.querySelector('#batchRunStart').disabled||
  document.querySelector('#batchRunError').textContent!=='',null,{timeout:120000})
 assert.equal(await page.locator('#batchRunError').textContent(),'')
 assert.match(await page.locator('#batchRunTotals').textContent(),/1/)
 assert.deepEqual(await page.locator('#batchRunItems li span').allTextContents(),[source])
}

async function start(page,source){
 await page.evaluate(()=>{
  window.studioTestProgress=[]
  window.studioTestUnsubscribe=window.studioBatch.onProgress(event=>window.studioTestProgress.push(event))
 })
 await page.locator('#batchRunStart').press('Enter')
 await page.waitForFunction(()=>!!document.querySelector('#batchQueueResult')?.textContent||
  !!document.querySelector('#batchRunError')?.textContent,null,{timeout:120000})
 assert.equal(await page.locator('#batchRunError').textContent(),'')
 assert(await page.locator('#batchRunDialog').isHidden())
 const progress=await page.evaluate(()=>{
  window.studioTestUnsubscribe()
  return window.studioTestProgress
 })
 assert(progress.some(event=>event.phase==='checking'&&event.completed===0))
 assert(progress.some(event=>event.phase==='running'&&event.source===source&&event.completed===0&&event.total===1))
 assert(progress.some(event=>event.phase==='running'&&event.source===source&&event.completed===1&&event.status==='match'))
 assert.equal(progress.at(-1)?.phase,'saving')
 await page.locator('#batchQueueTransition').selectOption('fixed')
 const visible=await page.locator('#batchQueueRows tr').evaluateAll(rows=>rows.map(row=>row.dataset.source))
 assert.deepEqual(visible,[source])
}

async function checkFolder(page,app,sourceDir,dest){
 const initial=path.join(sourceDir,'cli-selective-initial')
 const input=path.resolve(dest,'gui-retry-input'),output=path.resolve(dest,'gui-retry-output')
 await fs.cp(path.join(initial,'input'),input,{recursive:true})
 await fs.cp(path.join(initial,'output'),output,{recursive:true})
 const before=await snapshot(output)
 const old=JSON.parse(await fs.readFile(path.join(output,'summary.json'),'utf8'))
 const unchanged=old.projects.filter(row=>row.source!==selected)
 const stamps=await Promise.all(unchanged.map(row=>fs.stat(path.join(output,row.report))))
 await fs.copyFile(path.join(input,reference),path.join(input,selected))
 const titles=new Set(),resumeLabels=new Set(),stopLabels=new Set()
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1.5))
 try{
  for(const index of [0,1,2]){
   await page.selectOption('#lang',{index})
   await openQueue(page,output,selected)
   titles.add(await page.locator('#batchRunTitle').textContent())
   resumeLabels.add(await page.locator('#batchRunResumeOpen').textContent())
   stopLabels.add(await page.locator('#batchRunStop').textContent())
   assert(await page.locator('#batchRunDialog').evaluate(node=>{
    const rect=node.getBoundingClientRect()
    return rect.left>=0&&rect.right<=innerWidth+1&&node.scrollWidth<=node.clientWidth+1
   }))
   await page.keyboard.press('Escape')
   await page.locator('#batchRunDialog').waitFor({state:'hidden'})
   await page.waitForFunction(()=>document.activeElement?.id==='batchRunOpen')
  }
 }finally{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1))
 }
 assert.equal(titles.size,3)
 assert.equal(resumeLabels.size,3)
 assert.equal(stopLabels.size,3)
 await page.selectOption('#lang',{index:1})
 await openQueue(page,output,selected)
 const unrelated=path.resolve(dest,'gui-retry-unrelated')
 await fs.mkdir(unrelated,{recursive:true})
 await chooseDirectories(page,app,input,unrelated)
 await page.locator('#batchRunPreview').press('Enter')
 await page.locator('#batchRunError').filter({hasText:'Choose the report folder'}).waitFor()
 assert(await page.locator('#batchRunStart').isDisabled())
 await chooseDirectories(page,app,input,output)
 await preview(page,selected)
 assert.deepEqual(await snapshot(output),before)
 // Changing the selected input between phases invalidates confirmation, before writing.
 await fs.appendFile(path.join(input,selected),'changed')
 await page.locator('#batchRunStart').press('Enter')
 await page.locator('#batchRunError').filter({hasText:'An archive or the queue changed'}).waitFor()
 assert.deepEqual(await snapshot(output),before)
 await fs.copyFile(path.join(input,reference),path.join(input,selected))
 await preview(page,selected)
 await page.screenshot({path:path.join(dest,'gui-retry-preview.png'),fullPage:true})
 await start(page,selected)
 const actual=JSON.parse(await fs.readFile(path.join(output,'summary.json'),'utf8'))
 assert.deepEqual(actual.totals,{total:3,match:2,needs_review:0,error:1})
 assert.equal(actual.projects.find(row=>row.source===second).status,'error')
 for(const [index,row] of unchanged.entries()){
  assert.equal((await fs.stat(path.join(output,row.report))).mtimeMs,stamps[index].mtimeMs)
  assert.deepEqual(await fs.readFile(path.join(output,row.report)),await fs.readFile(path.join(initial,'output',row.report)))
 }
 if(path.resolve(sourceDir)!==path.resolve(dest)){
  assert.deepEqual(await snapshot(output),await snapshot(path.join(sourceDir,'gui-retry-output')))
  const target=await app.evaluate(()=>process.platform+' '+process.arch)
  console.log('GUI retry from the transferred queue matched every report and summary byte for byte on '+target+'.')
 }
 console.log('Desktop batch retry: verified two folders, read-only preview, rejected stale input, emitted progress and preserved unselected reports.')
 await page.locator('#batchClose').press('Enter')
}

async function checkImageReplay(page,app,sourceDir,dest){
 const same=path.resolve(sourceDir)===path.resolve(dest)
 const control=path.resolve(__dirname,'../docs/acceptance/0.71.1/rings-rbs.asproj')
 const input=path.resolve(dest,'gui-image-input'),output=path.resolve(dest,'gui-image-output')
 const prepared=path.resolve(sourceDir,'gui-image-initial')
 const source='кольца.asproj'
 const archive=path.join(input,source)
 if(same){
  const tree=path.join(prepared,'input')
  await fs.mkdir(tree,{recursive:true})
  await fs.writeFile(path.join(tree,source),'invalid')
  const run=launcher(await app.evaluate(()=>process.execPath))
  run(['--batch-dir',tree,'--output-dir',path.join(prepared,'output'),'--method','rings'],2)
 }
 await fs.cp(path.join(prepared,'input'),input,{recursive:true})
 await fs.cp(path.join(prepared,'output'),output,{recursive:true})
 await fs.copyFile(control,archive)
 await page.selectOption('#lang',{index:0})
 await openQueue(page,output,source)
 await chooseDirectories(page,app,input,output)
 await preview(page,source)
 await start(page,source)
 const json=JSON.parse(await fs.readFile(path.join(output,'reports','кольца.json'),'utf8'))
 assert.deepEqual(json.methods,['rings'])
 assert(json.results.length>=2&&json.results.every(result=>result.state==='match'))
 if(!same)assert.deepEqual(await snapshot(output),await snapshot(path.join(sourceDir,'gui-image-output')))
 console.log('Desktop batch worker recalculated experimental TEM image cards through the offline renderer.')
 await page.locator('#batchClose').press('Enter')
}

async function setupPauseFixture(page,app,root){
 const input=path.resolve(root,'gui-paused-input'),output=path.resolve(root,'gui-paused-output')
 const control=path.resolve(__dirname,'../docs/acceptance/0.71.1/rings-rbs.asproj')
 const sources=['A/кольца.asproj','B/кольца.asproj','контроль.asproj']
 for(const source of sources){
  const filename=path.join(input,source)
  await fs.mkdir(path.dirname(filename),{recursive:true})
  if(source===sources[2])await fs.copyFile(control,filename)
  else await fs.writeFile(filename,'invalid')
 }
 const run=launcher(await app.evaluate(()=>process.execPath))
 run(['--batch-dir',input,'--output-dir',output,'--method','rings'],2)
 for(const source of sources.slice(0,2))await fs.copyFile(control,path.join(input,source))
 const controlReport=path.join(output,'reports','контроль.json')
 const before=await fs.readFile(controlReport)
 const stamp=(await fs.stat(controlReport)).mtimeMs
 await page.selectOption('#lang',{index:1})
 await page.locator('#batchNav').press('Enter')
 await page.locator('#batchSummaryFile').setInputFiles(path.join(output,'summary.json'))
 await page.locator('#batchQueueSelectAll').waitFor()
 await page.locator('#batchQueueSelectAll').check()
 await page.locator('#batchRunOpen:enabled').press('Enter')
 await chooseDirectories(page,app,input,output)
 await page.locator('#batchRunPreview').press('Enter')
 await page.locator('#batchRunStart:enabled').waitFor()
 assert.match(await page.locator('#batchRunTotals').textContent(),/To retry 2/)
 // Stop at the first archive's start. The image replay takes place in its
 // own renderer, giving the worker time to receive the cooperative request.
 await page.evaluate(source=>{
  const cleanup=window.studioBatch.onProgress(event=>{
   if(event.phase==='running'&&event.source===source&&event.completed===0){
    cleanup()
    document.querySelector('#batchRunStop').click()
   }
  })
 },sources[0])
 await page.locator('#batchRunStart').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#batchQueueResult')?.textContent||
  document.querySelector('#batchRunError')?.textContent,null,{timeout:120000})
 assert.equal(await page.locator('#batchRunError').textContent(),'')
 assert.match(await page.locator('#batchQueueResult').textContent(),/Retry paused\. Processed 1 \/ 2/)
 const summary=JSON.parse(await fs.readFile(path.join(output,'summary.json'),'utf8'))
 assert.deepEqual(summary.totals,{total:3,match:2,needs_review:0,error:1})
 assert.equal(summary.projects.find(row=>row.source===sources[0]).status,'match')
 assert.equal(summary.projects.find(row=>row.source===sources[1]).status,'error')
 const saved=JSON.parse(await fs.readFile(path.join(output,'batch-state','desktop-retry.json'),'utf8'))
 assert.deepEqual(saved.archives,sources.slice(0,2).map(source=>({source,generation:0})))
 const names=await fs.readdir(path.join(output,'batch-state'))
 assert(names.includes('job-1.retry-1')&&!names.includes('job-2.retry-1'))
 assert.deepEqual(await fs.readFile(controlReport),before)
 assert.equal((await fs.stat(controlReport)).mtimeMs,stamp)
 await page.screenshot({path:path.join(root,'gui-paused.png'),fullPage:true})
 console.log('Desktop stop committed the current image archive and left the next archive pending.')
}

async function withRestartedQueue(app,root,input,output,check){
 const os=require('node:os')
 const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright-core')
 const executablePath=await app.evaluate(()=>process.execPath)
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'studio-queue-profile-'))
 const missing=path.resolve(root,'previous-machine')
 const args=['--disable-gpu','--user-data-dir='+profile,
  ...(process.env.STUDIO_CI_LINUX||process.platform==='linux'?['--no-sandbox']:[])]
 let desktop
 const ready=async()=>{
  desktop=await _electron.launch({executablePath,args})
  const paths=await desktop.evaluate(({app})=>[app.getPath('userData'),app.getPath('sessionData')])
  assert.deepEqual(paths,[profile,profile],'Electron must use the same profile for recovery settings and renderer storage')
  const page=await desktop.firstWindow()
  await page.context().setOffline(true)
  await page.waitForFunction(()=>document.documentElement.dataset.batchSession==='ready')
  return page
 }
 try{
  // Exercise a profile whose prior folders no longer exist after a move.
  await fs.writeFile(path.join(profile,'batch-session.json'),JSON.stringify({
   version:1,directories:{input:path.join(missing,'archives'),output:path.join(missing,'reports')},expectContinuation:true
  }))
  let page=await ready()
  await page.selectOption('#lang',{index:1})
  const boot=await page.evaluate(()=>({
   active:document.querySelector('#batchNav')?.getAttribute('aria-current'),
   warning:document.querySelector('#batchQueueError')?.textContent
  }))
  if(boot.active!=='page'){
   const diagnostics=await page.evaluate(async()=>{
    const result=await window.studioBatch.restore(false)
    return {expected:result.expected,outputMissing:result.outputMissing,failure:result.failure?.code}
   })
   assert.fail('Startup must open the queue when its saved folder has moved: '+JSON.stringify(diagnostics))
  }
  assert.match(boot.warning||'',/saved queue folder is unavailable/i)
  await desktop.evaluate(({dialog},queue)=>{
   dialog.showOpenDialog=async()=>({canceled:false,filePaths:[queue.shift()]})
  },[output,input])
  await page.locator('#batchOpenFolder').click()
  await page.locator('#batchQueueResult').filter({hasText:'Queue restored. Processed 1 / 2'}).waitFor()
  assert.match(await page.locator('#batchQueueResult').textContent(),/Choose the archive folder/)
  await page.locator('#batchRunResumeOpen').press('Enter')
  assert(await page.locator('#batchRunPreview').isDisabled())
  await page.locator('#batchRunInput').press('Enter')
  await page.waitForFunction(value=>document.querySelector('#batchRunInputPath').textContent===value,input)
  await desktop.close()
  desktop=undefined
  const saved=JSON.parse(await fs.readFile(path.join(profile,'batch-session.json'),'utf8'))
  assert.equal(saved.version,2)
  assert.equal(saved.queues.length,2) // the migrated missing folder and its new location
  const savedQueue=saved.queues.find(item=>item.id===saved.active)
  assert.deepEqual(savedQueue.directories,{input,output})
  assert.equal(savedQueue.expectContinuation,true)

  page=await ready()
  await page.selectOption('#lang',{index:1})
  assert.match(await page.locator('#batchQueueResult').textContent(),/Queue restored\. Processed 1 \/ 2/)
  await page.screenshot({path:path.join(root,'gui-restart.png'),fullPage:true})
  await page.locator('#batchRunResumeOpen').press('Enter')
  assert.equal(await page.locator('#batchRunInputPath').textContent(),input)
  assert.equal(await page.locator('#batchRunOutputPath').textContent(),output)
  assert(await page.locator('#batchRunPreview').isEnabled())
  await check(page)
  const finished=JSON.parse(await fs.readFile(path.join(profile,'batch-session.json'),'utf8'))
  const finishedQueue=finished.queues.find(item=>item.id===finished.active)
  assert.equal(finishedQueue.expectContinuation,false)
  assert.deepEqual(finishedQueue.directories,{input,output})
 }finally{
  if(desktop)await desktop.close()
  await fs.rm(profile,{recursive:true,force:true})
 }
}

async function checkPauseAndResume(page,app,sourceDir,dest){
 const native=path.resolve(sourceDir)===path.resolve(dest)
 if(native)await setupPauseFixture(page,app,dest)
 const input=path.resolve(dest,'gui-resumed-input'),output=path.resolve(dest,'gui-resumed-output')
 await fs.cp(path.join(sourceDir,'gui-paused-input'),input,{recursive:true})
 await fs.cp(path.join(sourceDir,'gui-paused-output'),output,{recursive:true})
 const summaryFile=path.join(output,'summary.json')
 const kept=['reports/A/кольца.json','reports/контроль.json'].map(name=>path.join(output,name))
 const bytes=await Promise.all(kept.map(file=>fs.readFile(file)))
 const stamps=await Promise.all(kept.map(async file=>(await fs.stat(file)).mtimeMs))
 // Simulate an application exit after the current report was committed
 // and before the summary was replaced. Restoration must follow receipts.
 const oldSummary=JSON.parse(await fs.readFile(summaryFile,'utf8'))
 const receipt=JSON.parse(await fs.readFile(path.join(output,'batch-state','job-1','receipt.json'),'utf8'))
 const BatchSummary=require('../batch-summary')
 const stale=BatchSummary.summary([receipt.row,...oldSummary.projects.slice(1)],oldSummary.methods,oldSummary.appVersion)
 await fs.writeFile(summaryFile,JSON.stringify(stale)+'\n')
 const before=await snapshot(output)
 let progress
 await withRestartedQueue(app,dest,input,output,async page=>{
  await page.locator('#batchRunPreview').press('Enter')
  await page.locator('#batchRunStart:enabled').waitFor()
  assert.match(await page.locator('#batchRunSelection').textContent(),/Already processed 1 \/ 2/)
  assert.match(await page.locator('#batchRunTotals').textContent(),/To retry 1/)
  assert.deepEqual(await page.locator('#batchRunItems li strong').allTextContents(),['Reuse completed','Retry'])
  assert.deepEqual(await snapshot(output),before)
  await page.evaluate(()=>{
   window.studioTestProgress=[]
   window.studioTestUnsubscribe=window.studioBatch.onProgress(event=>window.studioTestProgress.push(event))
  })
  await page.locator('#batchRunStart').press('Enter')
  await page.waitForFunction(()=>document.querySelector('#batchQueueResult')?.dataset.state==='finished'||
   document.querySelector('#batchRunError')?.textContent,null,{timeout:120000})
  assert.equal(await page.locator('#batchRunError').textContent(),'')
  assert.match(await page.locator('#batchQueueResult').textContent(),/Retry finished/)
  progress=await page.evaluate(()=>{
   window.studioTestUnsubscribe()
   return window.studioTestProgress
  })
 })
 console.log('Desktop restart restored chosen folders and verified progress despite a stale summary, without starting calculations.')
 assert.deepEqual(progress.filter(event=>event.phase==='running'&&event.source).map(({source,completed,total})=>[source,completed,total]),[
  ['B/кольца.asproj',1,2],['B/кольца.asproj',2,2]
 ])
 const summary=JSON.parse(await fs.readFile(summaryFile,'utf8'))
 assert.deepEqual(summary.totals,{total:3,match:3,needs_review:0,error:0})
 for(const [index,file] of kept.entries()){
  assert.deepEqual(await fs.readFile(file),bytes[index])
  assert.equal((await fs.stat(file)).mtimeMs,stamps[index])
 }
 await assert.rejects(fs.stat(path.join(output,'batch-state','desktop-retry.json')),error=>error.code==='ENOENT')
 assert(!(await fs.readdir(path.join(output,'batch-state'))).some(name=>name.endsWith('.retry-2')))
 if(!native)assert.deepEqual(await snapshot(output),await snapshot(path.join(sourceDir,'gui-resumed-output')))
 const target=await app.evaluate(()=>process.platform+' '+process.arch)
 console.log(native?'Desktop resume preserved both completed reports and computed only the remaining archive.':
  'Desktop queue resume matched every report and summary byte for byte after transfer to '+target+'.')
 if(native)await page.locator('#batchClose').press('Enter')
}

async function checkPausedFailure(app,root){
 const {createHash}=require('node:crypto')
 const {retrySelection}=require('../project-cli.cjs')
 const input=path.resolve(root,'gui-paused-failure-input'),output=path.resolve(root,'gui-paused-failure-output')
 const first='A.asproj',second='B.asproj'
 await fs.mkdir(input,{recursive:true})
 for(const source of [first,second])await fs.writeFile(path.join(input,source),'invalid')
 const run=launcher(await app.evaluate(()=>process.execPath))
 const summary=JSON.parse(run(['--batch-dir',input,'--output-dir',output,'--method','camera'],2))
 const known=path.resolve(__dirname,'../docs/acceptance/0.70.0/reference-project.asproj')
 await fs.copyFile(known,path.join(input,second))
 const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
 const parameters={input,output,request:{methods:['camera'],sources:[first,second]},summaryHash:hash(summary)}
 const {token}=await retrySelection(parameters,()=>{})
 let stop=false
 const paused=await retrySelection({...parameters,token},event=>{
  if(event.phase==='running'&&event.source===first&&event.status==='error')stop=true
 },()=>stop)
 assert(paused.paused)
 assert.equal(paused.completed,1)
 assert.equal(paused.summary.projects[0].status,'error')
 const resumed={input,output,summaryHash:hash(paused.summary),resume:true}
 const before=await snapshot(output)
 await assert.rejects(retrySelection({...parameters,summaryHash:resumed.summaryHash},()=>{}),{code:'resume-required'})
 // Even with a repaired input, a completed failed attempt belongs to the old
 // run. The user can retry it separately once the saved selection finishes.
 await fs.copyFile(known,path.join(input,first))
 const {preview,token:resumeToken}=await retrySelection(resumed,()=>{})
 assert.deepEqual(preview.projects.map(row=>row.action),['keep','retry'])
 assert.deepEqual(await snapshot(output),before)
 const final=await retrySelection({...resumed,token:resumeToken},()=>{})
 assert.equal(final.paused,false)
 assert.equal(final.completed,2)
 assert.deepEqual(final.summary.projects.map(row=>row.status),['error','match'])
 assert(!(await fs.readdir(path.join(output,'batch-state'))).includes('job-1.retry-2'))
 console.log('Resume skipped a completed error attempt, preserving its diagnostic and generation.')
}

async function setupSecondQueue(app,root){
 const {createHash}=require('node:crypto')
 const {retrySelection}=require('../project-cli.cjs')
 const input=path.resolve(root,'gui-second-input'),output=path.resolve(root,'gui-second-output')
 const name='эталон.asproj'
 await fs.mkdir(input,{recursive:true})
 await fs.writeFile(path.join(input,name),'invalid')
 const run=launcher(await app.evaluate(()=>process.execPath))
 const summary=JSON.parse(run(['--batch-dir',input,'--output-dir',output,'--method','camera'],2))
 await fs.copyFile(path.resolve(__dirname,'../docs/acceptance/0.70.0/reference-project.asproj'),path.join(input,name))
 const options={input,output,request:{methods:['camera'],sources:[name]},
  summaryHash:createHash('sha256').update(JSON.stringify(summary)).digest('hex')}
 const {token}=await retrySelection(options,()=>{})
 let pause=false
 const result=await retrySelection({...options,token},event=>{if(event.phase==='running')pause=true},()=>pause)
 assert(result.paused)
 assert.deepEqual([result.completed,result.total],[0,1])
}

async function checkMultipleQueues(app,sourceDir,dest){
 const os=require('node:os')
 const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright-core')
 const executablePath=await app.evaluate(()=>process.execPath)
 const native=path.resolve(sourceDir)===path.resolve(dest)
 if(native)await setupSecondQueue(app,dest)
 const root=path.resolve(dest,'gui-multiple')
 const pairs=[
  {label:'A',prefix:'gui-paused',count:'1 / 2',pending:['B/кольца.asproj',1,2]},
  {label:'B',prefix:'gui-second',count:'0 / 1',pending:['эталон.asproj',0,1]}
 ]
 for(const item of pairs){
  item.input=path.join(root,item.label,'archives')
  item.output=path.join(root,item.label,'reports')
  await fs.cp(path.join(sourceDir,item.prefix+'-input'),item.input,{recursive:true})
  await fs.cp(path.join(sourceDir,item.prefix+'-output'),item.output,{recursive:true})
  item.before=await snapshot(item.output)
 }
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'studio-multiple-queues-'))
 const args=['--disable-gpu','--user-data-dir='+profile,
  ...(process.env.STUDIO_CI_LINUX||process.platform==='linux'?['--no-sandbox']:[])]
 let desktop
 const ready=async()=>{
  desktop=await _electron.launch({executablePath,args})
  const page=await desktop.firstWindow()
  await page.context().setOffline(true)
  await page.waitForFunction(()=>document.documentElement.dataset.batchSession==='ready')
  await page.selectOption('#lang',{index:1})
  return page
 }
 const progressReady=(page,item)=>page.locator('#batchQueueResult[data-state=restored]')
  .filter({hasText:'Queue restored. Processed '+item.count}).waitFor()
 const openResume=async(page,item)=>{
  await page.locator('#batchRunResumeOpen').press('Enter')
  assert.equal(await page.locator('#batchRunInputPath').textContent(),item.input)
  assert.equal(await page.locator('#batchRunOutputPath').textContent(),item.output)
 }
 const attach=async(page,item)=>{
  await desktop.evaluate(({dialog},queue)=>{
   dialog.showOpenDialog=async()=>({canceled:false,filePaths:[queue.shift()]})
  },[item.output,item.input])
  await page.locator('#batchOpenFolder').click()
  await progressReady(page,item)
  await page.locator('#batchRunResumeOpen').press('Enter')
  assert.equal(await page.locator('#batchRunInputPath').textContent(),'Not selected')
  await page.locator('#batchRunInput').press('Enter')
  await page.waitForFunction(value=>document.querySelector('#batchRunInputPath').textContent===value,item.input)
  await page.locator('#batchRunClose').press('Enter')
  await page.locator('#batchRunDialog').waitFor({state:'hidden'})
  item.id=await page.locator('#batchSavedQueue').inputValue()
 }
 const resume=async(page,item)=>{
  await openResume(page,item)
  await page.locator('#batchRunPreview').press('Enter')
  await page.locator('#batchRunStart:enabled').waitFor()
  assert.match(await page.locator('#batchRunTotals').textContent(),/To retry 1/)
  await page.evaluate(()=>{
   window.testRuns=[]
   window.testCleanup=window.studioBatch.onProgress(event=>{
    if(event.phase==='running'&&event.source&&event.status===undefined)
     window.testRuns.push([event.source,event.completed,event.total])
   })
  })
  await page.locator('#batchRunStart').press('Enter')
  await page.locator('#batchQueueResult[data-state=finished]').waitFor({timeout:120000})
  assert.deepEqual(await page.evaluate(()=>{window.testCleanup();return window.testRuns}),[item.pending])
  assert.equal(await page.locator('#batchSavedQueue').inputValue(),item.id)
 }
 try{
  let page=await ready()
  await page.locator('#batchNav').press('Enter')
  for(const item of pairs)await attach(page,item)
  assert.notEqual(pairs[0].id,pairs[1].id)
  const saved=JSON.parse(await fs.readFile(path.join(profile,'batch-session.json'),'utf8'))
  assert.equal(saved.queues.length,2)
  assert.equal(saved.active,pairs[1].id)
  for(const item of pairs)
   assert.deepEqual(saved.queues.find(q=>q.id===item.id).directories,{input:item.input,output:item.output})
  await desktop.close()
  desktop=undefined
  page=await ready()
  await progressReady(page,pairs[1])
  assert.equal(await page.locator('#batchSavedQueue').inputValue(),pairs[1].id)
  const options=await page.locator('#batchSavedQueue option[value]:not([value=""])').allTextContents()
  assert.deepEqual(options,['B / reports · 0 / 1','A / reports · 1 / 2'])
  await page.screenshot({path:path.resolve(dest,'gui-multiple.png'),fullPage:true})
  for(const item of pairs)assert.deepEqual(await snapshot(item.output),item.before)

  // A standalone summary must not inherit another queue's folders.
  await page.locator('#batchSummaryFile').setInputFiles(path.join(pairs[0].output,'summary.json'))
  await page.waitForFunction(()=>document.querySelector('#batchSavedQueue')?.value==='')
  await page.locator('#batchRunResumeOpen').press('Enter')
  assert.equal(await page.locator('#batchRunInputPath').textContent(),'Not selected')
  assert.equal(await page.locator('#batchRunOutputPath').textContent(),'Not selected')
  await page.locator('#batchRunClose').press('Enter')
  await page.locator('#batchRunDialog').waitFor({state:'hidden'})

  await page.locator('#batchSavedQueue').selectOption(pairs[0].id)
  await progressReady(page,pairs[0])
  await resume(page,pairs[0])
  assert.deepEqual(await snapshot(pairs[1].output),pairs[1].before)
  await page.locator('#batchSavedQueue').selectOption(pairs[1].id)
  await progressReady(page,pairs[1])
  await resume(page,pairs[1])
  for(const item of pairs){
   await assert.rejects(fs.stat(path.join(item.output,'batch-state','desktop-retry.json')),{code:'ENOENT'})
   if(!native)assert.deepEqual(await snapshot(item.output),await snapshot(path.resolve(sourceDir,'gui-multiple',item.label,'reports')))
  }
  const done=await snapshot(pairs[1].output)
  await page.locator('#batchForgetQueue').click()
  await page.waitForFunction(()=>document.querySelectorAll('#batchSavedQueue option').length===2)
  assert.deepEqual(await snapshot(pairs[1].output),done)
  const target=await desktop.evaluate(()=>process.platform+' '+process.arch)
  console.log(native?'Two saved queues recovered separate directories and progress after a full restart; reports survived removing a bookmark.':
   'Both independently saved queues resumed after transfer to '+target+' with matching reports and checkpoints byte for byte.')
 }finally{
  if(desktop)await desktop.close()
  await fs.rm(profile,{recursive:true,force:true,maxRetries:3})
 }
}

async function checkQueueArchive(app,sourceDir,dest){
 const os=require('node:os')
 const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright-core')
 const executablePath=await app.evaluate(()=>process.execPath)
 const native=path.resolve(sourceDir)===path.resolve(dest)
 const portable=path.resolve(sourceDir,'saved-queues.asqueues')
 const items=[
  {label:'A',prefix:'gui-paused',count:'1 / 2',pending:'B/кольца.asproj'},
  {label:'B',prefix:'gui-second',count:'0 / 1',pending:'эталон.asproj'}
 ]
 const target=path.resolve(dest,'gui-import-target')
 await fs.mkdir(target)
 const sentinel=path.join(target,'existing-report.txt')
 await fs.writeFile(sentinel,'keep')
 for(const item of items){
  item.reference=path.resolve(sourceDir,item.prefix+'-output')
  item.input=path.resolve(dest,'gui-import-'+item.label+'-archives')
  await fs.cp(path.resolve(sourceDir,item.prefix+'-input'),item.input,{recursive:true})
 }
 let desktop,profile
 const launch=async state=>{
  profile=await fs.mkdtemp(path.join(os.tmpdir(),'studio-queue-exchange-'))
  if(state)await fs.writeFile(path.join(profile,'batch-session.json'),JSON.stringify(state))
  desktop=await _electron.launch({executablePath,args:['--disable-gpu','--user-data-dir='+profile,
   ...(process.platform==='linux'?['--no-sandbox']:[])]})
  const page=await desktop.firstWindow()
  await page.context().setOffline(true)
  await page.waitForFunction(()=>document.documentElement.dataset.batchSession==='ready')
  await page.selectOption('#lang',{index:1})
  await page.locator('#batchNav').press('Enter')
  return page
 }
 const close=async()=>{
  if(desktop)await desktop.close()
  desktop=undefined
  if(profile)await fs.rm(profile,{recursive:true,force:true,maxRetries:3})
  profile=undefined
 }
 const mockChoices=(files,save)=>desktop.evaluate(({dialog},{files,save})=>{
  dialog.showOpenDialog=async()=>({canceled:false,filePaths:[files.shift()]})
  if(save)dialog.showSaveDialog=async()=>({canceled:false,filePath:save})
 },{files,save})
 const choose=async(page,index,kind,expected)=>{
  await page.locator('#batchTransfer-'+kind+'-'+index).press('Enter')
  await page.waitForFunction(([selector,value])=>document.querySelector(selector)?.textContent===value,
   ['#batchTransfer-'+kind+'-'+index+'-path',await fs.realpath(expected)])
 }
 const openImport=async(page,file,inputA)=>{
  await mockChoices([file,inputA,target,items[1].input,target])
  await page.locator('#batchImportQueues').press('Enter')
  await page.locator('#batchTransferRead').press('Enter')
  await page.locator('#batchTransfer-input-1').waitFor()
  const labels=await page.locator('#batchTransferRows h3').allTextContents()
  assert.match(labels[0],/1 \/ 2/)
  assert.match(labels[1],/0 \/ 1/)
  assert(await page.locator('#batchTransferApply').isDisabled())
  await choose(page,0,'input',inputA)
  await choose(page,0,'parent',target)
  await choose(page,1,'input',items[1].input)
  await choose(page,1,'parent',target)
  assert.deepEqual(await fs.readdir(target),['existing-report.txt'])
 }
 try{
  if(native){
   const page=await launch({version:2,active:null,queues:items.map(item=>({
    id:item.label,directories:{input:item.input,output:item.reference},expectContinuation:true
   }))})
   await mockChoices([],portable)
   await page.locator('#batchExportQueues').press('Enter')
   await page.locator('#batchTransferApply').press('Enter')
   await page.locator('#batchTransferStatus').filter({hasText:'Queues exported 2'}).waitFor()
   assert((await fs.stat(portable)).size>100)
   await close()
  }
  const page=await launch()
  if(native){
   const bad=path.resolve(dest,'damaged-queues.asqueues')
   const bytes=await fs.readFile(portable)
   bytes[24]^=1
   await fs.writeFile(bad,bytes)
   await openImport(page,bad,items[0].input)
   await page.locator('#batchTransferApply').press('Enter')
   await page.locator('#batchTransferError').filter({hasText:'damaged or unsupported'}).waitFor()
   assert.deepEqual(await fs.readdir(target),['existing-report.txt'])
   assert.equal(await page.locator('#batchSavedQueue').count(),0)
   await page.locator('#batchTransferClose').press('Enter')
  }
  await openImport(page,portable,items[1].input)
  await page.locator('#batchTransferApply').press('Enter')
  await page.locator('#batchTransferError').filter({hasText:'does not match the checkpoints'}).waitFor()
  assert.deepEqual(await fs.readdir(target),['existing-report.txt'])
  assert.equal(await page.locator('#batchSavedQueue').count(),0)
  await mockChoices([items[0].input])
  await choose(page,0,'input',items[0].input)
  await page.screenshot({path:path.resolve(dest,'gui-import-queues.png'),fullPage:true})
  await page.locator('#batchTransferApply').press('Enter')
  await page.locator('#batchImportedNotice').filter({hasText:'Queues imported 2'}).waitFor({timeout:120000})
  const saved=JSON.parse(await fs.readFile(path.join(profile,'batch-session.json'),'utf8'))
  assert.equal(saved.queues.length,2)
  assert.equal(await fs.readFile(sentinel,'utf8'),'keep')
  for(const item of items){
   const binding=saved.queues.find(record=>record.directories.input===item.input)
   assert(binding?.expectContinuation)
   const output=binding.directories.output
   assert.equal(path.dirname(output),await fs.realpath(target))
   assert.deepEqual(await snapshot(output),await snapshot(item.reference))
   await page.locator('#batchSavedQueue').selectOption(binding.id)
   await page.locator('#batchQueueResult[data-state=restored]').filter({hasText:'Queue restored. Processed '+item.count}).waitFor()
   await page.locator('#batchRunResumeOpen').press('Enter')
   assert.equal(await page.locator('#batchRunInputPath').textContent(),item.input)
   assert.equal(await page.locator('#batchRunOutputPath').textContent(),output)
   await page.locator('#batchRunPreview').press('Enter')
   await page.locator('#batchRunStart:enabled').waitFor()
   await page.evaluate(()=>{
    window.archiveRuns=[]
    window.archiveUnsubscribe=window.studioBatch.onProgress(event=>{
     if(event.phase==='running'&&event.source&&event.status===undefined)window.archiveRuns.push(event.source)
    })
   })
   await page.locator('#batchRunStart').press('Enter')
   await page.locator('#batchQueueResult[data-state=finished]').waitFor({timeout:120000})
   assert.deepEqual(await page.evaluate(()=>{window.archiveUnsubscribe();return window.archiveRuns}),[item.pending])
   assert.deepEqual(await snapshot(output),await snapshot(path.resolve(sourceDir,'gui-multiple',item.label,'reports')))
  }
  const targetOS=await desktop.evaluate(()=>process.platform+' '+process.arch)
  console.log('Portable queue archive imported on '+targetOS+': two relocated input trees, preserved reports and checkpoints, only pending archives resumed, matching reference bytes.')
 }finally{await close()}
}

module.exports=async function checkDesktopBatch(page,app,sourceDir,destination){
 try{
  await checkFolder(page,app,sourceDir,destination)
  await checkImageReplay(page,app,sourceDir,destination)
  await checkPauseAndResume(page,app,sourceDir,destination)
  await checkPausedFailure(app,destination)
  await checkMultipleQueues(app,sourceDir,destination)
  await checkQueueArchive(app,sourceDir,destination)
 }finally{
  await app.evaluate(({dialog})=>{
   if(globalThis.originalBatchDialog)dialog.showOpenDialog=globalThis.originalBatchDialog
   delete globalThis.originalBatchDialog
  })
 }
}
