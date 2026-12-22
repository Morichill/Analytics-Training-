const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({offline:true,viewport:{width:1540,height:1040}})
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  const url=require('url').pathToFileURL(process.cwd()+'/').href
  await p.goto(url+'index.html')
  p.setDefaultTimeout(5000)
  for(let i=0;i<3;i++){
   await p.selectOption('#lang',{index:i})
   await p.locator('nav button').nth(5).click()
   await p.click('#advanced')
   console.log(await p.innerText('#message'))
   assert.equal(await p.locator('#bounds tr').count(),4)
   if(!i)await p.screenshot({path:'docs/multilayer.png'})
   await p.click('#addLayer')
   await p.selectOption('#method','MC')
   await p.selectOption('#detector','TOF')
   await p.fill('#res','0.5')
   await p.fill('#samples','2500')
   await p.click('#go')
   assert.equal(await p.locator('#bounds tr').count(),5)
   await p.click('#anglemap')
   const download=p.waitForEvent('download');await p.click('#exportMap')
   assert.equal((await download).suggestedFilename(),'RBS-map.csv')
   const saved=p.waitForEvent('download');await p.click('#save')
   const file=await (await saved).path()
   await p.click('#addLayer')
   await p.setInputFiles('#load',file)
   await p.waitForFunction(()=>document.querySelectorAll('.ionlayer').length===3)
   await p.locator('summary').last().click()
   await p.fill('#exp','0,0\n900,500\n2000,0')
   await p.click('#go')
   assert((await p.innerText('#message')).includes('ΔL'))
   await p.click('#simple')
  }
  for(const lang of ['ru','zh'])for(const m of ['APT','EDS','LFM']){
   await p.goto(url+'scope/'+m+'_simulator.html?lang='+lang,{waitUntil:'domcontentloaded'})
   await p.waitForTimeout(500)
   const result=await p.evaluate(async m=>{
    if(m==='EDS'){
     const e=document.querySelector('#minimaps-div')
     e.style.backgroundImage='url(images/simulator/microanalysis/semiquant_6.jpg)'
     await new Promise(ok=>setTimeout(ok,50))
     return [...e.querySelectorAll('svg text')].map(n=>n.textContent)
    }
    const ctx=m==='APT'?bufferCtx_01:sted_ctx_l,im=new Image()
    im.src='images/simulator/'+(m==='APT'?'APT/chamber/laser_align_0.jpg':'LM/micrographs/sted/sted_88.jpg')
    await im.decode()
    let labels=[];const text=ctx.fillText.bind(ctx)
    ctx.fillText=(v,...a)=>{labels.push(v);text(v,...a)}
    if(m==='APT')ctx.drawImage(im,9,371,144,245,0,0,144,245)
    else ctx.drawImage(im,0,0)
    return labels
   },m)
   console.log(lang,m,result.join(' / '))
   assert(result.length>=3)
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
