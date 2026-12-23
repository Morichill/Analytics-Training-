const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),
  args:['--disable-gpu','--user-data-dir='+path.resolve('.cache/petro-access-profile')]})
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  for(const zoom of [1,1.5]){
   await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),zoom)
   for(const [i,lang] of ['ru','en','zh'].entries()){
    await p.selectOption('#lang',{index:i})
    await p.locator('#petroNav').press('Enter')
    await p.waitForFunction(()=>!document.querySelector('#ptStore').disabled)
    await p.fill('#ptName','Keyboard '+lang)
    await p.locator('#ptStore').press('Enter')
    await p.locator('#ptMarks').selectOption({label:'Keyboard '+lang+' · 0°'})
    const expected=await p.evaluate(()=>Array.from(document.querySelectorAll('main button,main input,main select'),el=>el.id))
    const seen=new Set()
    await p.locator('#petroNav').focus()
    for(let n=0;n<expected.length+15;n++){
     await p.keyboard.press('Tab')
     seen.add(await p.evaluate(()=>document.activeElement.id))
    }
    assert(expected.every(id=>seen.has(id)),expected.filter(id=>!seen.has(id)).join(', '))
    const offscreen=await p.evaluate(()=>Array.from(document.querySelectorAll('main button,main label,main figcaption'),el=>{
     const r=el.getBoundingClientRect()
     return {id:el.id,left:r.left,right:r.right,overflow:el.scrollWidth>el.clientWidth+2}
    }).filter(r=>r.left<-.5||r.right>innerWidth+.5||r.overflow))
    assert.deepEqual(offscreen,[])
    await p.locator('#ptDelete').press('Enter')
    console.log(zoom,lang,expected.length,'controls')
   }
  }
 }finally{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.webContents.setZoomFactor(1))
  await app.close()
 }
})().catch(err=>{console.error(err);process.exit(1)})
