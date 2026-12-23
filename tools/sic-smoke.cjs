const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')
async function runSiC(page,report,app){
 await page.locator('#sicNav').click()
 const matches=phase=>page.locator('#sicMatches [data-sic="'+phase+'"] td').nth(1).textContent()
 for(const name of ['3C','4H','6H'])assert.equal(await matches(name),'1 / 1')
 await page.click('#sic4Example')
 assert.equal(await matches('4H'),'3 / 3')
 assert.notEqual(await matches('6H'),'3 / 3')
 await page.click('#sic6Example')
 assert.equal(await matches('6H'),'3 / 3')
 assert.notEqual(await matches('4H'),'3 / 3')
 await page.fill('#sicObserved','35.65 35.65')
 await page.click('#sicMatch')
 assert.equal(await page.locator('#sicMatches tr').count(),0)
 await page.click('#sic4Example')
 const xrd=await captureDownload(page,'#sicExport',app)
 assert.match(xrd,/"4H",1\.5406,34\.84[0-9]+,/m)
 assert.match(xrd,/"6H",1\.5406,/m)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'sic-xrd.png'),fullPage:true})
 }
 await page.selectOption('#sicWave','1.78897')
 assert.equal(await page.locator('#sicMatches tr').count(),0)
 await page.selectOption('#sicMode','tem')
 await page.selectOption('#sicPhase','6H')
 const edge=await page.locator('#sicTable tr').count()
 assert(edge>25)
 if(report)await page.screenshot({path:path.join(report,'sic-tem.png'),fullPage:true})
 await page.selectOption('#sicDirection','axis')
 assert.notEqual(await page.locator('#sicTable tr').count(),edge)
 const tem=await captureDownload(page,'#sicExport',app)
 assert.match(tem,/"6H","axis",/m)
 await page.click('#sicReset')
 assert.equal(await page.inputValue('#sicMode'),'xrd')
 assert.equal(await matches('4H'),'1 / 1')
 if(report)await fs.writeFile(path.join(report,'result.txt'),[
  'Analytics Studio '+await page.locator('.version').textContent(),
  os.version()+' · '+process.arch,
  'Offline. Shared XRD line 35.65° matches 3C, 4H and 6H.',
  'Three-line examples distinguish 4H and 6H within the 0.18° tolerance.',
  'Duplicate input rejected. TEM section changes with zone.',
  'Native CSV files for XRD and TEM validated.'
 ].join('\n')+'\n')
 console.log('SiC offline: ambiguity, 4H and 6H diagnostics, zone changes and CSV OK')
}
module.exports=runSiC
