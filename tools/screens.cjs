const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 const p=await b.newPage({viewport:{width:1440,height:950},offline:true})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>errors.push(r.url().slice(0,125)))
 const base=pathToFileURL(process.cwd()+'/').href
 await p.goto(base+'index.html')
 fs.mkdirSync('docs',{recursive:true})
 async function shot(name){
  await p.waitForTimeout(300)
  await p.screenshot({path:'docs/'+name+'.png'})
 }
 await p.selectOption('#sample',{index:6})
 await shot('studio')
 await p.locator('nav button').nth(3).click()
 await p.click('#demo')
 console.log('XRD',await p.inputValue('#manual'),await p.innerText('#results'))
 await shot('xrd')
 await p.selectOption('#mode','TEM')
 await p.click('#demo')
 console.log('TEM',await p.inputValue('#manual'),await p.innerText('#results'))
 await shot('tem')
 for(let i=0;i<3;i++){
  await p.selectOption('#lang',{index:i})
  for(let n=0;n<4;n++){
   await p.locator('nav button').nth(n).click()
   if(n<2)for(let btn of await p.locator('aside [data-key]').all())await btn.click()
  }
 }
 console.log('app errors',errors.slice(0,5))
 if(process.argv.includes('--instruments'))for(let m of ['XRD','SEM','TEM','SPM','EDS','APT','FIB','LFM']){
  errors=[]
  await p.goto(base+'scope/'+m+'_simulator.html?lang=ru',{waitUntil:'domcontentloaded'})
  await p.waitForTimeout(1600)
  console.log(m,errors.length,errors.slice(0,5), (await p.innerText('body')).slice(0,90))
  if(m==='XRD'||m==='FIB')await shot(m+'-instrument')
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
