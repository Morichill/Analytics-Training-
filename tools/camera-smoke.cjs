const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const captureDownload=require('./capture-download.cjs')
const checkExperimentalCamera=require('./camera-epidote-test.cjs')
const checkNatrolite=require('./camera-natrolite-test.cjs')
const auditEpidote=require('./camera-epidote-audit.cjs')
const {checkSeries,summary}=require('./camera-series-test.cjs')

module.exports=async function checkCamera(page,report,app){
 const checks=page.locator('#cameraSeriesChecks')
 const details=page.locator('#camera-calibration'),status=page.locator('#cameraStatus'),rows=page.locator('#cameraRows tbody tr')
 const pairs=page.locator('#cameraPairs'),submit=page.locator('#cameraForm button[type=submit]')
 const csv=page.locator('#cameraCsv')
 const start=async()=>{
  await page.locator('nav button').nth(2).press('Enter')
  await page.locator('#openCamera').press('Enter')
  assert.equal(await details.getAttribute('open'),'')
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY')
 }
 if(report)await fs.mkdir(report,{recursive:true})
 let reference
 for(const [index,display] of ['Эффективная длина камеры','Effective camera length','有效相机长度'].entries()){
  await page.selectOption('#lang',{index})
  await start()
  await page.locator('#cameraExample').press('Enter')
  assert.equal(await status.getAttribute('data-state'),'calibrated')
  assert((await status.textContent()).includes(display))
  assert(Math.abs(Number(await status.getAttribute('data-length'))-525)<.01)
  assert.equal(await rows.count(),5)
  assert.equal(await page.locator('#cameraRows tr[data-agrees=false]').count(),1)
  const outlier=await rows.nth(3).locator('td').nth(5).textContent()
  assert(Math.abs(Number(outlier.replace(',','.'))-12)<.01)
  if(index===1){
   reference=await captureDownload(page,'#cameraCsv',app)
   if(report){
    await fs.writeFile(path.join(report,'XRD-TEM-camera-calibration.csv'),reference)
    await details.screenshot({path:path.join(report,'camera-si-en.png')})
   }
  }
  if(report&&index===0)await details.screenshot({path:path.join(report,'camera-si-ru.png')})
 }
 const [header,...measurements]=reference.trim().split('\n').map(line=>line.split(','))
 const column=name=>header.indexOf(name)
 assert.equal(measurements.length,5)
 assert.deepEqual(measurements.map(row=>row[column('agrees')]),['true','true','true','false','true'])
 assert(measurements.every(row=>row[column('radius_unit')]==='px'&&+row[column('nominal_length_mm')]===500&&row[column('estimated_length_mm')]>524.99&&row[column('estimated_length_mm')]<525.01))
 const mm=measurements.map(row=>[+row[column('angle_deg')],+row[column('radius_mm')]])
 const format=series=>series.map(row=>row.map(String).join(' ; ')).join('\n')
 await page.selectOption('#cameraUnit','mm')
 await pairs.fill(format(mm))
 await submit.press('Enter')
 assert.equal(await status.getAttribute('data-state'),'calibrated')
 assert(Math.abs(Number(await status.getAttribute('data-length'))-525)<.01)
 assert(await page.locator('#cameraScale').isHidden())
 await pairs.fill(format(mm.slice(0,2)))
 await submit.press('Enter')
 assert.equal(await status.getAttribute('data-state'),'insufficient')
 await pairs.fill(format([mm[0],mm[0],mm[1]]))
 await submit.press('Enter')
 assert.equal(await status.getAttribute('data-state'),'duplicate')
 await pairs.fill(format([mm[0],[180,mm[1][1]],mm[2]]))
 await submit.press('Enter')
 assert.equal(await status.getAttribute('data-state'),'invalid')
 await pairs.fill(format(mm.map(([angle,radius],index)=>[angle,radius*(index>=2?1.3:1)])))
 await submit.press('Enter')
 assert.equal(await status.getAttribute('data-state'),'disagree')
 assert(await csv.isDisabled())
 await page.locator('#cameraReset').press('Enter')
 assert.equal(await pairs.inputValue(),'')
 assert.equal(await rows.count(),0)
 assert(await page.locator('#cameraSource').isHidden())

 const experiment=checkExperimentalCamera(),natrolite=checkNatrolite(),audit=auditEpidote(experiment)
 const series=checkSeries(experiment,natrolite,audit),expected=summary(series)
 for(const [sample,name,data] of [['Epidote','epidote',experiment],['Natrolite','natrolite',natrolite]]){
  await page.selectOption('#lang',{index:0})
  await start()
  await page.locator('#camera'+sample).press('Enter')
  assert.equal(await status.getAttribute('data-state'),'calibrated')
  assert(Math.abs(Number(await status.getAttribute('data-length'))-data.result.length)<.001)
  assert.equal(await rows.count(),data.fit.rows.length)
  assert.equal(await page.locator('#cameraRows tr[data-agrees=true]').count(),data.result.accepted)
  assert(await page.locator('#cameraLambda').isHidden())
  assert(await page.locator('#camera'+sample+'Source').isVisible())
  assert(await checks.isVisible())
  await checks.locator('summary').press('Enter')
  assert.equal(await checks.getAttribute('open'),'')
  const last=checks.locator('tbody tr').last().locator('td')
  const [rms,inTolerance,count]=expected[name].directional
  assert.equal(await last.first().textContent(),rms.toLocaleString('ru',{minimumFractionDigits:2,maximumFractionDigits:2}))
  assert.equal(await last.last().textContent(),inTolerance+'/'+count)
  assert((await checks.locator('p').textContent()).includes(String(expected[name].training)))
  const measured=await captureDownload(page,'#cameraCsv',app)
  const [expHeader,...expRows]=measured.trimEnd().split('\n').map(line=>line.split(','))
  const expColumn=name=>expHeader.indexOf(name)
  assert.equal(expRows.length,data.fit.rows.length)
  for(const [index,row] of expRows.entries()){
   assert.equal(row[expColumn('xrd_input')],'spacing')
   assert.equal(row[expColumn('angle_deg')],'')
   const sourceRow=data.fit.rows[index]
   assert.equal(row[expColumn('hkl')],sourceRow.hkl.join(' '))
   assert(Math.abs(+row[expColumn('d_A')]-sourceRow.d)<1e-6)
   assert(Math.abs(+row[expColumn('tem_radius')]-sourceRow.radius)<.0001)
  }
  if(report){
   await fs.writeFile(path.join(report,'camera-'+name+'-csv.csv'),measured)
   const control=['frame,hkl,d_A,observed_radius_px,predicted_radius_px,delta_pct',...data.heldOut.map(row=>
    [data.held.frame,row.hkl.join(' '),row.d,row.radius,row.predicted,row.delta].join(','))]
   await fs.writeFile(path.join(report,'camera-'+name+'-held-out.csv'),control.join('\n')+'\n')
   await checks.screenshot({path:path.join(report,'camera-'+name+'-series-ru.png')})
   await checks.locator('summary').press('Enter')
   await details.screenshot({path:path.join(report,'camera-'+name+'-ru.png')})
  }
  await pairs.fill((await pairs.inputValue())+'\n')
  assert(await page.locator('#camera'+sample+'Source').isHidden())
  assert(await checks.isHidden())
  await submit.press('Enter')
  assert.equal(await page.locator('#cameraRows th').filter({hasText:'hkl'}).count(),0)
 }
 if(report){
  await fs.writeFile(path.join(report,'camera-epidote-direction.json'),JSON.stringify(audit,null,2)+'\n')
  await fs.writeFile(path.join(report,'camera-series.json'),JSON.stringify(series,null,2)+'\n')
  for(const name of ['epidote','natrolite']){
   const records=series[name].rows
   const csvRows=[Object.keys(records[0]).join(','),...records.map(({hkl,...row})=>
    [row.frame,hkl.join(' '),...Object.values(row).slice(1)].join(','))]
   await fs.writeFile(path.join(report,'camera-'+name+'-series.csv'),csvRows.join('\n')+'\n')
  }
 }
 if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1.5))

 else await page.evaluate(()=>document.body.style.zoom='1.5')
 try{
  for(const index of [0,1,2]){
   await page.selectOption('#lang',{index})
   await start()
   await page.locator('#cameraNatrolite').press('Enter')
   await checks.locator('summary').press('Enter')
   assert.equal(await checks.locator('summary').textContent(),['Проверка поправки по азимуту','Azimuth correction validation','方位角校正验证'][index])
   assert.equal(await checks.locator('tbody tr').last().locator('td').last().textContent(),'171/171')
   await page.locator('#cameraExample').press('Enter')
   assert.equal(await status.getAttribute('data-state'),'calibrated')
   const layout=await details.evaluate(root=>{
    const elements=[...root.querySelectorAll('button:not(:disabled),input,select,textarea,summary')].filter(el=>el.getClientRects().length)
    const clipped=elements.filter(el=>{
     const {left,right}=el.getBoundingClientRect()
     return left<-.75||right>document.documentElement.clientWidth+.75||el.tagName==='BUTTON'&&el.scrollWidth>el.clientWidth+2
    })
    return {controls:elements.map(el=>el.id||el.tagName),clipped:clipped.map(el=>el.id||el.tagName)}
   })
   assert.deepEqual(layout.clipped,[])
   const seen=new Set()
   await details.locator(':scope > summary').focus()
   for(let i=0;i<layout.controls.length+2;i++){
    seen.add(await page.evaluate(()=>document.activeElement.id||document.activeElement.tagName))
    await page.keyboard.press('Tab')
   }
   assert.deepEqual(layout.controls.filter(id=>!seen.has(id)),[])
   if(report&&index===2)await details.screenshot({path:path.join(report,'camera-si-zh-150.png')})
  }
 }finally{
  if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1))
  else await page.evaluate(()=>document.body.style.zoom='')
 }
 const message='XRD–TEM calibration offline: Si 525 mm; epidote '+experiment.result.length.toFixed(2)+
  ' mm, directional holdout '+audit.directionalAccepted+'/'+audit.heldOut.length+'; natrolite '+natrolite.result.length.toFixed(2)+
  ' mm, holdout '+natrolite.heldOut.length+'/'+natrolite.heldOut.length+' within 2%. Azimuth series: epidote 67/67 and natrolite 171/171 within 2%; '+
  'mm/px, CSV, reset, keyboard and 150% in RU/EN/ZH passed.'
 if(report)await fs.writeFile(path.join(report,'result.txt'),[await page.locator('header .version').textContent(),os.version(),process.arch,message].join('\n')+'\n')
 console.log(message)
}
