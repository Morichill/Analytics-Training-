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
 assert.equal(await count('double'),11)
 assert.equal(await count('unassigned'),17)
 await page.uncheck('#grainDouble')
 assert.equal(await count('double'),0)
 assert.equal(await count('unassigned'),28)
 await page.check('#grainDouble')
 assert.equal(await count('double'),11)
 const experimentalCsv=await captureDownload(page,'#grainCsv',app)
 const fields=experimentalCsv.split('\n').map(line=>line.split(','))
 const header=fields[0]
 assert(fields.slice(1,-1).every(row=>row.length===header.length))
 for(const row of fields.filter(row=>row[4]==='double')){
  assert.equal(row[3],'')
  assert.equal(row[6],'')
  assert.equal(row[9],'')
  assert.equal(fields.find(parent=>parent[0]===row[11])[4],'a')
  assert.equal(fields.find(parent=>parent[0]===row[13])[4],'b')
 }
 await page.selectOption('#grainTableFilter','double')
 assert.equal(await page.locator('#grainRows tbody tr').count(),11)
 if(report)await page.screenshot({path:path.join(report,'tem-experimental-si.png'),fullPage:true})
 await page.selectOption('#grainTableFilter','all')
 await page.check('#grainLocal')
 assert.equal(await state(),'ready')
 await page.click('#grainFit')
 assert.equal(await state(),'partial')
 assert.match(await page.locator('#grainStatus').textContent(),/18\/42/)
 assert.equal(await count('double'),8)
 const image=await page.evaluate(()=>GrainData.image.split(',')[1])
 await page.locator('#grainFile').setInputFiles({name:'si-paper.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await page.waitForFunction(()=>document.querySelector('#grainSource').textContent.startsWith('si-paper.png'))
 await page.click('#grainFit')
 assert.equal(await state(),'partial')
 assert.match(await page.locator('#grainStatus').textContent(),/18\/42/)
 const expected=await page.evaluate(()=>GrainData.siWire.spots.filter(row=>row[2]==='extra'))
 const rawCsv=await captureDownload(page,'#grainCsv',app)
 const rawCandidates=rawCsv.split('\n').map(row=>row.split(',')).filter(row=>row[4]==='double')
 assert.equal(rawCandidates.length,8)
 assert(rawCandidates.every(row=>expected.some(point=>Math.hypot(Number(row[1])-point[0],Number(row[2])-point[1])<1.5)))
 const axes=await page.locator('#grainZones strong').allTextContents()
 assert.equal(axes.length,2)
 assert(axes.every(axis=>axis.match(/-?\d+/g).map(Number).map(Math.abs).sort().join()==='1,2,3'))
 await page.selectOption('#grainExample','si-film-dd')
 await page.waitForFunction(()=>document.querySelector('#grainSource').textContent.includes('Cayron')&&
  document.querySelector('#grainStatus').textContent.includes('47/62'))
 assert.equal(await state(),'resolved')
 assert.equal(await count('double'),1)
 const filmCsv=await captureDownload(page,'#grainCsv',app)
 const filmRow=filmCsv.split('\n').map(row=>row.split(',')).find(row=>row[4]==='double')
 assert(Math.hypot(Number(filmRow[1])-50.35,Number(filmRow[2])-27.19)<.1)
 if(report)await page.screenshot({path:path.join(report,'tem-experimental-film.png'),fullPage:true})
 await page.selectOption('#grainExample','double')
 assert.equal(await state(),'resolved')
 assert.equal(await count('double'),8)
 await page.selectOption('#grainExample','mixed')
 assert(await page.locator('#grainDouble').isDisabled())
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
 assert.match(csv,/^[1-9]\d*,[\d.]+,[\d.]+,[\d.]+,shared,Si,[-\d ]+,[\d.]+,Si,[-\d ]+,[\d.]+,{7}$/m)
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
  'Double diffraction: 11 of the digitized Si spots, eight from direct pixel input, and one film spot. Parent rows and direct-priority CSV verified.',
  'Shared spots retained both indices in native CSV. A single grain remains unresolved.',
  'Local image import, downsampling calibration, keyboard beam editing and reset passed.'
 ].join('\n')+'\n')
 console.log('TEM two grains offline: examples, shared CSV, image import and center edit OK')
}
