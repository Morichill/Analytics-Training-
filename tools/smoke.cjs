const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert')
const path=require('node:path')
const {checkPackagedReplay}=require('./project-cli-smoke.cjs')

;(async()=>{
 const app=await _electron.launch({executablePath:require('node:path').resolve(process.argv[2]),args:['--disable-gpu',...(process.env.STUDIO_CI_LINUX?['--no-sandbox']:[])],timeout:45000})
 try{
  const platform=await app.evaluate(()=>[process.platform,process.arch])
  console.log('Electron platform',...platform)
  if(process.argv[3])assert.equal(platform.join('-'),process.argv[3])
  const page=await app.firstWindow()
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('nav button')
  console.log('studio',page.url(),await page.title())
  let failures=[]
  for(let i=0;i<3;i++){
   await page.selectOption('#lang',{index:i})
   for(let m of ['TEM','XRD','SEM','APT','EDS','SPM','FIB','LM']){
   await page.click('[data-key="'+m+'"]')
   const win=app.waitForEvent('window')
   await page.click('.instrument')
   const w=await win
   const viewport={width:1500,height:950}
   await w.setViewportSize(viewport)
   const actual=await w.evaluate(()=>({width:innerWidth,height:innerHeight}))
   // Electron can apply system scaling to the requested viewport on Windows.
   if(actual.width<viewport.width||actual.height<viewport.height){
    const width=Math.ceil(viewport.width*(viewport.width/actual.width))
    const height=Math.ceil(viewport.height*(viewport.height/actual.height))
    await w.setViewportSize({width,height})
   }
   w.on('pageerror',e=>failures.push([m,e.message]))
   w.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')failures.push([m,r.url(),r.failure()?.errorText])})
   await w.waitForLoadState('domcontentloaded')
   await w.waitForTimeout(1400)
   console.log(m,await w.title(),await w.evaluate(()=>[document.images.length,Array.from(document.querySelectorAll('video')).map(v=>[v.readyState,v.error?.message])]))
   if(m==='XRD'){
    const resizeNotice=w.locator('#close-resize')
    if(await resizeNotice.isVisible())await w.evaluate(()=>dispatchEvent(new Event('resize')))
    await w.click('#specimen-button')
    await w.locator('#specimen-menu li').nth(3).click()
    const sample=await w.locator('#specimen-button').textContent()
    assert(/^(Алюминий|Aluminium|铝)$/.test(sample.trim()),sample)
    console.log('Selected',sample)
   }
   await w.close()
  }
  }
  await page.click('#videos')
  await page.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / 469'),null,{timeout:10000})
  await page.click('#leaveVideo')
  console.log('errors',failures.length,failures.slice(0,8))
  assert.equal(failures.length,0)
  await page.locator('nav button').nth(3).click()
  for(let mode of ['XRD','TEM']){
   await page.selectOption('#mode',mode)
   await page.click('#demo')
   assert((await page.innerText('#results')).startsWith('Si'))
  }
  await page.locator('nav button').nth(4).click()
  for(const [id,name] of [['#example','Si'],['#hex','w-GaN']]){
   await page.click(id)
   const result=await page.innerText('#results')
   console.log(result.slice(0,60))
   assert(result.startsWith(name))
  }
  for(const [i,expected] of ['Cu · [0 0 1] · 8/8','Si · [1 -1 0] · 11/11','w-GaN · [0 1 0] · 10/13'].entries()){
   await page.click('[data-paper="'+i+'"]')
   await page.waitForFunction(x=>document.querySelector('#zone').textContent===x,expected)
   console.log(expected)
   await page.click("#recognize")
   await page.waitForSelector("#cycle:visible")
   console.log("auto",await page.innerText("#zone"))
   if(i===2){
    assert((await page.innerText('#hexaxis')).includes('[-1 2 -1 0]'))
    const center=JSON.parse(await page.getAttribute('#spotmap','data-origin')).map(x=>x/7)
    console.log('GaN center',center)
    assert(Math.hypot(center[0]-68.5,center[1]-66.5)<1)
   }
   await page.click("#cycle")
   console.log("alternative",await page.innerText("#zone"))
  }
  await page.selectOption('#phase','TiN₀.₈')
  await page.click('#phase + button')
  assert((await page.innerText('#zone')).startsWith('TiN₀.₈'))
  await page.locator('nav button').nth(5).click()
  assert.equal(await page.locator('#edges tr').count(),4)
  await page.click('#swap')
  assert.equal(await page.inputValue('#layer0'),'Si')
  await page.click('#transport')
  await page.waitForSelector('#yield3 span')
  await page.click('#backRBS')
  await page.click('#advanced')
  assert.equal(await page.locator('#bounds tr').count(),4)
  await page.click('#addLayer')
  await page.selectOption('#method','MC')
  await page.click('#go')
  assert.equal(await page.locator('#bounds tr').count(),5)
  await page.click('#preset1500')
  assert.equal(await page.inputValue('#E'),'1500')
  assert.equal(await page.inputValue('#screening'),'moliere')
  assert(await page.locator('#natural').isChecked())
  assert.equal(await page.locator('#bounds tr').count(),10)
  assert((await page.locator('#bounds').innerText()).includes('Ni'))
  await page.locator('nav button').nth(6).click()
  assert((await page.innerText('#exact')).includes('3.13'))
  await page.click('#practice')
  await page.waitForSelector('#spotmap')
  console.log('RBS and TEM theory OK')
  await require('./camera-smoke.cjs')(page,process.env.STUDIO_CAMERA_REPORT,app)
  await require('./measurement-smoke.cjs')(page,undefined,app)
  await require('./petro-smoke.cjs')(page,process.env.STUDIO_PETRO_REPORT)
  await require('./sic-smoke.cjs')(page,process.env.STUDIO_SIC_REPORT,app)
  await require('./grains-smoke.cjs')(page,process.env.STUDIO_GRAIN_REPORT,app)
  await require('./tin-smoke.cjs')(page,process.env.STUDIO_TIN_REPORT,app)
  await require('./tiox-smoke.cjs')(page,process.env.STUDIO_TIOX_REPORT,app)
  await require('./gan-smoke.cjs')(page,process.env.STUDIO_GAN_REPORT,app)
  await require('./rings-smoke.cjs')(page,process.env.STUDIO_RINGS_REPORT,app)
  await require('./blind-smoke.cjs')(page,process.env.STUDIO_BLIND_REPORT,app)
  await require('./tem-spot-azimuth-smoke.cjs')(page,process.env.STUDIO_BLIND_REPORT)
  await require('./au-penta-smoke.cjs')(page,process.env.STUDIO_BLIND_REPORT,app)
  const projectReports=process.env.STUDIO_CAMERA_REPORT&&path.join(process.env.STUDIO_CAMERA_REPORT,'sample-project')
  await require('./project-smoke.cjs')(page,projectReports,app)
  if(projectReports){
   await checkPackagedReplay(path.resolve(process.argv[2]),projectReports)
   await require('./batch-viewer-smoke.cjs')(page,app,projectReports,projectReports)
   await require('./batch-run-smoke.cjs')(page,app,projectReports,projectReports)
  }
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})

