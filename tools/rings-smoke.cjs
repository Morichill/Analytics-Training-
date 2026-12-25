const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runRings(page,report,app){
 await page.locator('#ringsNav').click()
 const status=()=>page.locator('#ringStatus').getAttribute('data-state')
 const values=()=>page.locator('#ringStats').textContent()
 await page.waitForFunction(()=>document.querySelector('#ringStatus').dataset.state==='fit')
 assert.match(await values(),/1\.29 %/)
 assert.match(await values(),/0\.376 → 0\.202/)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'ring-oxide.png'),fullPage:true})
 }
 await page.check('#ringCorrected')
 const csv=await captureDownload(page,'#ringCsv',app)
 assert.match(csv,/^ring,x_px,y_px,corrected_x_px,corrected_y_px,/)
 assert.match(csv,/^check,/m)
 assert(csv.split('\n').filter(row=>row.startsWith('fit,')).length>120)
 if(report)await page.screenshot({path:path.join(report,'ring-corrected.png'),fullPage:true})
 await page.selectOption('#ringExample','gold-before')
 await page.waitForFunction(()=>document.querySelector('#ringStats').textContent.includes('2.14 %'))
 await page.uncheck('#ringFixed')
 await page.locator('#ringFit').focus()
 await page.keyboard.press('Enter')
 assert.equal(await status(),'unresolved')
 await page.click('#ringReset')
 await page.waitForFunction(()=>document.querySelector('#ringStats').textContent.includes('2.14 %'))
 await page.selectOption('#ringExample','gold-after')
 await page.waitForFunction(()=>document.querySelector('#ringStats').textContent.includes('0.56 %'))
 if(report)await page.screenshot({path:path.join(report,'ring-gold-after.png'),fullPage:true})
 const buffer=Buffer.from(await page.evaluate(()=>RingData.oxide.image.split(',')[1]),'base64')
 await page.locator('#ringFile').setInputFiles({name:'oxide.png',mimeType:'image/png',buffer})
 await page.waitForFunction(()=>document.querySelector('#ringSource').textContent==='oxide.png')
 const center=[180,162]
 await page.fill('#ringX',String(center[0]));await page.fill('#ringY',String(center[1]))
 await page.fill('#ringRadius','45');await page.fill('#ringBand','6');await page.fill('#ringCheck','76')
 await page.click('#ringFit')
 assert.equal(await status(),'fit')
 assert.match(await values(),/1\.29 %/)
 if(report)await fs.writeFile(path.join(report,'result.txt'),[
  'Analytics Studio '+await page.locator('.version').textContent(),
  os.version()+' · '+process.arch,
  'Offline. Mn–Cu oxide fit 1.29%; held-out ring radial RMS 0.376 to 0.202 px.',
  'Gold published before/after fitted at 2.14% and 0.56%; free center rejected for cropped arc.',
  'Local image import, keyboard fit, corrected preview and native coordinate CSV passed.'
 ].join('\n')+'\n')
 console.log('TEM rings offline: three experimental panels, independent check ring, image import and CSV OK')
 await require('./tem-azimuth-smoke.cjs')(page,report,app)
}
