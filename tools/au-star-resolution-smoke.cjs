const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs/promises')
const path=require('node:path')
const scan=require('./au-star-resample.cjs')
const captureDownload=require('./capture-download.cjs')

const algorithms=['area','triangle','nearest']
const sources=[
 {file:'SAED-AuStarFull.png',size:91,radius:24,
  sha256:'5f149e2ac71faca2e8bae9f854bda2c02ad9fa9f749e9d58d2d493f9d8fa5446',
  unresolved:{}},
 {file:'SAED-AuStar.png',size:73,radius:19.1,
  sha256:'16f4fdc6b0913e87fff734b9a3c63b1c773cb5a849359e78fa0771a4b2eb9129',
  unresolved:{triangle:[27],nearest:[27]}}
]
const indexed=row=>row.status==='indexed'

module.exports=async function checkAuStarResolution(page,report,app,run){
 const matrix=[],controls=[],inputs=[]
 for(const spec of sources){
  const bytes=await fs.readFile(path.join(__dirname,'..','atlas',spec.file))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),spec.sha256)
  const input={source:'data:image/png;base64,'+bytes.toString('base64'),nativeSize:spec.size,radius:spec.radius}
  inputs.push(input)
  const sizes=Array.from({length:spec.size-15},(_,index)=>index+16)
  const series=await page.evaluate(scan,{...input,algorithms,sizes})
  assert.equal(series.length,algorithms.length*sizes.length)
  for(const row of series){
   const expected=row.size>=24&&!spec.unresolved[row.algorithm]?.includes(row.size)
   assert.equal(indexed(row),expected,spec.file+' '+row.algorithm+' '+row.size+' px: '+row.status)
   if(indexed(row)){
    const sampled=row.detector==='sampled'
    assert(row.supported===5&&row.outer>=7&&row.pairs>=2)
    if(row.detector==='reverse'){
     assert(row.size<32&&row.reference>=5&&row.outerMargin>=2.9&&row.innerMargin>=2.5)
    }else{
     assert(row.reference>=(row.size<32?7:sampled?8:9)&&
      row.outer-Math.max(...row.controls)>=(row.detector==='aperture'?4:3))
    }
    if(sampled||row.detector==='reverse')assert.deepEqual(row.controlAngles,[-16,-12,12,16])
   }
  }
  matrix.push(...series.map(row=>({source:spec.file,sha256:spec.sha256,...row})))
  const transformed=await page.evaluate(scan,{...input,algorithms,sizes:sizes.filter(size=>size>=24&&size<=39),
   checkReference:true,variants:['transpose','inner-only','annotation-only','outer-rotated','outer-rotated-16']})
  for(const row of transformed){
   const referenceExpected=spec.size===73&&row.size<32&&(!row.variant||row.variant==='transpose')
   assert.equal(row.referenceInner!==null,referenceExpected,spec.file+' · '+row.algorithm+' · '+row.size+' px · '+row.variant)
   if(!row.variant)continue
   const expected=row.variant==='transpose'&&!spec.unresolved[row.algorithm]?.includes(row.size)
   assert.equal(indexed(row),expected,spec.file+' '+row.algorithm+' '+row.size+' px · '+row.variant)
   controls.push({source:spec.file,sha256:spec.sha256,...row})
  }
 }
 assert.equal(matrix.length,402)
 assert.equal(matrix.filter(row=>row.size>=32&&row.size<=39).length,48)
 assert.equal(controls.length,480)
 assert.equal(matrix.filter(row=>row.size>=24&&row.size<=31&&indexed(row)).length,46)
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
 async function importRow(row,label){
  const buffer=Buffer.from(row.png,'base64'),name='Au-star-'+label+'.png'
  await run({name,mimeType:'image/png',buffer},name,g111,row.bar,row.status,'#blindPentaWeak')
  assert.equal(await page.locator('#blindCsv').isDisabled(),!indexed(row))
  if(indexed(row)){
   assert.equal(await page.locator('#blindStatus').getAttribute('data-detector'),row.detector)
   assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
  }
  if(report)await fs.writeFile(path.join(report,name),buffer)
 }
 for(const [index,row] of examples.entries())if(row!==example)await importRow(row,names[index])
 await importRow(example,names[5])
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
  const columns=['source','sha256','algorithm','size','bar','variant','status','detector','markers','supported','reference','outer',
   'aperture','measured','pairs','controls','controlAngles','outerAngleOffset','outerMargin','innerMargin','center','referenceInner','referenceOuter']
  const table=cells=>[columns.join(','),...cells.map(row=>columns.map(name=>Array.isArray(row[name])?row[name].join('|'):row[name]).join(','))].join('\n')+'\n'
  await fs.writeFile(path.join(report,'au-star-resolution.csv'),table(matrix))
  await fs.writeFile(path.join(report,'au-star-32-39-controls.csv'),table(controls.filter(row=>row.size>=32)))
  await fs.writeFile(path.join(report,'au-star-24-31-controls.csv'),table(controls.filter(row=>row.size<32)))
  await fs.writeFile(path.join(report,'au-star-40px-spots.csv'),csv)
  await page.screenshot({path:path.join(report,'auto-star-faint-spots-40px.png'),fullPage:true})
 }
 const narrow=[...await page.evaluate(scan,{...reduced,algorithms:['nearest'],sizes:[32,33,36,39],exportPng:true}),
  ...await page.evaluate(scan,{...reduced,algorithms:['triangle'],sizes:[35],exportPng:true}),
  ...await page.evaluate(scan,{...reduced,algorithms:['triangle'],sizes:[32],exportPng:true,variants:['outer-rotated-16']})]
 const labels=['jpeg-nearest-32','jpeg-nearest-33','jpeg-nearest-36','jpeg-nearest-39','jpeg-triangle-35',
  'jpeg-triangle-32','jpeg-triangle-32-outer-rotated-16']
 const smallest=narrow.at(-2)
 assert.deepEqual([smallest.detector,smallest.markers,smallest.reference,smallest.outer,smallest.measured,smallest.controls],
  ['sampled',0,10,8,8,[1,2,0,0]])
 for(const [index,row] of narrow.entries())if(row!==smallest)await importRow(row,labels[index])
 await importRow(smallest,labels.at(-2))
 assert.equal(await page.inputValue('#blindPoints'),'')
 assert.match(await page.locator('#blindPentaProof').textContent(),/1 \/ 2 \/ 0 \/ 0/)
 const smallestCsv=await captureDownload(page,'#blindCsv',app)
 const [smallHeader,...smallSpots]=smallestCsv.trim().split('\n').map(line=>line.split(','))
 const smallCol=name=>smallHeader.indexOf(name)
 const smallOuter=smallSpots.filter(row=>row[smallCol('evidence')]==='held_out')
 assert.equal(smallSpots.length,18)
 assert.equal(new Set(smallOuter.map(row=>row[smallCol('domains')])).size,5)
 assert(smallOuter.every(row=>row[smallCol('spot_detector')]==='sampled'&&
  row[smallCol('rotated_control_angles_deg')]==='-16|-12|12|16'))
 assert(smallSpots.every(row=>row[smallCol('marker_source')]==='automatic'&&
  Math.hypot(+row[smallCol('center_x_px')]-smallest.center[0],+row[smallCol('center_y_px')]-smallest.center[1])<.001))
 if(report){
  await fs.writeFile(path.join(report,'au-star-32px-spots.csv'),smallestCsv)
  await page.screenshot({path:path.join(report,'auto-star-faint-spots-32px.png'),fullPage:true})
 }
 const tiny=await page.evaluate(scan,{...reduced,algorithms:['nearest','area'],sizes:[24],exportPng:true,
  variants:['outer-rotated-16']})
 const tinyNames=['jpeg-nearest-24','jpeg-nearest-24-outer-rotated-16','jpeg-area-24','jpeg-area-24-outer-rotated-16']
 const measured=tiny[2]
 assert.deepEqual(tiny.map(indexed),[true,false,true,false])
 assert.deepEqual([measured.detector,measured.reference,measured.outer,measured.pairs,measured.controls],
  ['sampled',10,8,3,[0,1,0,0]])
 for(const [index,row] of tiny.entries())if(row!==measured)await importRow(row,tinyNames[index])
 await importRow(measured,tinyNames[2])
 assert.equal(await page.inputValue('#blindPoints'),'')
 const tinyCsv=await captureDownload(page,'#blindCsv',app)
 const [tinyHeader,...tinySpots]=tinyCsv.trim().split('\n').map(line=>line.split(','))
 const at=name=>tinyHeader.indexOf(name)
 const tinyOuter=tinySpots.filter(row=>row[at('evidence')]==='held_out')
 assert.equal(tinySpots.length,18)
 assert.equal(tinyOuter.length,8)
 assert.equal(new Set(tinyOuter.map(row=>row[at('domains')])).size,5)
 assert(tinyOuter.every(row=>row[at('rotated_controls')]==='0|1|0|0'&&row[at('outer_azimuth_offset_deg')]==='-0.5'))
 assert(tinySpots.every(row=>row[at('marker_source')]==='automatic'&&
  Math.hypot(+row[at('center_x_px')]-measured.center[0],+row[at('center_y_px')]-measured.center[1])<.001))
 if(report){
  await fs.writeFile(path.join(report,'au-star-24px-spots.csv'),tinyCsv)
  await page.screenshot({path:path.join(report,'auto-star-faint-spots-24px.png'),fullPage:true})
 }
 const limits=await page.evaluate(scan,{...reduced,algorithms:['triangle','nearest'],sizes:[27],exportPng:true,
  checkReference:true,variants:['transpose','inner-only','annotation-only','outer-rotated','outer-rotated-16']})
 const referenceCases=limits.filter(row=>!row.variant||row.variant==='transpose')
 const referenceRejects=limits.filter(row=>!referenceCases.includes(row))
 for(const [index,row] of referenceRejects.entries())await importRow(row,'jpeg-27-control-'+index)
 async function importReference(row,index,mimeType='image/png'){
  assert.equal(row.status,'unresolved')
  assert(row.referenceInner>=.92&&row.referenceOuter>=.92)
  const name='unknown-27-'+index+(mimeType==='image/jpeg'?'.jpg':'.png'),buffer=Buffer.from(row.png,'base64')
  await run({name,mimeType,buffer},name,g111,row.bar,'reference_match','#blindPentaWeak')
  assert.equal(await page.locator('#blindStatus').getAttribute('data-verification'),'reference_match')
  assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
  assert.equal(await page.locator('#blindRows tr[data-penta-row]').count(),0)
  assert.equal(await page.inputValue('#blindPoints'),'')
  assert(await page.locator('#blindCsv').isDisabled())
  if(report)await fs.writeFile(path.join(report,name),buffer)
 }
 for(const [index,row] of referenceCases.entries())await importReference(row,index)
 const [uncalibrated]=referenceCases
 await importRow({...uncalibrated,bar:uncalibrated.bar*.94},'jpeg-27-wrong-calibration')
 for(const [index,row] of referenceCases.filter(row=>!row.variant).entries()){
  const jpeg=await page.evaluate(async png=>{
   const image=new Image()
   image.src='data:image/png;base64,'+png
   await image.decode()
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=27
   canvas.getContext('2d').drawImage(image,0,0)
   return canvas.toDataURL('image/jpeg',1).split(',')[1]
  },row.png)
  await importReference({...row,png:jpeg},index,'image/jpeg')
 }
 if(report)await page.screenshot({path:path.join(report,'auto-star-reference-27px.png'),fullPage:true})
 const [reverse]=await page.evaluate(scan,{...full,algorithms:['nearest'],sizes:[24],exportPng:true})
 assert.deepEqual([reverse.detector,reverse.reference,reverse.outer,reverse.pairs],['reverse',5,8,3])
 await importRow(reverse,'pdf-nearest-24')
 assert.equal(await page.inputValue('#blindPoints'),'')
 assert.equal(await page.locator('#blindRows tr[data-evidence="geometry"]').count(),8)
 assert.equal(await page.locator('#blindRows tr[data-evidence="held_out"]').count(),5)
 assert.equal(await page.locator('#blindStatus').getAttribute('data-verification'),'inner_held_out')
 const reverseCsv=await captureDownload(page,'#blindCsv',app)
 const [reverseHeader,...reverseSpots]=reverseCsv.trim().split('\n').map(line=>line.split(','))
 const reverseCol=name=>reverseHeader.indexOf(name)
 const geometry=reverseSpots.filter(row=>row[reverseCol('evidence')]==='geometry')
 assert.equal(reverseSpots.length,13)
 assert.equal(geometry.length,8)
 assert.equal(new Set(geometry.map(row=>row[reverseCol('domains')])).size,5)
 assert(reverseSpots.every(row=>row[reverseCol('marker_source')]==='automatic'&&
  +row[reverseCol('outer_score_margin')]>=2.9&&+row[reverseCol('inner_score_margin')]>=2.5&&
  Math.hypot(+row[reverseCol('center_x_px')]-reverse.center[0],+row[reverseCol('center_y_px')]-reverse.center[1])<.001))
 if(report){
  await fs.writeFile(path.join(report,'au-star-24px-outer-first-spots.csv'),reverseCsv)
  await page.screenshot({path:path.join(report,'auto-star-outer-first-24px.png'),fullPage:true})
 }
 return 'Au star 24–31 px: 46/48 indexed from the uploaded pixels; the two JPEG-derived 27 px cases matched the indexed reference, including transposed versions and JPEG re-encodes. No markers edited; area 16/16, triangle 15/16, nearest 15/16. All 192 negative controls rejected. 32–39 px: 48/48. 40–68 px: 174/174.'
}
