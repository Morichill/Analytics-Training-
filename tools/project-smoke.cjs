const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {createHash}=require('node:crypto')
const captureDownload=require('./capture-download.cjs')
const SampleProject=require('../project')
const ProjectAnalysis=require('../project-methods')
const ProjectReference=require('../project-reference')
const ProjectUnits=require('../project-units')
const ProjectHistory=require('../project-history')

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

async function exportProject(page,app){
 return Buffer.from(await captureDownload(page,'#projectExport',app,'base64'),'base64')
}
async function archiveHistory(archive){
 const {project,files}=await unpack(archive)
 return Promise.all(SampleProject.runs(project).map(async record=>({record,report:await SampleProject.readReport(record,
  files.find(item=>item.meta.hash===record.hash)?.blob)})))
}
async function verifyBundle(archive){
 const {project,files}=await unpack(archive)
 assert.equal(project.version,4)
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
 assert.equal(files.length,6+SampleProject.runs(project).reduce((n,r)=>n+1+Number(!!r.outputs),0))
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

async function batchReport(page,project,app){
 await page.locator('#projectReplayAll').press('Enter')
 await page.waitForFunction(()=>['complete','save_error'].includes(document.querySelector('#projectBatchStatus').dataset.state))
 assert.equal(await page.locator('#projectBatchStatus').getAttribute('data-state'),'complete',await page.locator('#projectBatchStatus').textContent())
 const report=JSON.parse(await captureDownload(page,'#projectReplayDownload',app))
 assert.equal(report.format,'analytics-studio-recalculation-report')
 assert.equal(report.version,1)
 assert.equal(report.appVersion,await page.locator('header .version').textContent())
 assert.equal(report.project.name,project.name)
 assert.equal(report.project.id,await page.locator('#projectSelect').inputValue())
 assert.deepEqual(report.results.map(r=>r.id),project.results.map(r=>r.id))
 assert.deepEqual(report.tolerance,{absolute:1e-8,relative:1e-9})
 assert.equal(await page.locator('#projectBatchReport tbody tr').count(),project.results.length)
 return report
}

async function verifyBatch(page,project,app){
 const report=await batchReport(page,project,app)
 const ion=project.results.find(r=>r.method==='ion').recipe.params.config
 assert.deepEqual(report.summary,{total:methods.length,match:methods.length,different:0,shape:0,error:0,legacy:0,
  checkedRows:project.results.reduce((sum,r)=>sum+r.rows.length,0),mapChannels:ion.angles*ion.bins})
 assert(report.results.every((r,i)=>r.state==='match'&&r.rows===project.results[i].rows.length&&r.samples.length===0))
 return report
}

async function mixedFixture(page,archive){
 const {project,files}=await unpack(archive)
 project.referenceTolerances=destinationProfile
 const byMethod=Object.fromEntries(project.results.map(entry=>[entry.method,entry]))
 const {camera,xrd,rings,powder,ion,scan,lab,petro}=byMethod
 lab.recipe.params.l*=1.001
 Object.assign(lab,ProjectAnalysis.lab(lab.recipe.params))
 petro.recipe.params.a[0]+=10
 petro.recipe.params.b[0]+=5
 Object.assign(petro,ProjectAnalysis.petro(petro.recipe.params))
 camera.rows[0][camera.columns.indexOf('estimated_length_mm')]+=1
 camera.rows[0][camera.columns.indexOf('hkl')]='wrong family'
 xrd.rows.pop()
 rings.files=xrd.files.slice(0,1)
 rings.recipe.hash=rings.files[0].hash
 powder.recipe=undefined
 const scanParams=scan.recipe.params
 scanParams.sample=(scanParams.sample+1)%20
 const alteredScan=await page.evaluate(params=>ProjectAnalysis.scan(params),scanParams)
 assert.deepEqual(alteredScan.rows.map(row=>row[0]),scan.rows.map(row=>row[0]))
 assert(alteredScan.rows.filter((row,i)=>row[1]!==scan.rows[i][1]).length>50)
 Object.assign(scan,alteredScan)
 for(const row of scan.rows.slice(0,60))row[1]+=1
 const originalMap=files.find(item=>item.meta.hash===ion.recipe.expectedHash)
 const data=new DataView(await originalMap.blob.arrayBuffer())
 const start=8+8*data.getUint32(0,true)+8
 data.setFloat64(start,data.getFloat64(start,true)+.25,true)
 const altered=await SampleProject.prepare(new File([data.buffer],'altered-rbs-map.f64le'))
 ion.files=ion.files.map(file=>file.hash===ion.recipe.expectedHash?altered.meta:file)
 ion.recipe.expectedHash=altered.meta.hash
 const mixed=await SampleProject.pack(project,async hash=>hash===altered.meta.hash?altered.blob:files.find(item=>item.meta.hash===hash)?.blob)
 return {project,archive:Buffer.from(await mixed.arrayBuffer())}
}

async function compareHistory(page,app,expected,baseline){
 const panel=page.locator('#projectHistory')
 if(await panel.getAttribute('open')===null)await panel.locator(':scope > summary').press('Enter')
 if(baseline)await page.locator('#projectHistoryBaseline').selectOption(baseline)
 await page.locator('#projectCompare').press('Enter')
 await page.waitForFunction(()=>['complete','error'].includes(document.querySelector('#projectCompareStatus').dataset.state))
 assert.equal(await page.locator('#projectCompareStatus').getAttribute('data-state'),'complete')
 const comparison=JSON.parse(await captureDownload(page,'#projectCompareDownload',app))
 assert.equal(comparison.format,'analytics-studio-history-comparison')
 assert.deepEqual(comparison.summary,expected)
 assert.equal(await page.locator('#projectComparison tbody tr').count(),expected.changed+expected.added+expected.removed)
 return comparison
}
async function chooseReference(page,id){
 const panel=page.locator('#projectHistory')
 if(await panel.getAttribute('open')===null)await panel.locator(':scope > summary').press('Enter')
 await page.locator('#projectReferenceSelect').selectOption(id)
 await page.waitForFunction(id=>{
  const status=document.querySelector('#projectReferenceStatus')
  return status.dataset.state==='saved'&&status.dataset.referenceId===id
 },id)
}
const profiles={
 lab:{absolute:0,relativePercent:.2},
 petro:{absolute:2,relativePercent:0,columns:{
  end_x_um:{absolute:.006,relativePercent:0,unit:'mm'},
  distance_um:{absolute:2000,relativePercent:0,unit:'nm'},
  y_um:{absolute:.001,relativePercent:0,unit:'mm'}
 },ranges:{
  end_x_um:[
   {min:2.99,max:3,rangeUnit:'mm',unit:'nm',up:{absolute:6000,relativePercent:0},down:{absolute:1000,relativePercent:0}},
   {min:3000000,max:3010000,rangeUnit:'nm',unit:'mm',up:{absolute:.002,relativePercent:0},down:{absolute:.006,relativePercent:0}}
  ],
  distance_um:[{min:.999,max:1.001,rangeUnit:'mm',unit:'nm',up:{absolute:6000,relativePercent:0},down:{absolute:2000,relativePercent:0}}],
  x_um:[{min:null,max:3,rangeUnit:'mm',unit:'µm',up:{absolute:12,relativePercent:.05},down:{absolute:2,relativePercent:.1}}]
 }}
}
const destinationProfile={
 camera:{absolute:9,relativePercent:0},
 lab:{absolute:1,relativePercent:0},
 petro:{absolute:3,relativePercent:0,columns:{
  y_um:{absolute:20,relativePercent:0,unit:'µm'},
  distance_um:{absolute:3,relativePercent:0,unit:'µm'},
  x_um:{absolute:15,relativePercent:0,unit:'µm'}
 },ranges:{
  x_um:[{min:3000000,max:3500000,rangeUnit:'nm',unit:'mm',up:{absolute:.012,relativePercent:.05},down:{absolute:.002,relativePercent:.1}}],
  end_y_um:[{min:0,max:null,rangeUnit:'µm',unit:'µm',absolute:40,relativePercent:0}],
  end_x_um:[
   {min:1,max:2,rangeUnit:'mm',unit:'µm',absolute:50,relativePercent:0},
   {min:2990,max:3000,rangeUnit:'µm',unit:'µm',up:{absolute:7,relativePercent:.1},down:{absolute:3,relativePercent:.2}},
   {min:3,max:3.02,rangeUnit:'mm',unit:'nm',up:{absolute:40000,relativePercent:.3},down:{absolute:20000,relativePercent:.4}}
  ]
 }}
}
const mergedX={...profiles.petro.ranges.x_um[0],max:3500,rangeUnit:'µm'}
const retainedTail={...destinationProfile.petro.ranges.end_x_um[2],min:3010,max:3020,rangeUnit:'µm'}
const selectedProfile={
 ...destinationProfile,
 lab:profiles.lab,
 petro:{...destinationProfile.petro,columns:{
  ...destinationProfile.petro.columns,end_x_um:profiles.petro.columns.end_x_um
 },ranges:{...destinationProfile.petro.ranges,...profiles.petro.ranges,x_um:[mergedX],
  end_x_um:[...destinationProfile.petro.ranges.end_x_um.slice(0,2),profiles.petro.ranges.end_x_um[1],retainedTail]
 }}
}
async function openTolerances(page){
 const details=page.locator('#projectReferenceTolerances')
 if(await details.getAttribute('open')===null)await details.locator(':scope > summary').press('Enter')
}
async function setTolerance(page,key,value=profiles[key],column=''){
 await openTolerances(page)
 await page.locator('#projectToleranceMethod').selectOption(key)
 await page.locator('#projectToleranceColumn').selectOption(column)
 if(column)await page.locator('#projectToleranceUnit').selectOption(value.unit)
 await page.locator('#projectToleranceAbsolute').fill(String(value.absolute))
 await page.locator('#projectToleranceRelative').fill(String(value.relativePercent))
 await page.locator('#projectToleranceSave').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectToleranceStatus').dataset.state==='saved')
}
async function exportTemplate(page,app){
 await openTolerances(page)
 return captureDownload(page,'#projectTemplateExport',app)
}
async function chooseTemplate(page,text,state){
 await openTolerances(page)
 await page.locator('#projectTemplateInput').setInputFiles(file('tolerances.json','application/json',Buffer.from(text)))
 await page.waitForFunction(state=>document.querySelector('#projectTemplateStatus').dataset.state===state,state)
}
async function confirmTemplate(page){
 const apply=page.locator('#projectTemplateApply')
 await apply.press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectTemplateStatus').dataset.state==='saved')
 assert(await apply.isDisabled())
}
async function undoTemplate(page,app,expected,edited=false){
 await openTolerances(page)
 const button=page.locator('#projectTemplateUndo')
 assert(await button.isEnabled())
 if(edited)page.once('dialog',dialog=>dialog.accept())
 await button.press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectTemplateStatus').dataset.state==='undone')
 assert(await button.isDisabled())
 const archive=await exportProject(page,app)
 const {project}=await unpack(archive)
 assert.deepEqual(project.referenceTolerances,expected)
 assert.equal(project.referenceTemplateUndo,undefined)
 return archive
}
async function applySelectedTemplate(page,app,text,{checkInvalid=false}={}){
 const before=JSON.parse(await exportTemplate(page,app))
 assert.equal(before.profile.camera.absolute,9)
 assert.notDeepEqual(before.profile,selectedProfile)
 if(checkInvalid){
  const invalid=JSON.parse(text)
  delete invalid.profile.petro.ranges.end_x_um[1].down
  await chooseTemplate(page,JSON.stringify(invalid),'invalid')
  assert(await page.locator('#projectTemplateApply').isDisabled())
  assert.deepEqual(JSON.parse(await exportTemplate(page,app)),before)
 }
 await chooseTemplate(page,text,'ready')
 assert.deepEqual(JSON.parse(await exportTemplate(page,app)),before)
 assert.equal(await page.locator('#projectTemplateMode').inputValue(),'selected')
 assert(await page.locator('#projectTemplateApply').isDisabled())
 await page.locator('#projectTemplateChecks [data-method=lab] [data-whole]').check()
 assert(await page.locator('#projectTemplateChecks [data-method=lab] [data-column=""]').isChecked())
 const petro=page.locator('#projectTemplateChecks [data-method=petro]')
 const whole=petro.locator('[data-whole]')
 await whole.check()
 assert(await petro.locator('[data-column=y_um]').isChecked())
 await whole.uncheck()
 assert(!(await petro.locator('[data-column=y_um]').isChecked()))
 for(const key of ['end_x_um','distance_um','x_um'])await petro.locator('[data-column='+key+']').check()
 assert(await whole.evaluate(el=>el.indeterminate))
 assert(!(await petro.locator('[data-column=""]').isChecked()))
 assert(!(await petro.locator('[data-column=y_um]').isChecked()))
 const preview=page.locator('#projectTemplatePreview')
 const conflict=id=>preview.locator('select[data-change-id="'+id+'"]')
 const distance=conflict('petro:columns:distance_um')
 const row=distance.locator('xpath=ancestor::tr')
 assert.match(await row.textContent(),/3 µm.*2000 nm/s)
 assert.equal(await conflict('petro:columns:y_um').count(),0)
 await distance.selectOption('keep')
 const firstRange=conflict('petro:ranges:end_x_um:import:0')
 const secondRange=conflict('petro:ranges:end_x_um:import:1')
 assert.match(await firstRange.locator('xpath=ancestor::tr').textContent(),/↑ 7 µm.*↓ 3 µm/s)
 assert.equal(await conflict('petro:ranges:end_x_um:import:2').count(),0)
 await firstRange.selectOption('keep')
 const resulting=page.locator('#projectTemplateResultRows')
 const endpoint=resulting.locator('[data-method=petro][data-column=end_x_um] td').last()
 assert.match(await endpoint.textContent(),/\[3010, 3020\) µm · ↑ 40000 nm/)
 await secondRange.selectOption('keep')
 assert.match(await endpoint.textContent(),/\[3, 3.02\) mm · ↑ 40000 nm/)
 assert.doesNotMatch(await endpoint.textContent(),/\[3010, 3020\)/)
 await secondRange.selectOption('incoming')
 const resultColumns=['end_x_um','x_um']
 const distanceRanges=resulting.locator('[data-method=petro][data-column=distance_um]')
 if(!before.profile.petro.ranges.distance_um)resultColumns.push('distance_um')
 else assert.equal(await distanceRanges.count(),0)
 const resultPreview=Object.fromEntries(await Promise.all(resultColumns.map(async key=>[key,
  await resulting.locator('[data-method=petro][data-column='+key+'] td:last-child > div').allTextContents()
 ])))
 assert.deepEqual(resultPreview.x_um,['(−∞, 3500) µm · ↑ 12 µm + 0.05% / ↓ 2 µm + 0.1%'])
 assert.deepEqual(JSON.parse(await exportTemplate(page,app)),before)
 await confirmTemplate(page)
 const received=await exportTemplate(page,app)
 const saved=JSON.parse(received).profile
 assert.deepEqual(saved,selectedProfile)
 for(const key of resultColumns){
  const rules=saved.petro.ranges[key]
  assert.deepEqual(resultPreview[key],rules.map(rule=>{
   const limit=({absolute,relativePercent})=>absolute+' '+rule.unit+' + '+relativePercent+'%'
   const span=(rule.min===null?'(−∞':'['+rule.min)+', '+(rule.max===null?'∞':rule.max)+') '+rule.rangeUnit
   return span+' · '+(rule.up?'↑ '+limit(rule.up)+' / ↓ '+limit(rule.down):limit(rule))
  }))
 }
 await selectRangeColumn(page,'x_um')
 await page.locator('#projectRangePick').selectOption('0')
 for(const [key,direction] of [['Up','up'],['Down','down']]){
  const expected=profiles.petro.ranges.x_um[0][direction]
  assert.equal(+(await page.locator('#projectRange'+key+'Absolute').inputValue()),expected.absolute)
  assert.equal(+(await page.locator('#projectRange'+key+'Relative').inputValue()),expected.relativePercent)
 }
 return received
}
function testRangeImport(){
 const rule=(min,max,rangeUnit='µm')=>({min,max,rangeUnit,unit:'µm',absolute:1,relativePercent:0})
 const profile=ranges=>({petro:{absolute:0,relativePercent:0,ranges:{x_um:ranges}}})
 const original=[rule(null,1000),{...rule(1000,2000),absolute:2},rule(2000,3000)]
 const incoming=[{...rule(.9,2,'mm'),absolute:3},{...rule(3,null,'mm'),absolute:4}]
 const current=profile(original),proposed=profile(incoming)
 const changes=ProjectReference.templateChanges(current,proposed)
 const [replace,add]=ProjectReference.templateImportChanges(changes)
 assert.deepEqual(replace.before,[rule(900,1000),original[1]])
 assert.equal(add.before,undefined)
 const apply=keep=>ProjectReference.preserveTemplateChanges(proposed,changes,new Set(keep))
 assert.deepEqual(apply([]),profile([rule(null,900),incoming[0],original[2],incoming[1]]))
 assert.deepEqual(apply([replace.id]),profile([...original,incoming[1]]))
 assert(ProjectReference.validProfile(apply([]),methods))
 const wide={...rule(null,5000),unit:'nm',absolute:900}
 const inserts=[rule(1,2,'mm'),rule(3,4,'mm')]
 const split=ProjectReference.preserveTemplateChanges(profile(inserts),
  ProjectReference.templateChanges(profile([wide]),profile(inserts)),new Set())
 assert.deepEqual(split.petro.ranges.x_um,[{...wide,max:1000},inserts[0],
  {...wide,min:2000,max:3000},inserts[1],{...wide,min:4000}])
 assert(ProjectReference.validProfile(split,methods))
 const legacy=rule(null,1000)
 const directional={min:1,max:2,rangeUnit:'mm',unit:'nm',
  up:{absolute:1000,relativePercent:0},down:{absolute:1000,relativePercent:0}}
 const equivalent={...directional,min:2,max:3}
 const different={...directional,min:3,max:4,down:{...directional.down,relativePercent:.1}}
 const gap={...different,min:5,max:null}
 const combine=rules=>ProjectReference.preserveTemplateChanges(profile(rules),
  ProjectReference.templateChanges(profile([legacy]),profile(rules)),new Set()).petro.ranges.x_um
 assert.deepEqual(combine([directional,equivalent,different,gap]),[
  {...directional,min:null,max:3000,rangeUnit:'µm'},different,gap
 ])
 const whole=combine([{...directional,max:null}])
 assert.deepEqual(whole,[{...directional,min:null,max:null,rangeUnit:'µm'}])
 assert(ProjectReference.validProfile(profile(whole),methods))
}
async function testTemplateFormat(){
 testRangeImport()
 const legacy={petro:{absolute:0,relativePercent:0,ranges:{x_um:[
  {min:0,max:null,rangeUnit:'nm',unit:'mm',absolute:1,relativePercent:2}
 ]}}}
 const exported=SampleProject.packToleranceTemplate(legacy)
 assert.deepEqual(await SampleProject.unpackToleranceTemplate(exported),legacy)
 assert.deepEqual(await SampleProject.unpackToleranceTemplate(SampleProject.packToleranceTemplate()),{})
 const merge=ProjectReference.mergeProfile
 assert.deepEqual(merge({},profiles,new Map([['petro',new Set(['x_um'])]])),{
  petro:{...ProjectReference.tolerance(undefined,'petro'),ranges:{x_um:profiles.petro.ranges.x_um}}
 })
 assert.deepEqual(merge(destinationProfile,profiles,new Map()),destinationProfile)
 const defaultOnly=merge(destinationProfile,profiles,new Map([['petro',new Set([''])]]))
 assert.deepEqual(defaultOnly.petro,{...destinationProfile.petro,absolute:2,relativePercent:0})
 const payload=JSON.parse(await exported.text())
 await assert.rejects(SampleProject.unpackToleranceTemplate(new Blob([JSON.stringify({...payload,version:2})])),/invalid tolerance template/)
 await assert.rejects(SampleProject.unpackToleranceTemplate(new Blob([' '.repeat(SampleProject.manifestLimit+1)])),/size/)
}
async function selectRangeColumn(page,column){
 await page.locator('#projectToleranceMethod').selectOption('petro')
 await page.locator('#projectToleranceColumn').selectOption(column)
 const ranges=page.locator('#projectToleranceRanges')
 if(await ranges.getAttribute('open')===null)await ranges.locator(':scope > summary').press('Enter')
}
async function setRange(page,column,rule,state='saved',selected=''){
 await selectRangeColumn(page,column)
 await page.locator('#projectRangePick').selectOption(selected)
 await page.locator('#projectRangeUnit').selectOption(rule.rangeUnit)
 await page.locator('#projectRangeMin').fill(rule.min===null?'':String(rule.min))
 await page.locator('#projectRangeMax').fill(rule.max===null?'':String(rule.max))
 await page.locator('#projectRangeLimitUnit').selectOption(rule.unit)
 for(const [key,direction] of [['Up','up'],['Down','down']]){
  await page.locator('#projectRange'+key+'Absolute').fill(String(rule[direction].absolute))
  await page.locator('#projectRange'+key+'Relative').fill(String(rule[direction].relativePercent))
 }
 await page.locator('#projectRangeSave').press('Enter')
 await page.waitForFunction(state=>document.querySelector('#projectRangeStatus').dataset.state===state,state)
}
function assertNumericalControls(comparison){
 const {summary,cards}=comparison.numeric
 assert.deepEqual(summary,{within:15,exceeded:2,structural:0,categorical:0,unavailable:2})
 const petro=cards.find(card=>card.method==='petro'),lab=cards.find(card=>card.method==='lab')
 assert.equal(petro.state,'exceeded')
 assert.equal(petro.exceeded,2)
 const scan=cards.find(card=>card.method==='scan')
 assert(scan.exceeded>50)
 assert.equal(scan.examples.length,50)
 assert.equal(petro.examples[0].column,'end_x_um')
 assert.equal(petro.examples[0].reference,3000)
 assert.equal(petro.examples[0].delta,5)
 assert.equal(petro.examples[0].signedDelta,5)
 assert.equal(petro.examples[0].direction,'up')
 assert.equal(petro.examples[0].unit,'µm')
 assert.equal(petro.examples[0].allowed,2)
 assert.deepEqual(petro.examples[0].range,{min:3000,max:3010,unit:'µm'})
 assert.deepEqual(petro.examples[0].configured,profiles.petro.ranges.end_x_um[1])
 const endpoint=petro.byColumn.find(column=>column.id==='end_x_um')
 assert.equal(endpoint.exceeded,1)
 assert.equal(endpoint.absolute,6)
 assert.deepEqual(endpoint.ranges.map(rule=>[rule.checked,rule.exceeded]),[[0,0],[0,0],[1,1],[0,0]])
 const distance=petro.byColumn.find(column=>column.id==='distance_um')
 assert.deepEqual([endpoint.ranges[2].up.checked,endpoint.ranges[2].up.exceeded,endpoint.ranges[2].down.checked],[1,1,0])
 assert.equal(distance.exceeded,1)
 assert.equal(distance.absolute,3)
 assert.equal(distance.ranges[0].checked,1)
 assert.equal(distance.ranges[0].up.absolute,6)
 assert.equal(distance.ranges[0].down.absolute,2)
 assert.equal(distance.ranges[0].down.exceeded,1)
 assert.deepEqual(distance.ranges[0].configured,profiles.petro.ranges.distance_um[0])
 const negative=petro.examples[1]
 assert.equal(negative.column,'distance_um')
 assert.equal(negative.signedDelta,-5)
 assert.equal(negative.direction,'down')
 assert.equal(negative.allowed,2)
 assert.equal(negative.range.min,999)
 assert(Math.abs(negative.range.max-1001)<1e-10)
 assert.equal(negative.range.unit,'µm')
 const start=petro.byColumn.find(column=>column.id==='x_um').ranges[0]
 assert.deepEqual([start.up.absolute,start.down.absolute,start.up.checked,start.up.exceeded],[12,2,1,0])
 assert.equal(lab.state,'within')
 assert.equal(lab.checked,5)
 assert.deepEqual(lab.tolerance,profiles.lab)
 assert.deepEqual(petro.tolerance,selectedProfile.petro)
 assert(cards.find(card=>card.method==='ion').checked>625)
}
function testToleranceBoundaries(){
 const output={columns:['value'],rows:[[10],[12]]}
 const next={columns:['value'],rows:[[12],[12.001]]}
 const result=ProjectReference.compareOutput(output,next,{absolute:2,relativePercent:0})
 assert.equal(result.exceeded,0)
 const map=new ArrayBuffer(8+8*64+8*65)
 const view=new DataView(map);view.setUint32(0,64,true);view.setUint32(4,1,true)
 const altered=map.slice(0)
 new DataView(altered).setFloat64(8+8*64+8,1,true)
 const compared=ProjectReference.compareOutput({...output,map},{...output,map:altered},{absolute:.5,relativePercent:0})
 assert.equal(compared.exceeded,1)
 assert.equal(compared.examples[0].area,'map')
 assert.equal(compared.examples[0].column,'counts [1]')
 const largeMap=map.slice(0),mapValues=new DataView(largeMap)
 for(let offset=8+8*64+8;offset<largeMap.byteLength;offset+=8)mapValues.setFloat64(offset,1,true)
 const visited=[]
 const fullMap=ProjectReference.compareOutput({...output,map},{...output,map:largeMap},
  {absolute:.5,relativePercent:0},'ion',true,sample=>visited.push(sample))
 assert.equal(fullMap.exceeded,64)
 assert.equal(fullMap.examples.length,50)
 assert.equal(visited.length,64)
 assert.equal(visited[63].column,'counts [64]')
 const edges=ProjectReference.compareOutput({...output,map},{...output,map:altered},
  {absolute:0,relativePercent:0,columns:{'map:counts':{absolute:1,relativePercent:0,unit:'counts'}}},'ion')
 assert.equal(edges.state,'within')
 assert.equal(edges.byColumn.find(item=>item.id==='map:counts').checked,64)
 const sample={columns:['distance','area','units'],rows:[[1,1,'µm']]}
 const anSame={columns:sample.columns,rows:[[1000,1e6,'nm']]}
 const zero={absolute:0,relativePercent:0}
 assert.equal(ProjectReference.compareOutput(sample,anSame,zero,'measure').state,'within')
 assert.equal(ProjectReference.compareOutput(sample,{columns:sample.columns,rows:[[1,1,'px']]},zero,'measure').state,'structural')
 const lengths=ProjectUnits.options('µm')
 assert(lengths.includes('mm')&&lengths.includes('nm')&&!lengths.includes('°'))
 assert(!ProjectReference.validProfile({petro:{...zero,columns:{distance_um:{...zero,unit:'°'}}}},methods))
 const combined=ProjectReference.compareOutput({columns:['metric','kind'],rows:[[1,'angle'],[1,'fit']]},
  {columns:['metric','kind'],rows:[[2,'angle'],[2,'fit']]},
  {absolute:0,relativePercent:0,columns:{'metric@angle':{absolute:1,relativePercent:0,unit:'counts'}}},'ion')
 assert.equal(combined.exceeded,1)
 assert.equal(combined.examples[0].columnId,'metric@fit')
 const range=(min,max,rangeUnit,absolute,unit)=>({min,max,rangeUnit,absolute,relativePercent:0,unit})
 const ranges=[
  range(null,0,'mm',10,'µm'),range(0,1.001,'mm',2,'µm'),range(1001000,1010000,'nm',.007,'mm'),
  range(1010,null,'µm',4,'µm')
 ]
 const columns=['distance_um'],grid={columns,rows:[[-10],[1000],[1001],[1010]]}
 const moved={columns,rows:grid.rows.map(([value])=>[value+5])}
 assert(ProjectReference.validColumnRanges('petro','distance_um',ranges))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[...ranges,range(1,2,'mm',4,'µm')]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[range(1,1,'mm',4,'µm')]))
 const fullRange=range(null,null,'mm',4,'µm')
 assert(ProjectReference.validColumnRanges('petro','distance_um',[fullRange]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[fullRange,ranges[0]]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[range(0,1,'°',2,'µm')]))
 const resultByRange=ProjectReference.compareOutput(grid,moved,{...zero,ranges:{distance_um:ranges}},'petro')
 assert.deepEqual(resultByRange.examples.map(item=>item.line),[2,4])
 assert.deepEqual(resultByRange.byColumn[0].ranges.map(rule=>rule.checked),[1,1,1,1])
 const fallback=ProjectReference.compareOutput(grid,moved,
  {...zero,columns:{distance_um:{absolute:6,relativePercent:0,unit:'µm'}},ranges:{distance_um:[ranges[2]]}},'petro')
 assert.equal(fallback.exceeded,0)
 const mapBands=ProjectReference.compareOutput({...output,map},{...output,map:altered},
  {...zero,ranges:{'map:counts':[range(0,1,'counts',1,'counts')]}},'ion')
 assert.equal(mapBands.exceeded,0)
 assert.equal(mapBands.byColumn.find(item=>item.id==='map:counts').ranges[0].checked,64)
 const directional={min:0,max:1,rangeUnit:'mm',unit:'nm',up:{absolute:2000,relativePercent:0},down:{absolute:6000,relativePercent:0}}
 assert(ProjectReference.validColumnRanges('petro','distance_um',[directional]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[{...directional,down:undefined}]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[{...directional,absolute:1000,relativePercent:0}]))
 assert(!ProjectReference.validColumnRanges('petro','distance_um',[{...directional,down:{absolute:-1,relativePercent:0}}]))
 const signed=ProjectReference.compareOutput({columns,rows:[[100],[100],[100],[100],[100],[100],[100]]},
  {columns,rows:[[102],[98],[106],[94],[100],[104],[93]]},{...zero,ranges:{distance_um:[directional]}},'petro')
 assert.deepEqual(signed.examples.map(e=>[e.line,e.direction,e.signedDelta,e.allowed]),[[3,'up',6,2],[6,'up',4,2],[7,'down',-7,6]])
 const sides=signed.byColumn[0].ranges[0]
 assert.deepEqual([sides.checked,sides.up.checked,sides.up.exceeded,sides.down.checked,sides.down.exceeded],[7,3,2,3,1])
 const percent={...directional,up:{absolute:0,relativePercent:5},down:{absolute:0,relativePercent:10}}
 const relative=ProjectReference.compareOutput({columns,rows:[[100],[100]]},{columns,rows:[[110],[90]]},
  {...zero,ranges:{distance_um:[percent]}},'petro')
 assert.deepEqual(relative.examples.map(e=>[e.direction,e.allowed]),[['up',5.5]])
 const signedMap=altered.slice(0)
 new DataView(signedMap).setFloat64(8+8*64+16,-1,true)
 const mapRule={min:0,max:1,rangeUnit:'counts',unit:'counts',
  up:{absolute:1,relativePercent:0},down:{absolute:.25,relativePercent:0}}
 const mapDirections=ProjectReference.compareOutput({...output,map},{...output,map:signedMap},
  {...zero,ranges:{'map:counts':[mapRule]}},'ion')
 assert.deepEqual(mapDirections.examples.map(e=>[e.column,e.direction,e.allowed]),[['counts [2]','down',.25]])
}
async function automaticComparison(page,app,id,summary){
 await page.waitForFunction(()=>{
  const status=document.querySelector('#projectCompareStatus')
  return status.dataset.mode==='reference'&&status.dataset.state==='complete'
 })
 const history=page.locator('#projectHistory')
 if(await history.getAttribute('open')===null)await history.locator(':scope > summary').press('Enter')
 const comparison=JSON.parse(await captureDownload(page,'#projectCompareDownload',app))
 assert.equal(comparison.mode,'reference')
 assert.equal(comparison.earlier.id,id)
 assert.deepEqual(comparison.summary,summary)
 return comparison
}
function assertChanged(comparison){
 assert.deepEqual(comparison.rows.map(r=>(r.after??r.before).method),['camera','xrd','rings','powder','ion','scan'])
 const camera=comparison.rows[0]
 assert.equal(camera.before.state,'match')
 assert.equal(camera.after.state,'different')
 assert.equal(camera.after.maxDelta,1)
 assert(camera.fields.includes('samples'))
}

async function verifyReferenceCsv(page,app,comparison){
 const total=comparison.numeric.cards.reduce((count,card)=>count+(card.exceeded??0),0)
 assert.equal(await page.locator('#projectCsvPreviewCount').getAttribute('data-total'),String(total))
 assert.equal(await page.locator('#projectCsvPreviewRows tr').count(),Math.min(total,50))
 const csv=await captureDownload(page,'#projectCompareCsv',app)
 assert.equal(csv.charCodeAt(0),0xfeff)
 const lines=csv.trimEnd().split('\r\n')
 assert.equal(lines.filter(line=>line.startsWith('2,"result",')).length,19)
 const exceedances=lines.filter(line=>line.startsWith('2,"exceedance",'))
 assert.equal(exceedances.length,total)
 const scan=comparison.numeric.cards.find(card=>card.method==='scan')
 const scanRows=exceedances.filter(line=>line.includes(',"'+scan.id+'","scan",'))
 assert.equal(scanRows.length,scan.exceeded)
 assert(+scanRows[50].split(',')[13]>scan.examples.at(-1).line)
 assert(lines.some(line=>line.includes('"end_x_um","end_x_um","µm",3000,3005,5,"up",2,3000,3010,"µm"')))
 assert(lines.some(line=>line.includes('"distance_um","distance_um","µm",1000,995,-5,"down",2,999,')))
 assert(lines.some(line=>line.includes('"unavailable"')))
 return csv
}
async function verifyFilteredCsv(page,app,full){
 const method=page.locator('#projectCsvMethod'),column=page.locator('#projectCsvColumn'),direction=page.locator('#projectCsvDirection')
 const [header,...lines]=full.trimEnd().split('\r\n')
 const inspect=(line,method,column,direction)=>{
  const cells=line.split(',')
  return cells[5]==='"'+method+'"'&&(cells[1]==='"result"'||
   (cells[15]==='"'+column+'"'&&cells[20]==='"'+direction+'"'))
 }
 await method.selectOption('petro')
 await column.selectOption('end_x_um')
 await direction.selectOption('down')
 const count=page.locator('#projectCsvPreviewCount'),preview=page.locator('#projectCsvPreviewRows tr')
 assert.equal(await count.getAttribute('data-total'),'0')
 assert.equal(await preview.count(),0)
 assert(await page.locator('#projectCsvPager').isHidden())
 const empty=await captureDownload(page,'#projectCompareCsv',app)
 assert.deepEqual(empty.trimEnd().split('\r\n'),[header,...lines.filter(line=>inspect(line,'petro','end_x_um','down'))])
 assert.equal(empty.trimEnd().split('\r\n').length,2)
 await method.selectOption('scan')
 assert.equal(await column.inputValue(),'')
 await column.selectOption('intensity')
 await direction.selectOption('up')
 const expected=lines.filter(line=>inspect(line,'scan','intensity','up'))
 assert(expected.length>51)
 assert.equal(await count.getAttribute('data-total'),String(expected.length-1))
 const pager=page.locator('#projectCsvPager'),number=page.locator('#projectCsvPage')
 const button=step=>pager.locator('[data-step='+step+']')
 async function checkPage(index){
  assert.equal(await number.inputValue(),String(index))
  const offset=(index-1)*50
  const sample=await preview.evaluateAll(rows=>rows.map(row=>Array.from(row.cells,cell=>cell.textContent).slice(1)))
  assert.deepEqual(sample,expected.slice(1+offset,51+offset).map(line=>{
   const cells=line.split(',')
   return [cells[13],JSON.parse(cells[14]),JSON.parse(cells[16]),cells[17],cells[18],'+'+cells[19],cells[21],cells[26]]
  }))
  assert.equal(await count.getAttribute('data-total'),String(expected.length-1))
 }
 await checkPage(1)
 assert(await button('previous').isDisabled())
 await button('next').click()
 await checkPage(2)
 await number.fill('3')
 await number.press('Enter')
 await checkPage(3)
 await button('last').click()
 await checkPage(Math.ceil((expected.length-1)/50))
 assert(await button('next').isDisabled())
 const filtered=await captureDownload(page,'#projectCompareCsv',app)
 assert.deepEqual(filtered.trimEnd().split('\r\n'),[header,...expected])
 await direction.selectOption('down')
 assert.equal(await number.inputValue(),'1')
 await direction.selectOption('up')
 await checkPage(1)
 return filtered
}
function testExceedanceSorting(){
 const results=[{id:'card',method:'petro',source:'sorting'}]
 const report={results,referenceColumnVersion:3,referenceTolerances:{petro:{absolute:0,relativePercent:0,
  columns:{x_um:{unit:'µm',absolute:10,relativePercent:0}}}}}
 const run=(id,rows)=>({id,report,outputs:new Map([['card',{columns:['x_um','y_um'],rows}]])})
 const earlier=run('before',[[0,0],[0,0]]),later=run('after',[[20,2],[-15,-3]])
 const comparison={earlier,later,numeric:ProjectReference.report(earlier,later)}
 const samples=sort=>ProjectReference.filteredPreview(earlier,later,comparison,{sort}).examples
 assert.deepEqual(samples('absolute').map(row=>row.signedDelta),[20,-15,-3,2])
 assert.deepEqual(samples('ratio').map(row=>row.signedDelta),[2,-3,20,-15])
 assert.deepEqual(samples('ratio').map(row=>row.ratio),[Infinity,Infinity,2,1.5])
 const filtered=ProjectReference.filteredPreview(earlier,later,comparison,{minAbs:3,minRatio:2})
 assert.deepEqual(filtered.examples.map(row=>row.signedDelta),[20,-3])
 const bounded=ProjectReference.filteredPreview(earlier,later,comparison,{minAbs:15,maxAbs:20,minRatio:1.5,maxRatio:2})
 assert.deepEqual(bounded.examples.map(row=>row.signedDelta),[20,-15])
 assert.equal(ProjectReference.filteredPreview(earlier,later,comparison,{maxAbs:0}).total,0)
}
async function verifySortedCsv(page,app,full){
 await page.locator('#projectCsvMethod').selectOption('')
 await page.locator('#projectCsvColumn').selectOption('')
 await page.locator('#projectCsvDirection').selectOption('')
 const sort=page.locator('#projectCsvSort')
 const pager=page.locator('#projectCsvPager')
 const [header,...lines]=full.trimEnd().split('\r\n')
 const summaries=lines.filter(line=>line.startsWith('2,"result",'))
 const exceedances=lines.filter(line=>line.startsWith('2,"exceedance",'))
 let csv
 for(const [key,index] of [['absolute',25],['ratio',26]]){
  await sort.selectOption(key)
  assert.equal(await page.locator('#projectCsvPage').inputValue(),'1')
  const ordered=exceedances.slice().sort((a,b)=>Number(b.split(',')[index])-Number(a.split(',')[index]))
  const readPage=()=>page.locator('#projectCsvPreviewRows tr').evaluateAll(rows=>rows.map(row=>
   [1,2,6,8].map(i=>row.cells[i].textContent)))
  const expected=lines=>lines.map(line=>{
   const fields=line.split(',')
   return [fields[13],JSON.parse(fields[14]),(Number(fields[19])>0?'+':'')+fields[19],fields[26]]
  })
  assert.deepEqual(await readPage(),expected(ordered.slice(0,50)))
  await pager.locator('[data-step=next]').click()
  assert.deepEqual(await readPage(),expected(ordered.slice(50,100)))
  csv=await captureDownload(page,'#projectCompareCsv',app)
  assert.deepEqual(csv.trimEnd().split('\r\n'),[header,...summaries,...ordered])
 }
 return csv
}
async function verifyThresholdCsv(page,app,full){
 const method=page.locator('#projectCsvMethod'),column=page.locator('#projectCsvColumn')
 const sort=page.locator('#projectCsvSort'),direction=page.locator('#projectCsvDirection')
 const abs=page.locator('#projectCsvMinAbs'),ratio=page.locator('#projectCsvMinRatio')
 const maxAbs=page.locator('#projectCsvMaxAbs'),maxRatio=page.locator('#projectCsvMaxRatio')
 const count=page.locator('#projectCsvPreviewCount'),download=page.locator('#projectCompareCsv')
 await sort.selectOption('')
 await method.selectOption('petro')
 await column.selectOption('end_x_um')
 await direction.selectOption('up')
 await abs.fill('5')
 await ratio.fill('2.5')
 await maxAbs.fill('5')
 await maxRatio.fill('2.5')
 assert.equal(await count.getAttribute('data-total'),'1')
 await maxAbs.fill('4.99')
 assert(await download.isDisabled())
 await abs.fill('')
 assert.equal(await count.getAttribute('data-total'),'0')
 await maxAbs.fill('0')
 assert.equal(await count.getAttribute('data-total'),'0')
 await maxAbs.fill('')
 await maxRatio.fill('2.49')
 assert(await download.isDisabled())
 await ratio.fill('')
 assert.equal(await count.getAttribute('data-total'),'0')
 await maxRatio.fill('')
 await ratio.fill('2.51')
 assert.equal(await count.getAttribute('data-total'),'0')
 await ratio.fill('-1')
 assert(await download.isDisabled())
 await method.selectOption('scan')
 await column.selectOption('intensity')
 await abs.fill('1000')
 await maxAbs.fill('5000')
 await ratio.fill('500000000')
 await maxRatio.fill('800000000')
 await sort.selectOption('ratio')
 const [header,...lines]=full.trimEnd().split('\r\n')
 const selected=lines.filter(line=>line.split(',')[5]==='"scan"')
 const summaries=selected.filter(line=>line.startsWith('2,"result",'))
 const scored=selected.filter(line=>line.startsWith('2,"exceedance",')).map(line=>({line,cells:line.split(',')}))
 const expected=scored.filter(({cells})=>{
  const magnitude=Number(cells[25]),ratio=Number(cells[26])
  return cells[20]==='"up"'&&magnitude>=1000&&magnitude<=5000&&ratio>=500000000&&ratio<=800000000
 })
  .sort((a,b)=>Number(b.cells[26])-Number(a.cells[26]))
 assert(expected.length>50)
 assert.equal(await count.getAttribute('data-total'),String(expected.length))
 const preview=await page.locator('#projectCsvPreviewRows tr').evaluateAll(rows=>rows.map(row=>row.cells[1].textContent))
 assert.deepEqual(preview,expected.slice(0,50).map(({cells})=>cells[13]))
 const csv=await captureDownload(page,'#projectCompareCsv',app)
 assert.deepEqual(csv.trimEnd().split('\r\n'),[header,...summaries,...expected.map(({line})=>line)])
 return csv
}
const csvSettings={method:'scan',column:'intensity',direction:'up',sort:'ratio',
 minAbs:1000,maxAbs:5000,minRatio:500000000,maxRatio:800000000}
const csvFields={method:'Method',column:'Column',direction:'Direction',sort:'Sort',
  minAbs:'MinAbs',maxAbs:'MaxAbs',minRatio:'MinRatio',maxRatio:'MaxRatio'}
const scanPreset='XRD · интенсивность',oldPetroPreset='Петрография · координата',petroPreset='Петрография · проверка'
const copiedPreset='Петрография · строгий порог',discardedPreset='Временная копия'
const petroCsvSettings={method:'petro',column:'end_x_um',direction:'up',sort:'absolute',
 minAbs:5,maxAbs:5,minRatio:2.5,maxRatio:null}
async function selectCsvPreset(page,name){
 await page.locator('#projectCsvPreset').selectOption(name)
 await page.waitForFunction(()=>document.querySelector('#projectCompareCsvStatus').dataset.state==='selected')
}
async function createCsvPreset(page,name,state='saved'){
 await page.locator('#projectCsvPresetName').fill(name)
 await page.locator('#projectCsvCreatePreset').click()
 await page.waitForFunction(state=>document.querySelector('#projectCompareCsvStatus').dataset.state===state,state)
}
async function manageCsvPreset(page,action,name,state){
 await page.locator('#projectCsvPresetName').fill(name)
 await page.locator('#projectCsv'+action+'Preset').click()
 await page.waitForFunction(state=>document.querySelector('#projectCompareCsvStatus').dataset.state===state,state)
}
async function openCsvExchange(page){
 const panel=page.locator('#projectCsvExchange')
 if(await panel.getAttribute('open')===null)await panel.locator(':scope > summary').click()
}
async function exportCsvPresets(page,app){
 await openCsvExchange(page)
 return captureDownload(page,'#projectCsvPresetExport',app)
}
async function importCsvPresets(page,presets,state){
 await openCsvExchange(page)
 await page.locator('#projectCsvPresetInput').setInputFiles(file('csv-presets.json','application/json',Buffer.from(presets)))
 await page.waitForFunction(state=>document.querySelector('#projectCsvExchangeStatus').dataset.state===state,state)
}
async function verifyCsvPresetExchange(page,app,archive,presets,expectedCsv,petroCsv){
 const {project,files}=await unpack(archive)
 const saved=JSON.parse(presets)
 const local='Набор проекта назначения'
 const items=[{name:local,settings:csvSettings},{name:scanPreset,settings:petroCsvSettings}]
 const target=await SampleProject.pack({...project,referenceCsvPresets:{active:local,items}},
  hash=>files.find(entry=>entry.meta.hash===hash).blob)
 await importFile(page,bundleFile(Buffer.from(await target.arrayBuffer())),'saved')
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 const before=await exportCsvPresets(page,app)
 await importCsvPresets(page,JSON.stringify({...saved,version:99}),'error')
 assert.equal(await exportCsvPresets(page,app),before)
 await importCsvPresets(page,presets,'imported')
 const expected=[...items,...saved.items.map(entry=>entry.name===scanPreset?{...entry,name:scanPreset+' (2)'}:entry)]
 const exported=await exportCsvPresets(page,app)
 assert.deepEqual(JSON.parse(exported).items,expected)
 assert.equal(await page.locator('#projectCsvPreset').inputValue(),local)
 await importCsvPresets(page,presets,'imported')
 assert.equal(await exportCsvPresets(page,app),exported)
 await selectCsvPreset(page,scanPreset+' (2)')
 assert.equal(await verifyRestoredCsvSettings(page,app),expectedCsv)
 await selectCsvPreset(page,scanPreset)
 assert.equal(await verifyRestoredCsvSettings(page,app,petroCsvSettings),petroCsv)
 await selectCsvPreset(page,petroPreset)
 assert.equal(await verifyRestoredCsvSettings(page,app,petroCsvSettings),petroCsv)
}
async function verifyRestoredCsvSettings(page,app,settings=csvSettings){
 for(const [key,value] of Object.entries(settings))
  assert.equal(await page.locator('#projectCsv'+csvFields[key]).inputValue(),String(value??''))
 const csv=await captureDownload(page,'#projectCompareCsv',app)
 const count=await page.locator('#projectCsvPreviewCount').getAttribute('data-total')
 assert.equal(Number(count),csv.split('\r\n').filter(line=>line.startsWith('2,"exceedance",')).length)
 return csv
}
async function clearCsvDraft(page){
 for(const key of ['minAbs','maxAbs','minRatio','maxRatio'])await page.locator('#projectCsv'+csvFields[key]).fill('')
 for(const key of ['method','column','direction','sort'])await page.locator('#projectCsv'+csvFields[key]).selectOption('')
}
async function exportReview(page,app,project,report){
 const target=project.results.find(r=>r.method==='camera')
 const button='#projectBatchReport tr[data-result-id="'+target.id+'"] .project-review-export'
 assert.equal(await page.locator('#projectBatchReport .project-review-export').count(),4)
 const review=Buffer.from(await captureDownload(page,button,app,'base64'),'base64')
 const unpacked=await unpack(review)
 assert.notEqual(unpacked.project.id,project.id)
 assert.equal(unpacked.project.referenceRunId,undefined)
 assert.equal(unpacked.project.referenceTolerances,undefined)
 assert.equal(unpacked.project.referenceCsvPresets,undefined)
 assert.deepEqual(unpacked.project.results,[target])
 const [{report:saved,record}]=await archiveHistory(review)
 assert.equal(saved.referenceRunId,undefined)
 assert.equal(saved.referenceTolerances,undefined)
 assert.equal(saved.completedAt,report.completedAt)
 assert.equal(saved.appVersion,report.appVersion)
 assert.deepEqual(saved.results,report.results.filter(r=>r.id===target.id))
 assert.deepEqual(new Set(unpacked.files.map(file=>file.meta.hash)),new Set([record.hash,...target.files.map(file=>file.hash)]))
 return review
}
async function checkProjectSearch(page,reviewId,entryId){
 const projects=page.locator('#projectSelect'),query=page.locator('#projectSearch')
 const results=page.locator('#projectSearchResults button')
 await page.locator('#projectName').fill('Review from Windows')
 await page.locator('#projectRename').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectSelect').selectedOptions[0].textContent==='Review from Windows')
 const other=await projects.locator('option').first().getAttribute('value')
 assert.notEqual(other,reviewId)
 await projects.selectOption(other)
 await page.waitForFunction(()=>document.querySelector('#projectTitle').textContent!=='Review from Windows')
 await query.fill('review nonexistent-phase')
 assert.equal(await results.count(),0)
 await query.fill('Review КАЛИБРОВКА пары.txt')
 assert.equal(await results.count(),1)
 await results.first().press('Enter')
 await page.waitForFunction(({reviewId,entryId})=>document.querySelector('#projectSelect').value===reviewId&&
  document.activeElement.parentElement.dataset.resultId===entryId&&document.activeElement.parentElement.open,{reviewId,entryId})
 await query.fill('Anatase XRD')
 assert((await results.allTextContents()).some(result=>result.includes('контроль.xy')))
 await query.clear()
}
async function acceptReview(page,app,review,sourceProject,sourceReport){
 const expected=sourceProject.results.find(r=>r.method==='camera')
 const {project}=await unpack(review)
 assert.deepEqual(project.results,[expected])
 const offline=sourceReport.results.find(r=>r.id===expected.id)
 const history=await archiveHistory(review)
 assert.equal(history.length,1)
 assert.deepEqual(history[0].report.results,[offline])
 await importFile(page,bundleFile(review),'saved')
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 assert.equal(await items(page).count(),1)
 assert.deepEqual(JSON.parse(await captureDownload(page,'#projectReplayDownload',app)),history[0].report)
 await verifyDownloads(page,project,app)
 const recomputed=await batchReport(page,project,app)
 assert.deepEqual(recomputed.results,[offline])
 assert.deepEqual(recomputed.summary,history[0].report.summary)
 await checkProjectSearch(page,await page.locator('#projectSelect').inputValue(),expected.id)
 return recomputed
}

async function verifyMixed(page,project,app){
 const report=await batchReport(page,project,app)
 const byMethod=Object.fromEntries(report.results.map(r=>[r.method,r]))
 const {camera,xrd,rings,powder,ion,scan,lab}=byMethod
 const {summary}=report
 assert.deepEqual([summary.total,summary.match,summary.different,summary.shape,summary.error,summary.legacy],[19,13,3,1,1,1])
 assert.equal(camera.differences,2)
 assert.equal(camera.maxDelta,1)
 assert.deepEqual(camera.samples.map(cell=>cell.column),['estimated_length_mm','hkl'])
 assert.equal(xrd.shape[0].area,'table')
 assert.equal(xrd.rows,xrd.savedRows+1)
 assert.equal(rings.reason,'calculation_failed')
 assert.equal(powder.state,'legacy')
 assert.equal(ion.samples[0].area,'map')
 assert.equal(ion.maxDelta,.25)
 assert.equal(scan.differences,60)
 assert.equal(scan.samples.length,50)
 assert.equal(lab.state,'match')
 const filter=page.locator('#projectBatchFilter')
 const visible=page.locator('#projectBatchReport tbody tr:not([hidden])')
 assert.equal(await filter.inputValue(),'all')
 await filter.selectOption('attention')
 assert.equal(await visible.count(),summary.total-summary.match)
 assert.equal(await page.locator('#projectBatchReport tr[data-state="match"]:visible').count(),0)
 await filter.selectOption('error')
 assert.equal(await visible.count(),1)
 assert.equal(await visible.getAttribute('data-result-id'),rings.id)
 assert.deepEqual(JSON.parse(await captureDownload(page,'#projectReplayDownload',app)),report)
 await filter.selectOption('different')
 assert.equal(await visible.count(),summary.different)
 const search=page.locator('#projectBatchSearch'),clear=page.locator('#projectBatchClear')
 const count=page.locator('#projectBatchCount')
 if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1.5))
 else await page.evaluate(()=>document.body.style.zoom='1.5')
 try{
  await filter.press('Tab')
  assert.equal(await search.evaluate(node=>document.activeElement===node),true)
  for(const method of ['КАЛИБРОВКА','calibration','标定']){
   await search.fill(method+' '+camera.source.slice(0,40))
   assert.equal(await visible.count(),1)
   assert.equal(await visible.getAttribute('data-result-id'),camera.id)
   assert.match(await count.textContent(),/1 \/ 19$/)
  }
  await search.fill('no-such-method-or-source')
  assert.equal(await visible.count(),0)
  assert.equal(await page.locator('#projectBatchReport').isHidden(),true)
  assert.match(await count.textContent(),/0 \/ 19$/)
  await search.press('Escape')
  assert.equal(await search.inputValue(),'')
  assert.equal(await filter.inputValue(),'different')
  assert.equal(await visible.count(),summary.different)
  await search.fill('标定')
  await search.press('Tab')
  assert.equal(await clear.evaluate(node=>document.activeElement===node),true)
  assert(await page.locator('#projectBatchFilters').evaluate(node=>node.scrollWidth<=node.clientWidth+1))
  await clear.press('Enter')
  assert.equal(await search.evaluate(node=>document.activeElement===node),true)
  assert.equal(await search.inputValue(),'')
  assert.equal(await filter.inputValue(),'all')
  assert.equal(await clear.isDisabled(),true)
  assert.equal(await visible.count(),summary.total)
  for(const [term,cards] of [
   ['ANATASE XRD',[xrd]],['3C SiC',[byMethod.blind,byMethod.sic]],['APT',[lab]],['TEM-indexing.png',[byMethod.penta]]
  ]){
   await search.fill(term)
   const resultIds=await visible.evaluateAll(rows=>rows.map(row=>row.dataset.resultId))
   assert.deepEqual(resultIds,cards.map(card=>card.id),term)
  }
  await search.fill(project.name)
  assert.equal(await visible.count(),summary.total)
  await search.press('Escape')
 }finally{
  if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1))
  else await page.evaluate(()=>document.body.style.zoom='')
 }
 console.log('Report search: sample, phase, SiC polytype, instrument, file, RU/EN/ZH method and source, status, Tab/Escape/Enter at 150% passed.')
 const row=page.locator('#projectBatchReport tbody tr[data-result-id="'+camera.id+'"]')
 await row.locator('summary').press('Enter')
 assert.match(await row.textContent(),/estimated_length_mm.*wrong family/s)
 const exported=await exportProject(page,app)
 const current=(await unpack(exported)).project
 assert.deepEqual(current.results,project.results)
 return {report,archive:exported}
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
 testExceedanceSorting()
 testToleranceBoundaries()
 await testTemplateFormat()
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
 assert(await page.locator('#projectReplayAll').isDisabled())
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
 const archive=await exportProject(page,app)
 assert.equal(archive.subarray(0,8).toString(),'ASPROJ4\n')
 // Exercise the previous archive format with the same original-file payload.
 const older=Buffer.from(archive)
 const manifestLength=older.readUInt32LE(8),versionOffset=older.indexOf('"version":4',12)
 assert(versionOffset>=12&&versionOffset<12+manifestLength)
 older[6]=50;older[versionOffset+10]=50
 const project=await verifyBundle(archive)
 const altered=Buffer.from(archive);altered[altered.length-1]^=1
 const damaged=await unpack(archive)
 const hashAtEnd=damaged.files.at(-1).meta.hash
 const damagedEntry=project.results.find(r=>r.files.some(file=>file.hash===hashAtEnd))
 const damagedFile=damagedEntry.files.find(file=>file.hash===hashAtEnd)
 const diagnostic=page.locator('#projectStatus')
 await importFile(page,bundleFile(altered),'invalid')
 assert.match(await diagnostic.textContent(),/Контрольная сумма/)
 for(const text of [damagedFile.name,damagedEntry.source,damagedFile.size+' B'])assert((await diagnostic.textContent()).includes(text))
 await importFile(page,bundleFile(archive.subarray(0,-1)),'invalid')
 assert.match(await diagnostic.textContent(),/записан не полностью/)
 assert((await diagnostic.textContent()).includes(damagedFile.name))
 assert.equal(await list.inputValue(),original)
 assert.equal(await list.locator('option').count(),2)
 await importFile(page,bundleFile(older),'saved')
 const copied=await list.inputValue()
 assert.notEqual(copied,original)
 assert.equal(await list.locator('option').count(),3)
 await verifyDownloads(page,project,app)
 const batch=await verifyBatch(page,project,app)
 assert.equal(batch.referenceRunId,undefined)
 const reference=await page.locator('#projectHistorySelect').inputValue()
 await chooseReference(page,reference)
 await setTolerance(page,'lab');await setTolerance(page,'petro')
 for(const [column,rule] of Object.entries(profiles.petro.columns))await setTolerance(page,'petro',rule,column)
 for(const [column,rules] of Object.entries(profiles.petro.ranges))
  for(const rule of rules)await setRange(page,column,rule)
 await setRange(page,'end_x_um',{...profiles.petro.ranges.end_x_um[0],max:3.01},'invalid')
 await setRange(page,'end_x_um',profiles.petro.ranges.end_x_um[0],'saved','0')
 const savedArchive=await exportProject(page,app)
 const cleanHistory=await archiveHistory(savedArchive)
 assert.deepEqual(cleanHistory.map(item=>item.report),[batch])
 const exportedReference=(await unpack(savedArchive)).project
 assert.equal(exportedReference.referenceRunId,reference)
 assert.deepEqual(exportedReference.referenceTolerances,profiles)
 await assert.rejects(SampleProject.pack({...exportedReference,referenceRunId:'absent'},()=>null),/invalid reference run/)
 const damagedHistory=Buffer.from(savedArchive);damagedHistory[damagedHistory.length-1]^=1
 await importFile(page,bundleFile(damagedHistory),'invalid')
 assert.equal(await list.inputValue(),copied)
 const detail=orig(page,'camera')
 await detail.locator('.project-replay').press('Enter')
 await page.waitForFunction(()=>document.querySelector('[data-method=camera] .project-replay-status').dataset.state==='match')
 await page.waitForFunction(id=>{
  const note=document.querySelector('[data-method=camera] .project-card-reference')
  return note.dataset.referenceId===id&&note.dataset.state==='same'
 },reference)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await fs.writeFile(path.join(report,'sample.asproj'),savedArchive)
  await fs.writeFile(path.join(report,'recalculation.json'),JSON.stringify(batch,null,2)+'\n')
  await fs.writeFile(path.join(report,'result.txt'),[await page.locator('header .version').textContent(),os.version(),process.arch,
   'Project replay offline: all analysis cards reproduced from saved inputs; original files and archive integrity passed.'].join('\n')+'\n')
  await page.screenshot({path:path.join(report,'sample-project.png'),fullPage:true})
 }
 const template=await exportTemplate(page,app)
 assert.deepEqual(JSON.parse(template),{format:'analytics-studio-tolerance-template',version:1,profile:profiles})
 if(report)await fs.writeFile(path.join(report,'tolerances.json'),template)
 const fixture=await mixedFixture(page,savedArchive)
 await importFile(page,bundleFile(fixture.archive),'saved')
 const receivedTemplate=await applySelectedTemplate(page,app,template,{checkInvalid:true})
 if(report)await fs.writeFile(path.join(report,'selected-tolerances.json'),receivedTemplate)
 const {report:mixed,archive:mixedArchive}=await verifyMixed(page,fixture.project,app)
 const review=await exportReview(page,app,fixture.project,mixed)
 const mixedHistory=await archiveHistory(mixedArchive)
 assert.equal(mixed.referenceRunId,reference)
 const automatic=await automaticComparison(page,app,reference,{same:13,changed:6,added:0,removed:0})
 assertChanged(automatic)
 assertNumericalControls(automatic)
 assert.equal(await page.locator('#projectReferenceToleranceReport tr[data-state=exceeded][data-method=petro]').count(),1)
 assert.equal(await page.locator('#projectReferenceToleranceReport tr[data-state=within][data-method=lab]').count(),1)
 assert.deepEqual(mixed.referenceTolerances,selectedProfile)
 assert.equal(mixed.referenceColumnVersion,3)
 assert.deepEqual(mixedHistory.map(item=>item.report),[batch,mixed])
 assert.deepEqual(mixedHistory[0].record,cleanHistory[0].record)
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 assert.deepEqual(await automaticComparison(page,app,reference,{same:13,changed:6,added:0,removed:0}),automatic)
 const referenceCsv=await verifyReferenceCsv(page,app,automatic)
 const filteredCsv=await verifyFilteredCsv(page,app,referenceCsv)
 const sortedCsv=await verifySortedCsv(page,app,referenceCsv)
 const thresholdCsv=await verifyThresholdCsv(page,app,referenceCsv)
 await page.locator('#projectCsvSave').click()
 await page.waitForFunction(()=>document.querySelector('#projectCompareCsvStatus').dataset.state==='saved')
 await createCsvPreset(page,scanPreset)
 await createCsvPreset(page,scanPreset,'error')
 for(const key of ['method','column','direction','sort'])await page.locator('#projectCsv'+csvFields[key]).selectOption(petroCsvSettings[key])
 for(const key of ['minAbs','maxAbs','minRatio','maxRatio'])await page.locator('#projectCsv'+csvFields[key]).fill(String(petroCsvSettings[key]??''))
 await createCsvPreset(page,oldPetroPreset)
 await manageCsvPreset(page,'Rename',scanPreset,'error')
 await manageCsvPreset(page,'Rename',petroPreset,'saved')
 assert.equal(await page.locator('#projectCsvPreset').inputValue(),petroPreset)
 const petroPresetCsv=await verifyRestoredCsvSettings(page,app,petroCsvSettings)
 await manageCsvPreset(page,'Duplicate',copiedPreset,'selected')
 assert.equal(await verifyRestoredCsvSettings(page,app,petroCsvSettings),petroPresetCsv)
 await page.locator('#projectCsvMinRatio').fill('2.51')
 await page.locator('#projectCsvSave').click()
 await page.waitForFunction(()=>document.querySelector('#projectCompareCsvStatus').dataset.state==='saved')
 await selectCsvPreset(page,petroPreset)
 assert.equal(await verifyRestoredCsvSettings(page,app,petroCsvSettings),petroPresetCsv)
 await manageCsvPreset(page,'Duplicate',discardedPreset,'selected')
 page.once('dialog',dialog=>dialog.dismiss())
 await page.locator('#projectCsvDeletePreset').click()
 assert.equal(await page.locator('#projectCsvPreset').inputValue(),discardedPreset)
 page.once('dialog',dialog=>dialog.accept())
 await page.locator('#projectCsvDeletePreset').click()
 await page.waitForFunction(()=>document.querySelector('#projectCsvPreset').value==='')
 assert.equal(await page.locator('#projectCsvPreset option').count(),4)
 assert.match(petroPresetCsv,/"end_x_um","end_x_um","µm",3000,3005,5,"up",2/)
 assert.equal(await verifyRestoredCsvSettings(page,app),thresholdCsv)
 await selectCsvPreset(page,scanPreset)
 const savedCsvArchive=await exportProject(page,app)
 const savedCsvProject=(await unpack(savedCsvArchive)).project
 const presetBundle=await exportCsvPresets(page,app)
 assert.deepEqual(JSON.parse(presetBundle),{format:'analytics-studio-csv-presets',version:1,items:savedCsvProject.referenceCsvPresets.items})
 assert.deepEqual(savedCsvProject.referenceCsvSettings,csvSettings)
 assert.deepEqual(savedCsvProject.referenceCsvPresets,{active:scanPreset,items:[
  {name:scanPreset,settings:csvSettings},{name:petroPreset,settings:petroCsvSettings},
  {name:copiedPreset,settings:{...petroCsvSettings,minRatio:2.51}}
 ]})
 await assert.rejects(SampleProject.pack({...savedCsvProject,referenceCsvSettings:{...csvSettings,maxAbs:0}},()=>null),/invalid reference CSV settings/)
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 assert.equal(await page.locator('#projectCsvPreset').inputValue(),scanPreset)
 assert.equal(await verifyRestoredCsvSettings(page,app),thresholdCsv)
 const comparison=await compareHistory(page,app,{same:13,changed:6,added:0,removed:0})
 assertChanged(comparison)
 assert(await page.locator('#projectCompareCsv').isDisabled())
 assert.equal(comparison.earlier.id,mixedHistory[0].record.id)
 assert.equal(comparison.later.id,mixedHistory[1].record.id)
 const old={id:'old',report:batch},next={id:'new',report:{...batch,results:[...batch.results.slice(1),{...batch.results[0],id:'new-card'}]}}
 const coverage=ProjectHistory.comparison(old,next)
 assert.deepEqual(coverage.summary,{same:18,changed:0,added:1,removed:1})
 if(report){
  await fs.writeFile(path.join(report,'mixed.asproj'),savedCsvArchive)
  await fs.writeFile(path.join(report,'review.asproj'),review)
  await fs.writeFile(path.join(report,'history-comparison.json'),JSON.stringify(comparison,null,2)+'\n')
  await fs.writeFile(path.join(report,'reference-comparison.json'),JSON.stringify(automatic,null,2)+'\n')
  await fs.writeFile(path.join(report,'reference-comparison.csv'),referenceCsv)
  await fs.writeFile(path.join(report,'filtered-exceedances.csv'),filteredCsv)
  await fs.writeFile(path.join(report,'sorted-exceedances.csv'),sortedCsv)
  await fs.writeFile(path.join(report,'threshold-exceedances.csv'),thresholdCsv)
  await fs.writeFile(path.join(report,'preset-petro.csv'),petroPresetCsv)
  await fs.writeFile(path.join(report,'csv-presets.json'),presetBundle)
  await fs.writeFile(path.join(report,'differences.json'),JSON.stringify(mixed,null,2)+'\n')
  await page.screenshot({path:path.join(report,'project-differences.png'),fullPage:true})
 }
 const latest=mixedHistory[1].record.id
 await chooseReference(page,latest)
 const changedReference=await batchReport(page,fixture.project,app)
 assert.equal(changedReference.referenceRunId,latest)
 await automaticComparison(page,app,latest,{same:19,changed:0,added:0,removed:0})
 await setTolerance(page,'petro',{absolute:5,relativePercent:0})
 await chooseReference(page,'')
 const cleared=await exportProject(page,app)
 assert.equal((await unpack(cleared)).project.referenceRunId,undefined)
 const clearedProfile=(await unpack(cleared)).project.referenceTolerances.petro
 assert.equal(clearedProfile.absolute,5)
 assert.deepEqual(clearedProfile.columns,selectedProfile.petro.columns)
 assert.deepEqual(clearedProfile.ranges,selectedProfile.petro.ranges)
 await selectRangeColumn(page,'end_x_um')
 await page.locator('#projectRangePick').selectOption('2')
 await page.locator('#projectRangeDelete').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#projectRangeStatus').dataset.state==='saved')
 const afterDelete=await exportProject(page,app)
 assert.deepEqual((await unpack(afterDelete)).project.referenceTolerances.petro.ranges.end_x_um,[...destinationProfile.petro.ranges.end_x_um.slice(0,2),retainedTail])
 const historyAfterDelete=await archiveHistory(afterDelete)
 assert.deepEqual(historyAfterDelete[1].report.referenceTolerances.petro.ranges,selectedProfile.petro.ranges)
 const historyAfterClear=await archiveHistory(cleared)
 assert.deepEqual(historyAfterClear[1].report.referenceTolerances,selectedProfile)
 assert.equal(historyAfterClear[1].report.referenceRunId,reference)
 assert.equal(historyAfterClear[2].report.referenceRunId,latest)
 await chooseTemplate(page,template,'ready')
 await page.locator('#projectTemplateMode').selectOption('replace')
 const resetRange=page.locator('#projectTemplatePreview select[data-change-id="petro:ranges:end_y_um:reset:0"]')
 const resetResult=page.locator('#projectTemplateResultRows [data-method=petro][data-column=end_y_um] td:last-child')
 assert.equal(await resetResult.textContent(),'Нет диапазонов')
 await resetRange.selectOption('keep')
 assert.match(await resetResult.textContent(),/40 µm/)
 await resetRange.selectOption('incoming')
 await page.locator('#projectTemplatePreview select[data-change-id="camera:base:"]').selectOption('keep')
 await confirmTemplate(page)
 const replacement=JSON.parse(await exportTemplate(page,app)).profile
 assert.deepEqual(replacement,{...profiles,camera:destinationProfile.camera,petro:{
  ...profiles.petro,ranges:{...profiles.petro.ranges,x_um:[mergedX],end_x_um:[
   destinationProfile.petro.ranges.end_x_um[0],...profiles.petro.ranges.end_x_um,retainedTail
  ]}
 }})
 await setTolerance(page,'camera',{absolute:11,relativePercent:0})
 const edited=JSON.parse(await exportTemplate(page,app)).profile
 assert.equal(edited.camera.absolute,11)
 page.once('dialog',dialog=>dialog.dismiss())
 await page.locator('#projectTemplateUndo').press('Enter')
 assert.deepEqual(JSON.parse(await exportTemplate(page,app)).profile,edited)
 const restored=await undoTemplate(page,app,(await unpack(afterDelete)).project.referenceTolerances,true)
 assert.deepEqual(await archiveHistory(restored),historyAfterDelete)
 console.log('Project replay offline: pinned reference, automatic comparison, changing and clearing the reference, and original file checksums passed.')
}

module.exports=checkProject
module.exports.acceptReview=acceptReview
module.exports.acceptTransfer=async(page,archive,mixedArchive,app,template,presetBundle)=>{
 const project=await verifyBundle(archive)
 const reference=project.referenceRunId
 const sourceClean=await archiveHistory(archive)
 const sourceMixed=await archiveHistory(mixedArchive)
 assert.equal(sourceClean.length,1)
 assert.equal(sourceMixed.length,2)
 assert.equal(reference,sourceClean[0].record.id)
 await page.locator('#projectNav').click()
 assert.equal(await page.locator('#projectSelect option').count(),0)
 await importFile(page,bundleFile(archive),'saved')
 await page.reload()
 await page.locator('#projectNav').click()
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 assert.equal(await page.locator('#projectReferenceSelect').inputValue(),reference)
 assert.deepEqual(JSON.parse(await captureDownload(page,'#projectReplayDownload',app)),sourceClean[0].report)
 await verifyDownloads(page,project,app)
 const batch=await verifyBatch(page,project,app)
 const cleanComparison=await automaticComparison(page,app,reference,{same:19,changed:0,added:0,removed:0})
 assert.equal(batch.referenceRunId,reference)
 const cleanArchive=await exportProject(page,app)
 assert.equal((await unpack(cleanArchive)).project.referenceRunId,reference)
 assert.deepEqual((await unpack(cleanArchive)).project.referenceTolerances,profiles)
 const receivedClean=await archiveHistory(cleanArchive)
 assert.deepEqual(receivedClean.slice(0,1),sourceClean)
 assert.equal(receivedClean.length,2)

 await importFile(page,bundleFile(mixedArchive),'saved')
 await page.waitForFunction(()=>document.querySelector('#projectBatchStatus').dataset.state==='history')
 assert.equal(await page.locator('#projectReferenceSelect').inputValue(),reference)
 const savedAutomatic=await automaticComparison(page,app,reference,{same:13,changed:6,added:0,removed:0})
 assertChanged(savedAutomatic);assertNumericalControls(savedAutomatic)
 assert.equal(await page.locator('#projectCsvPreset').inputValue(),scanPreset)
 const restoredSettingsCsv=await verifyRestoredCsvSettings(page,app)
 await selectCsvPreset(page,petroPreset)
 const savedPetroPresetCsv=await verifyRestoredCsvSettings(page,app,petroCsvSettings)
 const presets=page.locator('#projectCsvPreset')
 assert.deepEqual(await presets.locator('option').evaluateAll(options=>options.map(option=>option.value)),['',scanPreset,petroPreset,copiedPreset])
 await selectCsvPreset(page,copiedPreset)
 const copyCsv=await verifyRestoredCsvSettings(page,app,{...petroCsvSettings,minRatio:2.51})
 assert(!copyCsv.includes('"exceedance"'))
 await selectCsvPreset(page,scanPreset)
 assert.equal(await verifyRestoredCsvSettings(page,app),restoredSettingsCsv)
 await clearCsvDraft(page)
 const savedReferenceCsv=await verifyReferenceCsv(page,app,savedAutomatic)
 const savedFilteredCsv=await verifyFilteredCsv(page,app,savedReferenceCsv)
 const savedSortedCsv=await verifySortedCsv(page,app,savedReferenceCsv)
 const savedThresholdCsv=await verifyThresholdCsv(page,app,savedReferenceCsv)
 assert.equal(restoredSettingsCsv,savedThresholdCsv)
 const comparison=await compareHistory(page,app,{same:13,changed:6,added:0,removed:0})
 assertChanged(comparison)
 const restored=await undoTemplate(page,app,destinationProfile)
 const restoredProject=(await unpack(restored)).project
 const transferred=(await unpack(mixedArchive)).project
 assert.deepEqual(restoredProject.results,transferred.results)
 assert.equal(restoredProject.referenceRunId,reference)
 assert.deepEqual(await archiveHistory(restored),sourceMixed)
 const receivedTemplate=await applySelectedTemplate(page,app,template)
 const {report:mixed,archive:updated}=await verifyMixed(page,(await unpack(mixedArchive)).project,app)
 assert.equal(mixed.referenceRunId,reference)
 const automatic=await automaticComparison(page,app,reference,{same:13,changed:6,added:0,removed:0})
 assertChanged(automatic);assertNumericalControls(automatic)
 assert.deepEqual(automatic.numeric,savedAutomatic.numeric)
 const recomputedSettingsCsv=await verifyRestoredCsvSettings(page,app)
 assert.equal(recomputedSettingsCsv.replaceAll(automatic.later.id,savedAutomatic.later.id),savedThresholdCsv)
 await clearCsvDraft(page)
 const referenceCsv=await verifyReferenceCsv(page,app,automatic)
 assert.equal(referenceCsv.replaceAll(automatic.later.id,savedAutomatic.later.id),savedReferenceCsv)
 const filteredCsv=await verifyFilteredCsv(page,app,referenceCsv)
 assert.equal(filteredCsv.replaceAll(automatic.later.id,savedAutomatic.later.id),savedFilteredCsv)
 assert.notEqual(automatic.earlier.id,sourceMixed[1].record.id)
 assert.deepEqual(automatic.rows,savedAutomatic.rows)
 const receivedMixed=await archiveHistory(updated)
 assert.deepEqual(receivedMixed.slice(0,2),sourceMixed)
 assert.equal(receivedMixed.length,3)
 const receivedProject=(await unpack(updated)).project
 assert.equal(receivedProject.referenceRunId,reference)
 assert.deepEqual(receivedProject.referenceTolerances,selectedProfile)
 assert.equal(await exportTemplate(page,app),receivedTemplate)
 console.log('Cross-host selective tolerance import: '+JSON.stringify({
  previewMatchedSavedRanges:true,undoRestoredTransferredProfile:true,
  applied:receivedProject.referenceTolerances.petro.ranges.x_um[0],
  preserved:{method:receivedProject.referenceTolerances.camera,
   conflictKept:receivedProject.referenceTolerances.petro.columns.distance_um,
   adjacentRanges:receivedProject.referenceTolerances.petro.ranges.end_x_um,
   petroDefault:receivedProject.referenceTolerances.petro.absolute,unselectedColumn:receivedProject.referenceTolerances.petro.columns.y_um,
   destinationOnlyRange:receivedProject.referenceTolerances.petro.ranges.end_y_um[0]}
 }))
 console.log('Cross-host directional ranges: '+JSON.stringify({referenceRetained:true,unchanged:cleanComparison.summary,
  controlled:automatic.summary,retainedReports:sourceMixed.length,totalReports:receivedMixed.length,
  checkedRows:batch.summary.checkedRows,mapChannels:batch.summary.mapChannels,numeric:automatic.numeric.summary,
  exceedances:automatic.numeric.cards.filter(card=>card.exceeded).flatMap(card=>card.examples)}))
 await verifyCsvPresetExchange(page,app,mixedArchive,presetBundle,savedThresholdCsv,savedPetroPresetCsv)
 return {batch,mixed,comparison,savedAutomatic,automatic,receivedTemplate,savedReferenceCsv,referenceCsv,savedFilteredCsv,savedSortedCsv,savedThresholdCsv,savedPetroPresetCsv}
}
