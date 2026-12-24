const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const verifiedGaN=require('./tem-marker-fixture.cjs')
const captureDownload=require('./capture-download.cjs')

module.exports=async function runBlind(page,report,app){
 await page.locator('#blindNav').click()
 const status=()=>page.locator('#blindStatus').getAttribute('data-state')
 const probable=name=>page.locator('#blindCandidates button[data-plausible="true"]').filter({hasText:name})
 const run=async()=>{await page.locator('#blindRun').focus();await page.keyboard.press('Enter')}
 assert.equal(await status(),'ready')
 assert.equal(await page.locator('#blindReference').isVisible(),false)
 await run()
 assert.equal(await status(),'ambiguous')
 assert.match(await probable('w-GaN').textContent(),/18\/18/)
 await probable('w-GaN').click()
 if(report){
  await fs.mkdir(report,{recursive:true})
  await page.screenshot({path:path.join(report,'blind-a.png'),fullPage:true})
 }
 const csv=await captureDownload(page,'#blindCsv',app)
 assert.match(csv,/^status,phase,zone,plausible,/)
 assert.match(csv,/^ambiguous,w-GaN,0 0 1,true,18,18,/m)
 assert.match(csv,/^ambiguous,Mg,0 0 1,true,18,18,/m)
 await page.locator('#blindReveal').focus()
 await page.keyboard.press('Enter')
 assert.match(await page.locator('#blindReference').textContent(),/w-GaN \[0001\]/)
 await page.selectOption('#blindExample','B')
 assert.equal(await page.locator('#blindReference').isVisible(),false)
 await run()
 assert.equal(await status(),'ambiguous')
 const gold=probable('Au')
 assert.match(await gold.textContent(),/5\/7/)
 await gold.click()
 assert.equal(await page.locator('#blindRows tbody tr[data-domain="twin"]').count(),2)
 await page.click('#blindReveal')
 await page.waitForFunction(()=>document.querySelector('#blindPlot').dataset.background==='image')
 if(report)await page.screenshot({path:path.join(report,'blind-b.png'),fullPage:true})
 await page.fill('#blindPoints','1 1\n2 2')
 await run()
 assert.equal(await status(),'insufficient')
 assert.equal(await page.locator('#blindCsv').isDisabled(),true)
 await page.click('#blindReset')
 assert.equal(await status(),'ready')
 assert.equal(await page.locator('#blindReference').isVisible(),false)
 const readMarkers=async()=> (await page.inputValue('#blindPoints')).split('\n').filter(Boolean).map(line=>line.split(' ').map(Number))
 const centers=[]
 async function checkAutomatic(file,name,g,pixels,expectedMatches,number,center){
  await page.locator('#blindFile').setInputFiles(file)
  await page.waitForFunction(()=>document.querySelector('#blindPlot').dataset.background==='image')
  assert.equal(await page.locator('#blindDetect').isEnabled(),true)
  assert.equal(await page.locator('#blindReveal').isDisabled(),true)
  await run()
  assert.equal(await status(),'invalid')
  const markers=await readMarkers()
  assert.equal(markers.length,number+1)
  const offset=Math.hypot(markers[0][0]-center[0],markers[0][1]-center[1])
  assert(offset<.9,'Center offset '+offset)
  await page.fill('#blindG',String(g))
  await page.fill('#blindPixels',String(pixels))
  await page.click('#blindCalibrate')
  await run()
  assert.equal(await status(),'ambiguous')
  assert.match(await probable(name).textContent(),new RegExp(expectedMatches+'/'+number))
  await probable(name).click()
  assert.deepEqual(await readMarkers(),markers)
  const csv=await captureDownload(page,'#blindCsv',app)
  const [header,...rows]=csv.trim().split('\n').map(line=>line.split(','))
  const col=field=>header.indexOf(field)
  assert(rows.length>number&&rows.every(row=>row[col('marker_source')]==='automatic'))
  if(name==='Au'){
   const twin=rows.filter(row=>row[col('phase')]==='Au'&&row[col('domain')]==='twin')
   assert.equal(twin.length,3)
   assert.equal(twin.filter(row=>row[col('twin_held_out')]==='true').length,1)
   assert(twin.every(row=>row[col('twin_hkl')]&&row[col('twin_status')]==='indexed'&&row[col('twin_directions')]==='2'&&!row[col('hkl')]))
  }
  centers.push(name+' center '+markers[0].map(x=>x.toFixed(2)).join(', ')+', shift '+offset.toFixed(2)+' px')
  return markers
 }
 const ganImage=await page.evaluate(async jpg=>{
  const image=new Image()
  image.src='data:image/jpeg;base64,'+jpg
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=236;canvas.height=234
  canvas.getContext('2d').drawImage(image,477,240,236,234,0,0,236,234)
  return canvas.toDataURL('image/png').split(',')[1]
 },(await verifiedGaN()).toString('base64'))
 const gan=await checkAutomatic({name:'pattern-a.png',mimeType:'image/png',buffer:Buffer.from(ganImage,'base64')},
  'w-GaN',5,64,18,18,[113.48,149.66])
 const reference=await page.evaluate(()=>BlindData.A.points.slice(1))
 assert(reference.every(([x,y])=>gan.slice(1).some(([a,b])=>Math.hypot(x-a,y-b)<1)))
 await page.uncheck('#blindBackground')
 if(report)await page.screenshot({path:path.join(report,'auto-gan-markers.png'),fullPage:true})
 const file=path.join(__dirname,'..','atlas','SAED-AuTwin.jpg')
 const goldMarkers=await checkAutomatic(file,'Au',10,155.5,8,10,[187.9,182.5])
 assert.equal(await page.locator('#blindTwin').getAttribute('data-state'),'indexed')
 const twinMarkers=await page.locator('#blindRows tbody tr[data-domain="twin"]').evaluateAll(rows=>
  rows.map(row=>[+row.cells[1].textContent,+row.cells[2].textContent]))
 assert.equal(twinMarkers.length,3)
 assert.match(await page.locator('#blindTwin').textContent(),/22\.0°/)
 const held=page.locator('#blindRows tr[data-held-out="true"]')
 assert.equal(await held.count(),1)
 assert.equal((await held.locator('td').nth(4).textContent()).split(' ').map(Number).map(Math.abs).sort().join(' '),'1 3 3')
 assert(Math.hypot(+await held.locator('td').nth(1).textContent()-51,+await held.locator('td').nth(2).textContent()-88.5)<1)
 assert.equal(await page.locator('#blindRows tbody tr[data-domain="shared"]').count(),1)
 const goldReference=await page.evaluate(()=>BlindData.B.points.slice(1))
 assert(goldReference.every(([x,y])=>goldMarkers.slice(1).some(([a,b])=>Math.hypot(x-a,y-b)<2.1)))
 assert(goldReference.slice(-2).every(([x,y])=>twinMarkers.some(([a,b])=>Math.hypot(x-a,y-b)<2.1)))
 if(report)await page.screenshot({path:path.join(report,'auto-gold.png'),fullPage:true})
 const npg=process.env.STUDIO_NPG_PAGE?await require('./au-twin-npg.cjs')(page,process.env.STUDIO_NPG_PAGE):[]
 if(report)await fs.writeFile(path.join(report,'result.txt'),[
  'Analytics Studio '+await page.locator('.version').textContent(),
  os.version()+' · '+process.arch,
  'Offline: independent scale bars, raw GaN 18/18, raw Au 8 matrix, 3 exclusive Σ3 twin in 2 independent directions (22.0 deg), one shared matrix spot. No marker coordinates were entered.',
  ...centers,
  ...npg,
  'Alternative phases, hidden reference, keyboard indexing, image import, scale bar and CSV passed.'
 ].join('\n')+'\n')
 await page.locator('nav button').nth(4).click()
 await page.selectOption('#phase','Si')
 await page.locator('#spotfile').setInputFiles(file)
 await page.waitForFunction(()=>document.querySelector('#stateText').textContent.startsWith('SAED-AuTwin.jpg'))
 assert.equal(await page.inputValue('#phase'),'')
 const uploadedCenter=JSON.parse(await page.getAttribute('#spotmap','data-origin'))
 assert(Math.hypot(uploadedCenter[0]-187.9,uploadedCenter[1]-182.5)<.9)
 await page.click('#openBlind')
 assert.equal(await status(),'ready')
 console.log('TEM blind offline: automatic raw GaN and Au, center, separate Σ3 indices, import and CSV OK')
}
