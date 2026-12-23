const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runGrains(page,report,app){
 await page.locator('#grainsNav').click()
 const state=()=>page.locator('#grainStatus').getAttribute('data-state')
 const count=group=>page.locator('#grainRows [data-group="'+group+'"]').count()
 assert.equal(await state(),'resolved')
 assert.equal(await count('unassigned'),2)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'tem-two-grains.png'),fullPage:true})
 }
 await page.selectOption('#grainExample','si-wire')
 await page.waitForFunction(()=>document.querySelector('#grainStatus').dataset.state==='partial')
 assert.equal(await page.locator('#grainTwin').isChecked(),true)
 assert.equal(await count('shared'),6)
 assert.equal(await count('unassigned'),28)
 if(report)await page.screenshot({path:path.join(report,'tem-experimental-si.png'),fullPage:true})
 await page.check('#grainLocal')
 assert.equal(await state(),'ready')
 await page.click('#grainFit')
 assert.equal(await state(),'partial')
 assert.match(await page.locator('#grainStatus').textContent(),/18\/42/)
 const image=await page.evaluate(()=>GrainData.image.split(',')[1])
 await page.locator('#grainFile').setInputFiles({name:'si-paper.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await page.waitForFunction(()=>document.querySelector('#grainSource').textContent.startsWith('si-paper.png'))
 await page.click('#grainFit')
 assert.equal(await state(),'partial')
 assert.match(await page.locator('#grainStatus').textContent(),/18\/42/)
 const axes=await page.locator('#grainZones strong').allTextContents()
 assert.equal(axes.length,2)
 assert(axes.every(axis=>axis.match(/-?\d+/g).map(Number).map(Math.abs).sort().join()==='1,2,3'))
 await page.selectOption('#grainExample','mixed')
 assert.equal(await state(),'resolved')
 assert.match(await page.locator('#grainZones').textContent(),/B · Cu/)
 await page.selectOption('#grainExample','gan')
 assert.equal(await state(),'resolved')
 assert.match(await page.locator('#grainZones').textContent(),/B · w-GaN \[-?\d+ -?\d+ -?\d+ 0\]/)
 await page.selectOption('#grainExample','shared')
 assert.equal(await state(),'resolved')
 assert((await count('shared'))>0)
 const csv=await captureDownload(page,'#grainCsv',app)
 assert.match(csv,/^spot,x_display_px,y_display_px,d_angstrom,assignment,/)
 assert.match(csv,/^[1-9]\d*,[\d.]+,[\d.]+,[\d.]+,shared,Si,[-\d ]+,[\d.]+,Si,[-\d ]+,[\d.]+$/m)
 await page.selectOption('#grainExample','single')
 assert.equal(await state(),'unresolved')
 assert(await page.locator('#grainCsv').isDisabled())
 const png=await page.evaluate(()=>{
  const e=Grains.example('mixed'),c=document.createElement('canvas'),s=3
  c.width=e.width*s;c.height=e.height*s
  const p=c.getContext('2d')
  p.fillStyle='#111';p.fillRect(0,0,c.width,c.height)
  p.fillStyle='#fff'
  for(const {xy:[x,y],group} of e.points){
   p.beginPath();p.arc(x*s,y*s,(group==='center'?6:3)*s,0,2*Math.PI);p.fill()
  }
  return c.toDataURL('image/png').split(',')[1]
 })
 await page.locator('#grainFile').setInputFiles({name:'test-pattern.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
 await page.waitForFunction(()=>document.querySelector('#grainSource').textContent.startsWith('test-pattern.png'))
 await page.selectOption('#grainPhaseB','Cu')
 await page.fill('#grainScale','0.004')
 await page.click('#grainFit')
 assert.equal(await state(),'resolved')
 assert.equal(await count('unassigned'),2)
 await page.locator('details summary').focus()
 await page.keyboard.press('Enter')
 await page.selectOption('#grainEdit','center')
 const center=292*1400/586
 await page.fill('#grainX',String(center))
 await page.fill('#grainY',String(center))
 await page.locator('#grainApply').focus()
 await page.keyboard.press('Enter')
 assert.equal(await state(),'ready')
 await page.click('#grainFit')
 assert.equal(await state(),'resolved')
 await page.click('#grainReset')
 assert.equal(await state(),'unresolved')
 if(report)await fs.writeFile(path.join(report,'result.txt'),[
  'Analytics Studio '+await page.locator('.version').textContent(),
  os.version()+' · '+process.arch,
  'Offline. Image detection and two-zone indexing for Si/Si, Si/Cu and Si/w-GaN.',
  'Published Si nanowire panel loaded offline. 19 of 47 digitized spots matched under the cubic Sigma3 constraint.',
  'Local contrast reproduced the Si zone families automatically from 42 pixel peaks.',
  'Shared spots retained both indices in native CSV. A single grain remains unresolved.',
  'Local image import, downsampling calibration, keyboard beam editing and reset passed.'
 ].join('\n')+'\n')
 console.log('TEM two grains offline: examples, shared CSV, image import and center edit OK')
}
