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
 await page.locator('#batchSummaryFile').setInputFiles(path.join(output,'summary.json'))
 const pick=page.locator('#batchQueueRows input[type=checkbox]').filter({visible:true})
 await page.getByRole('checkbox',{name:source,exact:true}).waitFor()
 await page.getByRole('checkbox',{name:source,exact:true}).check()
 assert(await pick.count()>=1)
 await page.locator('#batchRunOpen').press('Enter')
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
 const titles=new Set()
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1.5))
 try{
  for(const index of [0,1,2]){
   await page.selectOption('#lang',{index})
   await openQueue(page,output,selected)
   titles.add(await page.locator('#batchRunTitle').textContent())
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

module.exports=async function checkDesktopBatch(page,app,sourceDir,destination){
 try{
  await checkFolder(page,app,sourceDir,destination)
  await checkImageReplay(page,app,sourceDir,destination)
 }finally{
  await app.evaluate(({dialog})=>{
   if(globalThis.originalBatchDialog)dialog.showOpenDialog=globalThis.originalBatchDialog
   delete globalThis.originalBatchDialog
  })
 }
}
