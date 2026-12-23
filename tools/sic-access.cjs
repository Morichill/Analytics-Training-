const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),
  args:['--disable-gpu','--user-data-dir='+path.resolve('.cache/sic-access-profile')]})
 try{
  const page=await app.firstWindow()
  await page.context().setOffline(true)
  for(const zoom of [1,1.5]){
   await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),zoom)
   for(const [i,lang] of ['ru','en','zh'].entries()){
    await page.selectOption('#lang',{index:i})
    await page.locator('#sicNav').press('Enter')
    await page.locator('#sic4Example').press('Enter')
    assert.equal(await page.locator('#sicMatches [data-sic="4H"] td').nth(1).textContent(),'3 / 3')
    for(const mode of ['xrd','tem']){
     await page.locator('#sicMode').press(mode==='xrd'?'Home':'End')
     assert.equal(await page.inputValue('#sicMode'),mode)
     const {ids,bad}=await page.evaluate(()=>{
      const rendered=s=>Array.from(document.querySelectorAll(s)).filter(el=>el.getClientRects().length)
      return {
       ids:rendered('main button,main input,main select').map(el=>el.id),
       bad:rendered('main button,main label').filter(el=>{
        const r=el.getBoundingClientRect()
        return r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+2
       }).map(el=>el.id||el.textContent)
      }
     })
     assert.deepEqual(bad,[])
     const seen=new Set()
     await page.locator('#sicNav').focus()
     for(let i=0;i<ids.length+10;i++){
      await page.keyboard.press('Tab')
      seen.add(await page.evaluate(()=>document.activeElement.id))
     }
     assert(ids.every(id=>seen.has(id)),ids.filter(id=>!seen.has(id)).join(', '))
     console.log(zoom,lang,mode,ids.length,'controls')
    }
   }
  }
 }finally{
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.webContents.setZoomFactor(1))
  await app.close()
 }
})().catch(err=>{console.error(err);process.exit(1)})
