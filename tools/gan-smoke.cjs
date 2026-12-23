const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runGaN(page,report,app){
 await page.locator('#ganNav').click()
 const status=()=>page.locator('#ganResult').getAttribute('data-state')
 assert.equal(await status(),'symmetry')
 assert.match(await page.locator('#ganSource').textContent(),/10\/13/)
 assert.equal(await page.locator('#ganRows tbody tr').count(),10)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'gan-kim.png'),fullPage:true})
 }
 await page.fill('#ganDirection','[0 1 1 0]')
 assert.equal(await status(),'closure')
 await page.fill('#ganPlaneA','(0 0 0 2)')
 await page.fill('#ganPlaneB','(1 0 -1 0)')
 await page.locator('#ganInfer').focus()
 await page.keyboard.press('Enter')
 assert.equal(await page.inputValue('#ganDirection'),'0 1 0')
 assert.match(await page.locator('#ganNote').textContent(),/Σ₃=0 · Σ₄=0/)
 await page.fill('#ganPlaneA','(0 0 0 1)')
 assert.match(await page.locator('#ganNote').textContent(),/d 5\.185/)
 await page.selectOption('#ganExample','beo')
 assert.equal(await status(),'same')
 assert.match(await page.locator('#ganSource').textContent(),/18\/18/)
 await page.fill('#ganCompare','[0 0 0 -1]')
 assert.equal(await status(),'reverse')
 await page.click('#ganReset')
 assert.equal(await status(),'same')
 const csv=await captureDownload(page,'#ganCsv',app)
 assert.match(csv,/^sample,spot,x_px,y_px,zone_3,zone_4,hkl,hkil,/)
 assert.equal(csv.split('\n').filter(line=>line.startsWith('beo,')).length,18)
 assert.match(csv,/^beo,1,[\d.]+,[\d.]+,0 0 1,0 0 0 1,-?1 0 0,-?1 0 -?1 0,/m)
 if(report){
  await page.screenshot({path:path.join(report,'gan-beo.png'),fullPage:true})
  await fs.writeFile(path.join(report,'result.txt'),[
   'Analytics Studio '+await page.locator('.version').textContent(),
   os.version()+' · '+process.arch,
   'Offline. Kim/Ra 10/13 prismatic and BeO 18/18 basal.',
   'Direction closure, two-reflection zone law, reverse axis and native CSV passed.'
  ].join('\n')+'\n')
 }
 console.log('GaN offline: real panels, roundtrip, zone law and CSV OK')
}
