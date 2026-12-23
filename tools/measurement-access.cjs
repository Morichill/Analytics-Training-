const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),args:['--disable-gpu','--user-data-dir='+path.resolve('.cache/measure-access-profile')]})
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  for(const zoom of [1,1.5]){
   await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),zoom)
   for(let i=0;i<3;i++){
    await p.selectOption('#lang',{index:i})
    await p.locator('#measurementsNav').press('Enter')
    await p.locator('#imAdd').press('Enter')
    const expected=await p.evaluate(()=>Array.from(document.querySelectorAll('main button,main input,main select'),el=>el.id))
    const seen=new Set()
    await p.locator('#measurementsNav').focus()
    for(let n=0;n<expected.length+15;n++){
     await p.keyboard.press('Tab')
     seen.add(await p.evaluate(()=>document.activeElement.id))
    }
    assert(expected.every(id=>seen.has(id)),expected.filter(id=>!seen.has(id)).join(', '))
    const offscreen=await p.evaluate(()=>Array.from(document.querySelectorAll('main button,main label'),el=>{
     const r=el.getBoundingClientRect()
     return {id:el.id,left:r.left,right:r.right,overflow:el.scrollWidth>el.clientWidth+2}
    }).filter(r=>r.left<-.5||r.right>innerWidth+.5||r.overflow))
    assert.deepEqual(offscreen,[])
    console.log(zoom,['ru','en','zh'][i],expected.length,'controls')
   }
  }
 }finally{await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.webContents.setZoomFactor(1));await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
