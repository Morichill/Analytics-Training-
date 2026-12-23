const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
async function runPetro(page,report){
 const language=await page.locator('#lang').evaluate(el=>el.selectedIndex)
 await page.locator('#petroNav').click()
 const angle=page.locator('#ptAngleValue')
 await page.waitForFunction(()=>!document.querySelector('#ptStore').disabled)
 const setAngle=async degrees=>{
  await page.locator('#ptAngle').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},degrees)
  await page.waitForFunction(n=>document.querySelector('#ptAngleValue').value===n+'°'&&!document.querySelector('#ptStore').disabled,degrees)
 }
 for(let n=0;n<36;n++)await setAngle(n*10)
 assert.equal(await angle.evaluate(el=>el.value),'350°')
 await setAngle(90)
 assert(await page.locator('#ptpplCanvas').isVisible())
 assert(await page.locator('#ptxplCanvas').isVisible())
 await page.selectOption('#ptLight','xpl')
 assert(!(await page.locator('#ptpplCanvas').isVisible()))
 await page.selectOption('#ptLight','light')
 await page.locator('#ptX').press('ArrowRight')
 const center=await page.inputValue('#ptX')
 await page.selectOption('#ptZoom','4')
 assert.equal(await page.inputValue('#ptX'),center)
 assert.equal(await page.locator('#ptDistance').evaluate(el=>el.value),'AB = 1000.00 µm')
 await page.fill('#ptAX','2250')
 await page.locator('#ptAX').press('Tab')
 assert.equal(await page.locator('#ptDistance').evaluate(el=>el.value),'AB = 750.00 µm')
 await page.fill('#ptName','Calibrated point')
 await page.click('#ptStore')
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#ptMarks option')).some(o=>o.textContent.includes('Calibrated point')))
 await setAngle(180)
 await page.locator('#ptHand2').click()
 await page.waitForFunction(()=>{const img=document.querySelector('#ptMacro');return img.src.endsWith('hand2.jpg')&&img.complete&&img.naturalWidth>100})
 await page.reload()
 await page.selectOption('#lang',{index:language})
 await page.click('#petroNav')
 await page.locator('#ptMarks').selectOption({label:'Calibrated point · 90°'})
 await page.click('#ptRecall')
 await page.waitForFunction(()=>document.querySelector('#ptAngleValue').value==='90°'&&!document.querySelector('#ptStore').disabled)
 assert.equal(await page.inputValue('#ptAX'),'2250')
 assert.equal(await page.inputValue('#ptX'),'2250')
 await page.selectOption('#ptZoom','2')
 assert.equal(await page.inputValue('#ptX'),'2250')
 await page.click('#ptHand2')
 await page.waitForFunction(()=>{const img=document.querySelector('#ptMacro');return img.src.endsWith('hand2.jpg')&&img.complete&&img.naturalWidth>100})
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'UTSC27.png'),fullPage:true})
  const version=await page.locator('.version').textContent()
  const diagnostics=[
   'Analytics Studio '+version,
   os.version()+' · '+process.arch,
   'Offline. All 36 PPL/XPL pairs loaded.',
   'PPL and XPL toggle, 750 µm measurement, macro image 3.',
   'Marker persisted after reload. Angle 90°, center X = 2250 µm at 2×.'
  ]
  await fs.writeFile(path.join(report,'result.txt'),diagnostics.join('\n')+'\n')
 }
 await page.click('#ptDelete')
 assert.equal(await page.locator('#ptMarks option').count(),0)
 console.log('Petrography offline: 36 pairs, polarization, zoom, distance, markers, hand specimen OK')
}
module.exports=runPetro
