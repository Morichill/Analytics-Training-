const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs/promises')
const path=require('node:path')
const scan=require('./au-star-resample.cjs')
const captureDownload=require('./capture-download.cjs')

const algorithms=['area','triangle','nearest']
const sources=[
 {file:'SAED-AuStarFull.png',size:91,radius:24,
  sha256:'5f149e2ac71faca2e8bae9f854bda2c02ad9fa9f749e9d58d2d493f9d8fa5446'},
 {file:'SAED-AuStar.png',size:73,radius:19.1,
  sha256:'16f4fdc6b0913e87fff734b9a3c63b1c773cb5a849359e78fa0771a4b2eb9129'}
]
const indexed=row=>row.status==='indexed'

module.exports=async function checkAuStarResolution(page,report,app,run){
 const matrix=[],inputs=[]
 for(const spec of sources){
  const bytes=await fs.readFile(path.join(__dirname,'..','atlas',spec.file))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),spec.sha256)
  const input={source:'data:image/png;base64,'+bytes.toString('base64'),nativeSize:spec.size,radius:spec.radius}
  inputs.push(input)
  const sizes=Array.from({length:spec.size-15},(_,index)=>index+16)
  const series=await page.evaluate(scan,{...input,algorithms,sizes})
  assert.equal(series.length,algorithms.length*sizes.length)
  for(const row of series){
   if(row.size>=40)assert(indexed(row),spec.file+' '+row.algorithm+' '+row.size+' px: '+row.status)
   if(row.size<32)assert(!indexed(row),spec.file+' '+row.algorithm+' '+row.size+' px should be unresolved')
   if(indexed(row))assert(row.supported===5&&row.reference>=9&&row.outer>=7&&row.pairs>=2&&
    row.outer-Math.max(...row.controls)>=(row.detector==='aperture'?4:3))
  }
  matrix.push(...series.map(row=>({source:spec.file,sha256:spec.sha256,...row})))
 }
 assert.equal(matrix.length,402)
 const target=matrix.filter(row=>row.size>=40&&row.size<=68)
 assert.equal(target.length,174)
 assert(target.some(row=>row.markers===0&&row.detector==='compact'))

 // Check the former gaps through the ordinary PNG upload and calibration UI.
 const [full,reduced]=inputs
 const examples=[
  ...await page.evaluate(scan,{...full,algorithms:['area'],sizes:[40,42],exportPng:true}),
  ...await page.evaluate(scan,{...full,algorithms:['nearest'],sizes:[56],exportPng:true}),
  ...await page.evaluate(scan,{...reduced,algorithms:['nearest'],sizes:[42,51],exportPng:true}),
  ...await page.evaluate(scan,{...reduced,algorithms:['triangle'],sizes:[40],exportPng:true,
   variants:['transpose','inner-only','outer-rotated']})
 ]
 const example=examples[5]
 assert.equal(example.markers,0)
 assert.deepEqual([example.reference,example.outer,example.controls],[10,8,[0,0,0,0]])
 assert(examples.slice(0,7).every(indexed))
 assert(examples.slice(7).every(row=>!indexed(row)),JSON.stringify(examples.slice(7).map(({variant,status})=>({variant,status}))))
 const names=['pdf-area-40','pdf-area-42','pdf-nearest-56','jpeg-nearest-42','jpeg-nearest-51','jpeg-triangle-40',
  'jpeg-triangle-40-transposed','jpeg-triangle-40-inner-only','jpeg-triangle-40-outer-rotated']
 const g111=10*Math.sqrt(3)/4.078
 async function importRow(row,index){
  const buffer=Buffer.from(row.png,'base64'),name='Au-star-'+names[index]+'.png'
  await run({name,mimeType:'image/png',buffer},name,g111,row.bar,row.status,'#blindPentaWeak')
  assert.equal(await page.locator('#blindCsv').isDisabled(),!indexed(row))
  if(indexed(row)){
   assert.equal(await page.locator('#blindStatus').getAttribute('data-detector'),'compact')
   assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
  }
  if(report)await fs.writeFile(path.join(report,name),buffer)
 }
 for(const [index,row] of examples.entries())if(row!==example)await importRow(row,index)
 await importRow(example,5)
 assert.equal(await page.inputValue('#blindPoints'),'')
 assert.equal(await page.locator('#blindRows tr[data-evidence="reference"]').count(),example.reference)
 assert.equal(await page.locator('#blindRows tr[data-evidence="held_out"]').count(),example.outer)
 assert.match(await page.locator('#blindPentaProof').textContent(),/0 \/ 0 \/ 0 \/ 0/)
 const csv=await captureDownload(page,'#blindCsv',app)
 const [header,...spots]=csv.trim().split('\n').map(line=>line.split(','))
 const column=name=>header.indexOf(name)
 const outer=spots.filter(row=>row[column('evidence')]==='held_out')
 assert.equal(spots.length,example.reference+example.outer)
 assert.equal(new Set(outer.map(row=>row[column('domains')])).size,5)
 assert(outer.every(row=>row[column('spot_detector')]==='compact'&&row[column('rotated_controls')]==='0|0|0|0'))
 assert(spots.every(row=>row[column('marker_source')]==='automatic'&&
  Math.hypot(+row[column('center_x_px')]-example.center[0],+row[column('center_y_px')]-example.center[1])<.001))

 if(report){
  const columns=['source','sha256','algorithm','size','bar','status','detector','markers','supported','reference','outer','aperture','pairs','controls','center']
  const rows=matrix.map(row=>columns.map(name=>Array.isArray(row[name])?row[name].join('|'):row[name]).join(','))
  await fs.writeFile(path.join(report,'au-star-resolution.csv'),[columns.join(','),...rows].join('\n')+'\n')
  await fs.writeFile(path.join(report,'au-star-40px-spots.csv'),csv)
  await page.screenshot({path:path.join(report,'auto-star-faint-spots-40px.png'),fullPage:true})
 }
 return 'Au star 40–68 px: 174/174 combinations confirmed five domains without editing markers. Transpose passed; inner-only and rotated outer-ring controls rejected.'
}
