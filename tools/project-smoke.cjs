const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {createHash}=require('node:crypto')
const captureDownload=require('./capture-download.cjs')
const SampleProject=require('../project')

const pairs=Buffer.from('Эпидот\n[1 1 1] · контроль\n')
const peaks=Buffer.from('25.281 37.800 48.049 53.891 55.060 62.688\r\n')
const methods=['camera','xrd','rings','powder','pattern','spots','grains','blind','penta','gan','sic','tin','measure','petro','rbs','ion','transport','scan','lab']
const hash=buffer=>createHash('sha256').update(buffer).digest('hex')
const items=page=>page.locator('#projectResults details')
const orig=(page,method)=>page.locator('#projectResults details[data-method='+method+']')
const file=(name,mimeType,buffer)=>({name,mimeType,buffer})
const bundleFile=buffer=>file('sample.asproj','application/octet-stream',buffer)

async function importFile(page,upload,state){
 const previous=await page.locator('#projectSelect').inputValue()
 await page.locator('#projectImport').setInputFiles(upload)
 await page.waitForFunction(({state,previous})=>document.querySelector('#projectStatus').dataset.state===state&&
  (state!=='saved'||document.querySelector('#projectSelect').value!==previous),{state,previous})
}

async function unpack(archive){
 return SampleProject.unpack(new Blob([archive]))
}

async function verifyBundle(archive){
 const {project,files}=await unpack(archive)
 assert.equal(project.version,2)
 assert.equal(project.name,'Контрольный образец № 1')
 assert.deepEqual(project.results.map(row=>row.method),methods)
 const [camera,xrd,rings]=project.results
 assert.equal(camera.rows.length,12)
 assert(Math.abs(camera.rows[0][camera.columns.indexOf('estimated_length_mm')]-342.73)<.01)
 assert(xrd.rows.some(row=>row[xrd.columns.indexOf('phase')]))
 assert(rings.rows.length>35)
 assert.deepEqual(camera.files.map(link=>[link.name,link.hash]),[['исходные пары.txt',hash(pairs)]])
 assert.deepEqual(xrd.files.map(link=>[link.name,link.hash]),[['контроль.xy',hash(peaks)],['повтор.txt',hash(pairs)]])
 assert.equal(rings.files[0].name,'oxide.png')
 assert.equal(files.length,6)
 assert.equal(project.results.find(r=>r.method==='penta').rows[0][1],5)
 assert(project.results.find(r=>r.method==='measure').rows.some(r=>r[0]==='particle'))
 assert(project.results.find(r=>r.method==='measure').rows.some(r=>r[0]==='roi'))
 assert(project.results.find(r=>r.method==='transport').rows.some(r=>r[0]==='track'))
 assert(project.results.find(r=>r.method==='grains').rows.some(r=>r[4]==='double'))
 assert(project.results.find(r=>r.method==='tin').rows.some(r=>r[0]==='conditional'||r[0]==='compatible'))
 for(const {meta,blob} of files)assert.equal(hash(Buffer.from(await blob.arrayBuffer())),meta.hash)
 return project
}

async function verifyDownloads(page,project,app){
 for(const result of project.results){
  const detail=orig(page,result.method)
  const buttons=detail.locator('.project-original')
  if(await detail.getAttribute('open')===null)await detail.locator('summary').press('Enter')
  if(result.files.length)await buttons.first().waitFor({state:'visible'})
  assert.equal(await buttons.count(),result.files.length)
  for(const [i,meta] of result.files.entries()){
   const button=buttons.nth(i),selector='#projectResults details[data-method='+result.method+'] .project-original:nth-of-type('+(i+1)+')'
   assert.match(await button.textContent(),new RegExp('^'+meta.name.replace('.','\\.')))
   const received=Buffer.from(await captureDownload(page,selector,app,'base64'),'base64')
   assert.equal(received.length,meta.size)
   assert.equal(hash(received),meta.hash)
  }
 }
}

async function verifyReplays(page,project){
 const checks=[]
 for(const result of project.results){
  assert.equal(result.recipe.version,1)
  const detail=orig(page,result.method)
  if(await detail.getAttribute('open')===null)await detail.locator('summary').press('Enter')
  await detail.locator('.project-replay').press('Enter')
  const note=detail.locator('.project-replay-status')
  await page.waitForFunction(method=>{
   const note=document.querySelector('[data-method='+method+'] .project-replay-status')
   return ['match','shape','different','error'].includes(note?.dataset.state)
  },result.method)
  assert.equal(await note.getAttribute('data-state'),'match',result.method+' '+await note.textContent())
  assert.equal(Number(await note.getAttribute('data-rows')),result.rows.length)
  const checked={method:result.method,rows:result.rows.length,maxDelta:Number(await note.getAttribute('data-delta'))}
  if(result.method==='ion'){
   checked.channels=Number(await note.getAttribute('data-cells'))
   assert.equal(checked.channels,result.recipe.params.config.angles*result.recipe.params.config.bins)
  }
  checks.push(checked)
 }
 return checks
}

async function save(page,id){
 const button=page.locator('#'+id)
 await button.press('Enter')
 await page.waitForFunction(id=>document.getElementById(id).nextElementSibling.textContent.includes('Контрольный образец'),id)
}
async function addOtherResults(page){
 await page.locator('nav button').nth(2).click()
 await page.locator('#material').selectOption('Au')
 await save(page,'diffractionProject')
 await page.locator('nav button').nth(3).click()
 await page.locator('#demo').click()
 await save(page,'diffractionProject')
 await page.locator('nav button').nth(4).click()
 await page.locator('#hex').click()
 await save(page,'spotsProject')
 await page.locator('#grainsNav').click()
 await page.locator('#grainExample').selectOption('si-film-dd')
 await page.waitForFunction(()=>!document.querySelector('#grainProject').disabled)
 await save(page,'grainProject')
 await page.locator('#blindNav').click()
 await page.locator('#blindRun').click()
 await save(page,'blindProject')
 await page.locator('#blindStarSmall').click()
 await page.waitForFunction(()=>!document.querySelector('#blindProject').disabled)
 await save(page,'blindProject')
 await page.locator('#ganNav').click()
 await page.locator('#ganExample').selectOption('beo')
 await save(page,'ganProject')
 await page.locator('#sicNav').click()
 await page.locator('#sic4Example').click()
 await save(page,'sicProject')
 await page.locator('#tinNav').click()
 await save(page,'tinProject')
 await page.locator('#measurementsNav').click()
 await page.locator('#imAdd').click()
 await page.locator('#imZ').fill('3')
 await page.locator('#imAnalyze').click()
 await save(page,'imProject')
 await page.locator('#petroNav').click()
 await save(page,'ptProject')
 await page.locator('nav button').nth(5).click()
 await save(page,'rbsProject')
 await page.locator('#advanced').click()
 await page.locator('#preset1500').click()
 await save(page,'ionProject')
 await page.locator('#simple').click()
 await page.locator('#transport').click()
 await save(page,'transportProject')
 await page.locator('nav button').nth(0).click()
 await page.locator('[data-key=XRD]').click()
 await page.locator('#sample').selectOption({label:'Si'})
 await save(page,'scanProject')
 await page.locator('[data-key=APT]').click()
 await save(page,'labProject')
}
async function checkProject(page,report,app){
 await page.evaluate(()=>localStorage.setItem('analytics-studio-projects-v1',JSON.stringify({
  active:'legacy-test',projects:[{format:'analytics-studio-sample',version:1,id:'legacy-test',name:'v1',
   createdAt:'2026-01-01T00:00:00.000Z',results:[]}]
 })))
 await page.locator('#projectNav').click()
 const name=page.locator('#projectName'),list=page.locator('#projectSelect')
 await page.waitForFunction(()=>document.querySelector('#projectSelect').value==='legacy-test')
 await name.fill('Контрольный образец № 1')
 await page.locator('#projectNew').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectStatus').dataset.state==='saved')
 const original=await list.inputValue()
 assert(original&&original!=='legacy-test')
 await page.locator('nav button').nth(2).click()
 await page.locator('#openCamera').press('Enter')
 await page.locator('#cameraEpidote').press('Enter')
 await page.locator('#cameraProject').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#cameraProject + span').textContent.includes('Контрольный образец'))
 await page.locator('#tioxNav').click()
 await page.locator('#tioxFile').setInputFiles(file('контроль.xy','text/plain',peaks))
 await page.waitForFunction(()=>document.querySelector('#tioxOrigin').textContent==='контроль.xy'&&!document.querySelector('#tioxProject').disabled)
 await page.locator('#tioxProject').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#tioxProject + span').textContent.includes('Контрольный образец'))
 await page.locator('#ringsNav').click()
 const oxide=Buffer.from(await page.evaluate(()=>RingData.oxide.image.split(',')[1]),'base64')
 await page.locator('#ringFile').setInputFiles(file('oxide.png','image/png',oxide))
 await page.waitForFunction(()=>document.querySelector('#ringSource').textContent==='oxide.png'&&document.querySelector('#ringStatus').dataset.state==='fit')
 await page.locator('#ringProject').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#ringProject + span').textContent.includes('Контрольный образец'))
 await addOtherResults(page)
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(id=>document.querySelector('#projectSelect').value===id,original)
 assert.equal(await items(page).count(),methods.length)
 for(const [method,title] of [['camera','исходные пары.txt'],['xrd','повтор.txt']]){
  const detail=orig(page,method)
  await detail.locator('summary').press('Enter')
  await detail.locator('.project-attach').setInputFiles(file(title,'text/plain',pairs))
  await page.waitForFunction(method=>!document.querySelector('#projectResults details[data-method='+method+']').open,method)
  assert.equal(await page.locator('#projectStatus').getAttribute('data-state'),'saved')
 }
 const archive=Buffer.from(await captureDownload(page,'#projectExport',app,'base64'),'base64')
 const project=await verifyBundle(archive)
 const altered=Buffer.from(archive);altered[altered.length-1]^=1
 await importFile(page,bundleFile(altered),'invalid')
 assert.equal(await list.inputValue(),original)
 assert.equal(await list.locator('option').count(),2)
 await importFile(page,bundleFile(archive),'saved')
 const copied=await list.inputValue()
 assert.notEqual(copied,original)
 assert.equal(await list.locator('option').count(),3)
 await verifyDownloads(page,project,app)
 const checks=await verifyReplays(page,project)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await fs.writeFile(path.join(report,'sample.asproj'),archive)
  await fs.writeFile(path.join(report,'recalculation.json'),JSON.stringify(checks,null,2)+'\n')
  await fs.writeFile(path.join(report,'result.txt'),[await page.locator('header .version').textContent(),os.version(),process.arch,
   'Project replay offline: all analysis cards reproduced from saved inputs; original files and archive integrity passed.'].join('\n')+'\n')
  await page.screenshot({path:path.join(report,'sample-project.png'),fullPage:true})
 }
 const {project:changed,files:originals}=await unpack(archive)
 changed.results[0].rows[0][changed.results[0].columns.indexOf('estimated_length_mm')]+=1
 const changedArchive=await SampleProject.pack(changed,async hash=>originals.find(item=>item.meta.hash===hash)?.blob)
 await importFile(page,bundleFile(Buffer.from(await changedArchive.arrayBuffer())),'saved')
 const discrepant=orig(page,'camera')
 await discrepant.locator('summary').press('Enter')
 await discrepant.locator('.project-replay').press('Enter')
 await page.waitForFunction(()=>document.querySelector('[data-method=camera] .project-replay-status')?.dataset.state==='different')
 assert.equal(Number(await discrepant.locator('.project-replay-status').getAttribute('data-delta')),1)
 console.log('Project replay offline: all analysis cards reproduced from saved inputs; original files and archive integrity passed.')
}

module.exports=checkProject
module.exports.acceptTransfer=async(page,archive,app)=>{
 const project=await verifyBundle(archive)
 await page.locator('#projectNav').click()
 assert.equal(await page.locator('#projectSelect option').count(),0)
 await importFile(page,bundleFile(archive),'saved')
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(count=>document.querySelectorAll('#projectResults details').length===count,methods.length)
 await verifyDownloads(page,project,app)
 const checks=await verifyReplays(page,project)
 console.log('Cross-host project replay: Windows x64 to Linux ARM64; all saved results reproduced. '+JSON.stringify(checks))
 return checks
}
