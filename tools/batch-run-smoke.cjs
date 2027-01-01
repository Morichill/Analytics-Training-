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
 const before=await snapshot(output)

 await page.reload()
 await page.selectOption('#lang',{index:1})
 await page.locator('#batchNav').press('Enter')
 await page.locator('#batchSummaryFile').setInputFiles(summaryFile)
 // Resume obtains the original selection from the portable batch-state.
 await page.locator('#batchRunResumeOpen').press('Enter')
 await chooseDirectories(page,app,input,output)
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
 await page.waitForFunction(()=>document.querySelector('#batchQueueResult')?.textContent||
  document.querySelector('#batchRunError')?.textContent,null,{timeout:120000})
 assert.equal(await page.locator('#batchRunError').textContent(),'')
 assert.match(await page.locator('#batchQueueResult').textContent(),/Retry finished/)
 const progress=await page.evaluate(()=>{
  window.studioTestUnsubscribe()
  return window.studioTestProgress
 })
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
 await page.locator('#batchClose').press('Enter')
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

module.exports=async function checkDesktopBatch(page,app,sourceDir,destination){
 try{
  await checkFolder(page,app,sourceDir,destination)
  await checkImageReplay(page,app,sourceDir,destination)
  await checkPauseAndResume(page,app,sourceDir,destination)
  await checkPausedFailure(app,destination)
 }finally{
  await app.evaluate(({dialog})=>{
   if(globalThis.originalBatchDialog)dialog.showOpenDialog=globalThis.originalBatchDialog
   delete globalThis.originalBatchDialog
  })
 }
}
