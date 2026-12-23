const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runTiN(page,report,app){
 await page.locator('#tinNav').click()
 const status=()=>page.locator('#tinStatus').getAttribute('data-state')
 assert.equal(await status(),'compatible')
 assert.equal(await page.locator('#tinPeaks tbody tr').count(),3)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'tin-comparison.png'),fullPage:true})
 }
 await page.selectOption('#tinExample','shift')
 assert.equal(await status(),'discordant')
 await page.selectOption('#tinExample','mismatch')
 assert.equal(await status(),'inconsistent')
 await page.selectOption('#tinExample','single')
 assert.equal(await status(),'insufficient')
 await page.selectOption('#tinExample','match')
 await page.fill('#tinO','')
 assert.equal(await status(),'conditional')
 await page.fill('#tinU','')
 assert.equal(await status(),'insufficient-eds')
 await page.click('#tinReset')
 assert.equal(await status(),'compatible')
 await page.selectOption('#tinExample','film')
 assert.equal(await status(),'oxygen')
 assert.equal(await page.inputValue('#tinO'),'33.1')
 assert.equal(await page.inputValue('#tinWave'),'1.789')
 assert.equal(await page.inputValue('#tinU'),'')
 const csv=await captureDownload(page,'#tinCsv',app)
 assert.match(csv,/^status,ti_at_percent,n_at_percent,o_at_percent,/)
 assert.match(csv,/,film$/m)
 assert.match(csv,/^oxygen,43\.4,23\.5,33\.1,,0\.5414[\d]*,,,1\.789,0\.1,200,/m)
 if(report){
  await page.screenshot({path:path.join(report,'tin-published-film.png'),fullPage:true})
  await fs.writeFile(path.join(report,'result.txt'),[
   'Analytics Studio '+await page.locator('.version').textContent(),
   os.version()+' · '+process.arch,
   'Offline. Compatible, shifted, inconsistent, single-peak and oxygen-rich examples passed.',
   'Missing oxygen and missing EDS allowance produced separate results.',
   'Published STEM-EDX values and native CSV verified.'
  ].join('\n')+'\n')
 }
 console.log('TiNx offline: composition, diffraction intervals, published film and CSV OK')
}
