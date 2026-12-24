const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runPenta(page,report,app){
 await page.locator('#blindNav').click()
 const status=()=>page.locator('#blindStatus').getAttribute('data-state')
 async function run(file,name,value,pixels,expected,mode='#blindPenta'){
  await page.locator('#blindFile').setInputFiles(file)
  await page.waitForFunction(filename=>document.querySelector('#blindSource').textContent===filename,name)
  const markers=await page.inputValue('#blindPoints')
  await page.fill('#blindG',String(value))
  await page.fill('#blindPixels',String(pixels))
  await page.click('#blindCalibrate')
  await page.locator(mode).press('Enter')
  assert.equal(await status(),expected)
  assert.equal(await page.inputValue('#blindPoints'),markers)
 }
 const atlas=name=>path.join(__dirname,'..','atlas',name)
 await run(atlas('SAED-AuTwin.jpg'),'SAED-AuTwin.jpg',10,155.5,'unresolved')
 assert.equal(await page.locator('#blindCsv').isDisabled(),true)
 await run(atlas('SAED-AuStar.png'),'SAED-AuStar.png',5,19.5,'radial')
 assert.equal(await page.locator('#blindRows tr[data-penta-row]').count(),10)
 const g111=10*Math.sqrt(3)/4.078
 await run(atlas('SAED-AuStar.png'),'SAED-AuStar.png',g111,19.1,'unresolved','#blindPentaWeak')
 await run(atlas('SAED-AuStarFull.png'),'SAED-AuStarFull.png',g111,24,'indexed','#blindPentaWeak')
 assert.equal(await page.locator('#blindStatus').getAttribute('data-verification'),'held_out')
 assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
 assert.equal(await page.locator('#blindRows tr[data-evidence="reference"]').count(),10)
 const outer=page.locator('#blindRows tr[data-evidence="held_out"]')
 assert.equal(await outer.count(),7)
 assert.match(await page.locator('#blindPentaProof').textContent(),/0 \/ 0 \/ 0 \/ 0/)
 const star=await captureDownload(page,'#blindCsv',app)
 const [header,...spots]=star.trim().split('\n').map(line=>line.split(','))
 const col=name=>header.indexOf(name)
 assert.equal(spots.length,17)
 const examined=spots.filter(r=>r[col('evidence')]==='held_out')
 assert.equal(new Set(examined.map(r=>r[col('domains')])).size,5)
 assert(examined.every(r=>+r[col('contrast_snr')]>=3&&r[col('rotated_controls')]==='0|0|0|0'))
 assert(spots.every(r=>r[col('marker_source')]==='automatic'&&Math.hypot(+r[col('center_x_px')]-46,+r[col('center_y_px')]-45)<1))
 await page.locator('#blindStar').press('Enter')
 await page.waitForFunction(()=>document.querySelector('#blindSource').textContent==='Zhang et al. · Fig. 1e'&&
  document.querySelector('#blindStatus').dataset.verification==='held_out')
 assert.equal(await outer.count(),7)
 if(report)await page.screenshot({path:path.join(report,'auto-star-faint-spots.png'),fullPage:true})
 const proof=['Single Au twin rejected by the five-domain model.',
  'Reduced Au star inset: 10 radial spots, unable to confirm with faint spots.',
  'Published Au star from PDF: 10 inner reference spots plus 7 held-out faint spots across 5/5 domains; all 4 angular controls zero; no edited coordinates.']
 if(process.env.STUDIO_DECA_PAGE){
  const pdfPage=(await fs.readFile(process.env.STUDIO_DECA_PAGE)).toString('base64')
  const crop=await page.evaluate(async data=>{
   const image=new Image()
   image.src='data:image/png;base64,'+data
   await image.decode()
   if(image.width!==1488||image.height!==1985)throw new Error('Render page 3 at 180 dpi')
   const c=document.createElement('canvas')
   c.width=300;c.height=301
   c.getContext('2d').drawImage(image,424,800,300,301,0,0,300,301)
   return c.toDataURL('image/png').split(',')[1]
  },pdfPage)
  await run({name:'Au-decahedron.png',mimeType:'image/png',buffer:Buffer.from(crop,'base64')},
   'Au-decahedron.png',5,74,'indexed')
  assert.match(await page.locator('#blindPentaInfo').textContent(),/5\/5/)
  const detected=await page.locator('#blindRows tr[data-penta-row]').count()
  const shared=await page.locator('#blindRows tr[data-shared="true"]').count()
  assert(detected>=17&&shared>=7)
  const csv=await captureDownload(page,'#blindCsv',app)
  const rows=csv.trim().split('\n').slice(1).map(row=>row.split(','))
  assert.equal(rows.length,detected)
  assert(rows.every(row=>row[0]==='indexed'&&row.at(-1)==='automatic'))
  assert.equal(new Set(rows.map(row=>row.slice(2,4).join(','))).size,detected)
  assert(rows.every(row=>Math.hypot(Number(row[8])-159.6,Number(row[9])-145.5)<2))
  await page.uncheck('#blindBackground')
  if(report)await page.screenshot({path:path.join(report,'auto-decahedron-markers.png'),fullPage:true})
  proof.push('Published Au decahedron: 5/5 sectors; '+detected+' unique spots including '+shared+' shared; no edited coordinates.')
 }
 if(report)await fs.appendFile(path.join(report,'result.txt'),proof.join('\n')+'\n')
 console.log(proof.join(' '))
}
