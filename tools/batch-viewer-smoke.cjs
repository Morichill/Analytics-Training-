const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs/promises')
const {launcher}=require('./project-cli-smoke.cjs')
const captureDownload=require('./capture-download.cjs')

const failed=['A/опыт.asproj','B/опыт.asproj']
const matched='серия/01.asproj'
const locales=['ru','en','zh']

async function assertSources(page,expected){
 const rows=page.locator('#batchQueueRows tr[data-source]:visible')
 const sources=await rows.evaluateAll(items=>items.map(row=>row.dataset.source))
 assert.deepEqual(sources.sort(),[...expected].sort())
 assert.equal(await page.locator('#batchCount').textContent(),expected.length+' / 3')
}

async function assertSelection(page,app,sources){
 const text=await captureDownload(page,'#batchQueueDownload',app)
 const selection=JSON.parse(text)
 assert.equal(selection.format,'analytics-studio-retry-selection')
 assert.equal(selection.version,1)
 assert.deepEqual(selection.methods,['camera'])
 assert.deepEqual(selection.sources.sort(),[...sources].sort())
 return text
}

async function checkRetryPreview(app,sourceDir,reportDir,selection){
 const filename=path.resolve(reportDir,'batch-queue-selection.json')
 await fs.writeFile(filename,selection)
 const run=launcher(await app.evaluate(()=>process.execPath))
 const batch=path.resolve(sourceDir,'cli-selective-initial')
 const result=run(['--batch-dir',path.join(batch,'input'),'--output-dir',path.join(batch,'output'),
  '--retry-errors','--selection',filename,'--dry-run'],0)
 const preview=JSON.parse(result)
 assert.deepEqual(preview.totals,{total:3,retry:1,keep:2})
 assert.deepEqual(preview.projects.filter(row=>row.action==='retry').map(row=>row.source),[failed[0]])
 console.log('The packaged CLI preview accepted the JSON downloaded from the batch viewer and selected only the requested failed archive.')
}

async function checkFilters(page,app){
 const status=page.locator('#batchQueueStatus')
 const search=page.locator('#batchQueueSearch')
 const clear=page.locator('#batchQueueClear')
 const selectAll=page.locator('#batchQueueSelectAll')
 const labels=new Set()
 const setZoom=factor=>{
  if(app)return app.evaluate(({BrowserWindow},zoom)=>{
   BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(zoom)
  },factor)
  return page.evaluate(zoom=>{document.body.style.zoom=zoom===1?'':String(zoom)},factor)
 }
 await setZoom(1.5)
 try{
  for(const [index,locale] of locales.entries()){
   await page.selectOption('#lang',{index})
   assert.equal(await page.locator('html').getAttribute('lang'),locale)
   labels.add(await status.locator('option[value="error"]').innerText())
   await status.selectOption('match')
   await assertSources(page,[matched])
   await status.selectOption('error')
   await assertSources(page,failed)
   await search.focus()
   await page.keyboard.insertText(failed[0])
   await assertSources(page,[failed[0]])
   await search.press('Tab')
   assert(await status.evaluate(node=>document.activeElement===node))
   await selectAll.press('Space')
   assert(await selectAll.isChecked())
   assert(await page.locator('#batchQueueDownload').isEnabled())
   await selectAll.press('Space')
   assert(await page.locator('#batchQueueDownload').isDisabled())
   await clear.press('Enter')
   assert.equal(await search.inputValue(),'')
   assert.equal(await status.inputValue(),'all')
   await assertSources(page,[...failed,matched])
   const clipped=await page.locator('#batchQueueSearch,#batchQueueStatus,#batchQueueClear').evaluateAll(
    controls=>controls.filter(control=>control.getBoundingClientRect().width>document.documentElement.clientWidth+1)
     .map(control=>control.id))
   assert.deepEqual(clipped,[])
  }
  assert.equal(labels.size,locales.length)
 }finally{
  await setZoom(1)
 }
}

module.exports=async function checkBatchViewer(page,app,sourceDir,reportDir){
 const initial=path.resolve(sourceDir,'cli-selective-initial','output','summary.json')
 const final=path.resolve(sourceDir,'cli-selective-output','summary.json')
 await page.selectOption('#lang',{index:0})
 await page.locator('#batchNav').press('Enter')
 await page.locator('#batchSummaryFile').setInputFiles(initial)
 await page.locator('#batchQueueRows tr[data-source]').nth(2).waitFor()
 await assertSources(page,[...failed,matched])
 const transition=page.locator('#batchQueueTransition')
 const selectAll=page.locator('#batchQueueSelectAll')
 const download=page.locator('#batchQueueDownload')
 assert(await transition.isDisabled())
 assert(await download.isDisabled())
 await checkFilters(page,app)

 await page.selectOption('#lang',{index:0})
 await page.locator('#batchQueueSearch').fill(failed[0])
 await assertSources(page,[failed[0]])
 await selectAll.press('Space')
 const selection=await assertSelection(page,app,[failed[0]])
 if(app)await checkRetryPreview(app,sourceDir,reportDir,selection)
 const copy=JSON.parse(await captureDownload(page,'#batchSnapshot',app))
 assert.deepEqual(copy,JSON.parse(await require('node:fs/promises').readFile(initial,'utf8')))
 const csv=await captureDownload(page,'#batchQueueCsv',app)
 assert.equal(csv.charCodeAt(0),0xfeff)
 assert(csv.includes(failed[0])&&!csv.includes(failed[1])&&!csv.includes(matched))
 await page.locator('#batchQueueClear').press('Enter')
 await assertSources(page,[...failed,matched])
 await assertSelection(page,app,[failed[0]])
 await selectAll.check()
 await assertSelection(page,app,failed)
 await page.locator('#batchNav').scrollIntoViewIfNeeded()
 await page.screenshot({path:path.join(reportDir,'batch-queue.png'),fullPage:true})
 await page.locator('#batchQueueDeselect').press('Enter')
 assert(await download.isDisabled())

 await page.locator('#batchQueueCompare').setInputFiles(final)
 await page.locator('#batchQueueTransition:enabled').waitFor()
 const fixedLabels=new Set()
 for(const index of [0,1,2]){
  await page.selectOption('#lang',{index})
  await transition.selectOption('fixed')
  fixedLabels.add(await transition.locator('option[value="fixed"]').innerText())
  await assertSources(page,failed)
  assert.equal(await page.locator('#batchStats [data-status=error] strong').textContent(),'2 → 0')
  assert(await download.isDisabled())
 }
 assert.equal(fixedLabels.size,locales.length)
 await page.locator('#batchSummaryFile').setInputFiles({
  name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"projects":')
 })
 await page.waitForFunction(()=>document.querySelector('#batchQueueError').textContent.trim().length>0)
 assert(await page.locator('#batchQueueError').isVisible())
 assert.equal(await transition.inputValue(),'fixed')
 await assertSources(page,failed)
 await page.locator('#batchOriginal').press('Enter')
 await assertSources(page,[...failed,matched])
 assert(await transition.isDisabled())
 await page.locator('#batchClose').press('Enter')
 assert(await page.locator('#batchCompare').isDisabled())
 console.log('Batch viewer: real CLI summaries, RU/EN/ZH at 150%, keyboard, filtered CSV, selected retries, two fixes and invalid import recovery passed.')
}
