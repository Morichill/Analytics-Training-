const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),
  args:['--disable-gpu','--user-data-dir='+path.resolve('.cache/profile0190-access')]})
 try{
  const page=await app.firstWindow()
  await page.context().setOffline(true)
  for(const zoom of [1,1.5]){
   await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),zoom)
   for(const [index,locale] of ['ru','en','zh'].entries()){
    await page.selectOption('#lang',{index})
    await page.locator('#blindNav').press('Enter')
    await page.locator('#blindRun').press('Enter')
    assert.equal(await page.locator('#blindStatus').getAttribute('data-state'),'ambiguous')
    const {controls,bad}=await page.evaluate(()=>{
     const visible=selector=>[...document.querySelectorAll(selector)].filter(el=>el.getClientRects().length)
     const key=el=>el.id||el.dataset.phase||el.tagName
     return {
      controls:visible('main button:not(:disabled),main input:not(:disabled), main select:not(:disabled), main textarea:not(:disabled), main summary')
       .filter(el=>el.checkVisibility({contentVisibilityAuto:true})).map(key),
      bad:visible('main button:not(:disabled),main label').filter(el=>{
       const r=el.getBoundingClientRect()
       return r.left<-.75||r.right>innerWidth+.75||el.scrollWidth>el.clientWidth+2
      }).map(key)
     }
    })
    assert.deepEqual(bad,[],locale)
    const seen=new Set()
    await page.locator('#blindNav').focus()
    for(let i=0;i<controls.length+12;i++){
     await page.keyboard.press('Tab')
     seen.add(await page.evaluate(()=>document.activeElement.id||document.activeElement.dataset.phase||document.activeElement.tagName))
    }
    assert.deepEqual(controls.filter(id=>!seen.has(id)),[],locale)
    await page.locator('#blindReveal').press('Enter')
    assert(await page.locator('#blindReference').isVisible())
    console.log(zoom,locale,controls.length,'controls')
   }
  }
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
