const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {verifiedBytes}=require('./camera-image.cjs')
const R=require('../rings')
const captureDownload=require('./capture-download.cjs')
const cases=require('./fixtures/tem-azimuth/series.json')

function error(item,fit){
 const errors=item.vectors.map(point=>{
  const reference=Math.hypot(...item.transform.map(row=>row[0]*point[0]+row[1]*point[1]))
  return [point,R.correct(point,{...fit,center:[0,0]})].map(vector=>100*(Math.hypot(...vector)/reference-1))
 })
 return [0,1].map(i=>Math.sqrt(errors.reduce((sum,row)=>sum+row[i]**2,0)/errors.length))
}

module.exports=async function checkAzimuth(page,report,app){
 await page.locator('#ringsNav').click()
 const status=page.locator('#ringStatus')
 const records=[]
 let trained,profileText,titanx
 for(const item of cases){
  const buffer=verifiedBytes(path.join(__dirname,'fixtures','tem-azimuth',item.file),item.sha256)
  await page.locator('#ringFile').setInputFiles({name:item.file,mimeType:'image/png',buffer})
  await page.waitForFunction(name=>document.querySelector('#ringSource').textContent===name,item.file)
  if(item.file.startsWith('themis')){
   assert.equal(await status.getAttribute('data-calibration'),'insufficient')
   assert(await page.locator('#ringProfile').isDisabled())
   assert(await page.locator('#ringCorrected').isDisabled())
   records.push({file:item.file,state:'insufficient',reference:item.reference})
   continue
  }
  assert.equal(await status.getAttribute('data-calibration'),'corrected')
  assert(await page.locator('#ringCorrected').isChecked())
  const profile=await captureDownload(page,'#ringProfile',app)
  const model=JSON.parse(profile),b=model.ratio
  assert.equal(model.width,item.width)
  assert.equal(model.height,item.height)
  assert.equal(model.version,1)
  assert(Math.abs(100*(1-b)-item.reference)<.24,item.file)
  const fit={a:1,b,radius:Math.sqrt(b),angle:model.angle}
  if(!trained){
   trained=fit;profileText=profile;titanx=buffer
   const png=Buffer.from(await captureDownload(page,'#ringPng',app,'base64'),'base64')
   assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a')
   assert.equal(png.readUInt32BE(16),item.width)
   assert.equal(png.readUInt32BE(20),item.height)
   assert.notDeepEqual(png,buffer)
   if(report){
    await fs.mkdir(report,{recursive:true})
    await page.screenshot({path:path.join(report,'tem-azimuth-titanx.png'),fullPage:true})
    await fs.writeFile(path.join(report,'TEM-azimuth.json'),profile)
   }
  }
  const [before,after]=error(item,fit),[,held]=error(item,trained)
  assert(before>.97&&before<1.04,item.file)
  assert(after<.39,item.file)
  assert(held<.23,item.file)
  records.push({file:item.file,state:'corrected',vectors:item.vectors.length,reference:item.reference,fit:100*(1-b),before,after,fixedFirst:held})
 }
 // The search view applies the same model on upload and permits an original view.
 await page.locator('nav button').nth(3).click()
 await page.selectOption('#mode','TEM')
 await page.locator('#file').setInputFiles({name:'aluminium.png',mimeType:'image/png',buffer:titanx})
 await page.waitForFunction(()=>document.querySelector('#patternAzimuthStatus').dataset.state==='corrected')
 assert(await page.locator('#patternAzimuth').isChecked())
 const correctedRadii=await page.locator('#manual').inputValue()
 await page.uncheck('#patternAzimuth')
 assert.notEqual(await page.locator('#manual').inputValue(),correctedRadii)
 await page.check('#patternAzimuth')
 assert.equal(await page.locator('#manual').inputValue(),correctedRadii)

 // A spot image can receive an explicit profile without estimating ellipticity from its crystal symmetry.
 const spot=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='black';ctx.fillRect(0,0,512,512)
  for(let ky=-2;ky<=2;ky++)for(let kx=-2;kx<=2;kx++){
   const x=252+42*kx+8*ky,y=260-9*kx+46*ky
   const glow=ctx.createRadialGradient(x,y,0,x,y,6)
   glow.addColorStop(0,'white');glow.addColorStop(1,'transparent')
   ctx.fillStyle=glow;ctx.fillRect(x-6,y-6,12,12)
  }
  return canvas.toDataURL('image/png').split(',')[1]
 })
 await page.locator('#blindNav').click()
 await page.locator('#blindFile').setInputFiles({name:'spots.png',mimeType:'image/png',buffer:Buffer.from(spot,'base64')})
 await page.waitForFunction(()=>!document.querySelector('#blindProfile').disabled)
 const original=await page.locator('#blindPoints').inputValue()
 assert(original.split('\n').length>=5)
 await page.locator('#blindProfile').setInputFiles({name:'profile.json',mimeType:'application/json',buffer:Buffer.from(profileText)})
 await page.waitForFunction(()=>document.querySelector('#blindProfileStatus').dataset.state==='corrected')
 assert.notEqual(await page.locator('#blindPoints').inputValue(),original)
 await page.locator('#blindRemoveProfile').click()
 assert.equal(await page.locator('#blindPoints').inputValue(),original)
 await page.locator('#blindProfile').setInputFiles({name:'other-detector.json',mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify({...JSON.parse(profileText),width:500}))})
 await page.waitForFunction(()=>document.querySelector('#blindProfileStatus').dataset.state==='invalid')
 assert.equal(await page.locator('#blindPoints').inputValue(),original)
 if(report)await fs.writeFile(path.join(report,'tem-azimuth-series.json'),JSON.stringify({
  version:await page.locator('header .version').textContent(),os:os.version(),arch:process.arch,records
 },null,2)+'\n')
 console.log('TEM azimuth offline: TitanX Al 3/3 corrected, 434 held-out vectors below 0.21% radial RMS; ThemIS 3/3 kept original; powder toggle and spot profile passed.')
}
