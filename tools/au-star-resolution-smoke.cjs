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
  minima:[41,43,43],continuous:[69,56,57],all:[44,69]},
 {file:'SAED-AuStar.png',size:73,radius:19.1,
  sha256:'16f4fdc6b0913e87fff734b9a3c63b1c773cb5a849359e78fa0771a4b2eb9129',
  minima:[73,63,69],continuous:[73,73,72],all:[73,73]}
]
const indexed=row=>row.status==='indexed'

module.exports=async function checkAuStarResolution(page,report,app,run){
 const matrix=[]
 let full
 for(const spec of sources){
  const bytes=await fs.readFile(path.join(__dirname,'..','atlas',spec.file))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),spec.sha256)
  const input={source:'data:image/png;base64,'+bytes.toString('base64'),nativeSize:spec.size,radius:spec.radius}
  if(!full)full=input
  const sizes=Array.from({length:spec.size-15},(_,index)=>index+16)
  const series=await page.evaluate(scan,{...input,algorithms,sizes})
  assert.equal(series.length,algorithms.length*sizes.length)
  for(const [index,algorithm] of algorithms.entries()){
   const rounds=series.filter(row=>row.algorithm===algorithm)
   assert.equal(rounds.find(indexed)?.size,spec.minima[index],spec.file+' '+algorithm+' first success')
   assert.equal(rounds.findLast(row=>!indexed(row)).size+1,spec.continuous[index],spec.file+' '+algorithm+' continuous success')
  }
  const common=sizes.filter(size=>series.filter(row=>row.size===size).every(indexed))
  assert.deepEqual([common[0],sizes.findLast(size=>!common.includes(size))+1],spec.all)
  assert(series.filter(indexed).every(row=>row.supported===5&&row.reference>=9&&row.outer>=7&&row.pairs>=2&&
   row.outer-Math.max(...row.controls)>=(row.aperture?4:3)))
  matrix.push(...series.map(row=>({source:spec.file,sha256:spec.sha256,...row})))
 }
 assert.equal(matrix.length,402)

 // Verify both sides of the boundary through the regular upload and calibration UI.
 const [below,above,beyond]=await page.evaluate(scan,{...full,algorithms:['area'],sizes:[40,41,42],exportPng:true})
 assert.deepEqual([below.status,above.status,beyond.status],['unresolved','indexed','unresolved'])
 assert.deepEqual([above.reference,above.outer,above.aperture,above.pairs,above.controls],[9,7,0,2,[0,0,0,0]])
 const g111=10*Math.sqrt(3)/4.078
 for(const row of [below,beyond,above]){
  const buffer=Buffer.from(row.png,'base64'),name='Au-star-area-'+row.size+'px.png'
  await run({name,mimeType:'image/png',buffer},name,g111,row.bar,row.status,'#blindPentaWeak')
  assert.equal(await page.locator('#blindCsv').isDisabled(),!indexed(row))
  if(report)await fs.writeFile(path.join(report,name),buffer)
 }
 assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
 assert.equal(await page.locator('#blindRows tr[data-evidence="reference"]').count(),9)
 assert.equal(await page.locator('#blindRows tr[data-evidence="held_out"]').count(),7)
 assert.match(await page.locator('#blindPentaProof').textContent(),/0 \/ 0 \/ 0 \/ 0/)
 const csv=await captureDownload(page,'#blindCsv',app)
 const [header,...spots]=csv.trim().split('\n').map(line=>line.split(','))
 const column=name=>header.indexOf(name)
 const outer=spots.filter(row=>row[column('evidence')]==='held_out')
 assert.equal(spots.length,16)
 assert.equal(new Set(outer.map(row=>row[column('domains')])).size,5)
 assert(outer.every(row=>row[column('spot_detector')]==='peak'&&row[column('rotated_controls')]==='0|0|0|0'))
 assert(spots.every(row=>row[column('marker_source')]==='automatic'&&
  Math.hypot(+row[column('center_x_px')]-above.center[0],+row[column('center_y_px')]-above.center[1])<.001))

 if(report){
  const columns=['source','sha256','algorithm','size','bar','status','supported','reference','outer','aperture','pairs','controls','center']
  const rows=matrix.map(row=>columns.map(name=>Array.isArray(row[name])?row[name].join('|'):row[name]).join(','))
  await fs.writeFile(path.join(report,'au-star-resolution.csv'),[columns.join(','),...rows].join('\n')+'\n')
  await fs.writeFile(path.join(report,'au-star-41px-spots.csv'),csv)
  await page.screenshot({path:path.join(report,'auto-star-faint-spots-41px.png'),fullPage:true})
 }
 return 'Au star resolution sweep (402 cases): 41 px area minimum from 91 px (40 and 42 px unresolved), 44 px first common, 69–91 px continuous for all three filters; the 73 px input only passes all filters at its native size.'
}
