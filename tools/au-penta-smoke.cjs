const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runPenta(page,report,app){
 await page.locator('#blindNav').click()
 const status=()=>page.locator('#blindStatus').getAttribute('data-state')
 async function run(file,name,value,pixels,expected){
  await page.locator('#blindFile').setInputFiles(file)
  await page.waitForFunction(filename=>document.querySelector('#blindSource').textContent===filename,name)
  const markers=await page.inputValue('#blindPoints')
  await page.fill('#blindG',String(value))
  await page.fill('#blindPixels',String(pixels))
  await page.click('#blindCalibrate')
  await page.locator('#blindPenta').press('Enter')
  assert.equal(await status(),expected)
  assert.equal(await page.inputValue('#blindPoints'),markers)
 }
 const atlas=name=>path.join(__dirname,'..','atlas',name)
 await run(atlas('SAED-AuTwin.jpg'),'SAED-AuTwin.jpg',10,155.5,'unresolved')
 assert.equal(await page.locator('#blindCsv').isDisabled(),true)
 await run(atlas('SAED-AuStar.png'),'SAED-AuStar.png',5,19.5,'radial')
 assert.equal(await page.locator('#blindRows tr[data-penta-row]').count(),10)
 const proof=['Single Au twin rejected by the five-domain model.','Star-shaped Au: 10 radial spots in 5 directions; independent directions unresolved.']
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
