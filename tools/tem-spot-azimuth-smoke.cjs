const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {check,raster,data,scale}=require('./tem-spot-azimuth-test.cjs')

module.exports=async function checkSpotAzimuth(page,report){
 const metrics=check(),example=data.series[0],image=raster(example)
 await page.locator('#blindNav').click()
 const sample=await page.evaluate(async({bytes,width,height})=>{
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const pixels=Uint8ClampedArray.from(atob(bytes),c=>c.charCodeAt(0))
  canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0)
  return canvas.toDataURL('image/png').split(',')[1]
 },{bytes:Buffer.from(image.data).toString('base64'),width:image.width,height:image.height})
 await page.selectOption('#blindShape','disk')
 await page.locator('#blindFile').setInputFiles({name:example.file+'.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')})
 await page.waitForFunction(()=>!document.querySelector('#blindProfile').disabled)
 await page.locator('#blindDiskRadius').fill(String(data.diskRadius))
 await page.locator('#blindDiskRadius').press('Tab')
 await page.selectOption('#blindPhase','Al')
 await page.locator('#blindU').fill(String(data.kv))
 await page.locator('#blindL').fill(String(data.L))
 await page.locator('#blindScale').fill(String(scale))
 await page.locator('#blindUnc').fill('0')
 const points=page.locator('#blindPoints')
 const before=await points.inputValue()
 assert.equal(before.trim().split('\n').length,metrics.records[0].marked+1)
 await page.locator('#blindRun').press('Enter')
 assert.match(await page.locator('#blindCandidates button[data-phase=Al]').textContent(),/16\/21/)
 await page.locator('#blindProfile').setInputFiles({name:'titanx.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data.profile))})
 await page.waitForFunction(()=>document.querySelector('#blindProfileStatus').dataset.state==='corrected')
 const after=await points.inputValue()
 assert.equal(after.trim().split('\n').length,before.trim().split('\n').length)
 assert.notEqual(after,before)
 await page.locator('#blindRun').press('Enter')
 assert.match(await page.locator('#blindCandidates button[data-phase=Al]').textContent(),/20\/21/)
 if(report){
  await fs.mkdir(report,{recursive:true})
  const status=await page.locator('header .version').textContent()
  await fs.writeFile(path.join(report,'tem-spot-azimuth.json'),JSON.stringify({
   version:status,arch:process.arch,os:os.version(),...metrics
  },null,2)+'\n')
  await page.screenshot({path:path.join(report,'tem-spot-cbed-al.png'),fullPage:true})
 }
 await page.locator('#blindRemoveProfile').press('Enter')
 assert.equal(await points.inputValue(),before)
 console.log('TEM spot azimuth offline: 16 original TitanX CBED frames; 80/94 to 90/94 at 3%; paired RMS 1.868% to 1.549%; native CBED profile and undo passed.')
}
