const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({offline:true,viewport:{width:1500,height:1000}})
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
  p.setDefaultTimeout(6000)
  for(let i=0;i<3;i++){
   await p.selectOption('#lang',{index:i})
   await p.locator('nav button').nth(5).click()
   await p.click('#transport')
   assert.equal(await p.locator('#yield3 span').count(),4)
   if(!i)await p.screenshot({path:'docs/transport.png'})
   await p.selectOption('#pshape',{index:3})
   await p.fill('#porder','5')
   await p.click('#run3')
   assert.equal(await p.locator('#yield3 span').count(),6)
   await p.locator('#slice').press('ArrowLeft')
   for(const id of ['save3','paths3']){
    const download=p.waitForEvent('download')
    await p.click('#'+id)
    const file=await (await download).path(),s=require('fs').readFileSync(file,'utf8')
    if(id==='paths3')assert(JSON.parse(s).tracks.some(x=>x.order===5))
    else {
     const rows=s.trim().split('\n').slice(1).map(l=>l.split(',').map(Number))
     assert.equal(rows.length,400)
     const spectrum='keV,intensity\n'+rows.map(([energy,...orders])=>[energy,orders.reduce((a,b)=>a+b,0)*5].join(',')).join('\n')
     await p.locator('details > summary').click()
     await p.setInputFiles('#reference3',{name:'reference.csv',mimeType:'text/csv',buffer:Buffer.from(spectrum)})
     await p.waitForFunction(()=>document.querySelector('#match3').value.includes('0.00 %'))
     await p.click('#clear3')
     assert.equal(await p.locator('#match3').textContent(),'')
    }
   }
   await p.click('#backRBS')
  }
  assert.deepEqual(errors,[]);console.log('3D RBS offline RU EN ZH OK')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
