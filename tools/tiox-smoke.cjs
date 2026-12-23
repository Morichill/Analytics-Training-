const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runTiOx(page,report,app){
 await page.locator('#tioxNav').click()
 const status=()=>page.locator('#tioxStatus').getAttribute('data-state')
 const selected=()=>page.locator('#tioxCandidates [data-selected=true]').evaluateAll(nodes=>nodes.map(node=>node.dataset.phase).sort())
 assert.equal(await status(),'mixture')
 assert.deepEqual(await selected(),['anatase','rutile'])
 assert.equal(await page.locator('#tioxMatches tbody tr').count(),12)
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'tiox-p25-peaks.png'),fullPage:true})
 }
 await page.selectOption('#tioxExample','shared')
 assert.equal(await status(),'insufficient')
 assert.deepEqual(await selected(),[])
 for(const [sample,id,count] of [['s1017','tio',3],['s1018','tio',3],['s1023','anatase',2],['ti2o3','ti2o3',7],['ti4o7','ti4o7',3],['brookite','brookite',5]]){
  await page.selectOption('#tioxExample',sample)
  assert.equal(await status(),'single')
  assert.deepEqual(await selected(),[id])
  assert.match(await page.locator('#tioxStatus').textContent(),new RegExp(count+'/'))
 }
 await page.selectOption('#tioxExample','p25trace')
 assert.equal(await status(),'mixture')
 assert.deepEqual(await selected(),['anatase','rutile'])
 assert.equal(await page.locator('#tioxMatches tbody tr').count(),10)
 assert.equal(await page.locator('#tioxMatches [data-count="0"]').count(),1)
 const csv=await captureDownload(page,'#tioxCsv',app)
 assert.match(csv,/^two_theta_deg,status,phase,hkl,/)
 assert.match(csv,/^[\d.]+,mixture,rutile,110,[\d.]+,[-\d.]+,1\.541874,0\.3,0,p25trace$/m)
 if(report)await page.screenshot({path:path.join(report,'tiox-p25-digitized.png'),fullPage:true})
 const profile=await page.locator('#tioxInput').inputValue()
 await page.locator('#tioxFile').setInputFiles({name:'p25-figure3.csv',mimeType:'text/csv',buffer:Buffer.from(profile)})
 await page.waitForFunction(()=>document.querySelector('#tioxOrigin').textContent==='p25-figure3.csv')
 assert.deepEqual(await selected(),['anatase','rutile'])
 await page.fill('#tioxTol','.31')
 assert(await page.locator('#tioxCsv').isDisabled())
 await page.locator('#tioxRun').focus()
 await page.keyboard.press('Enter')
 assert.equal(await status(),'mixture')
 await page.click('#tioxReset')
 assert.equal(await page.inputValue('#tioxTol'),'0.3')
 if(report)await fs.writeFile(path.join(report,'result.txt'),[
  'Analytics Studio '+await page.locator('.version').textContent(),
  os.version()+' · '+process.arch,
  'Offline. P25 ranked as anatase plus rutile from 12 published peaks and a digitized XRD profile (9 of 10 matches).',
  'Published TiO, anatase, Ti2O3 and Ti4O7 examples and a brookite control passed.',
  'Shared peak rejected. Local XY import, zero-offset model, native CSV and keyboard run verified.'
 ].join('\n')+'\n')
 console.log('TiOx offline: real diffractogram, published peak lists, local import and CSV OK')
}
