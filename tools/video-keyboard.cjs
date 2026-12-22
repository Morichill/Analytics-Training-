const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const app=await _electron.launch({executablePath:require('node:path').resolve(process.argv[2]),args:['--disable-gpu']})
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  for(const zoom of [1,1.5]){
   await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(value),zoom)
   for(let i=0;i<3;i++){
    await p.locator('nav button').first().press('Enter')
    await p.selectOption('#lang',{index:i})
    await p.locator('#videos').press('Enter')
    await p.locator('[data-clip="smlm_10_5"]').press('Enter')
    await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / '))
    const slider=p.locator('#frameIndex')
    await slider.press('ArrowRight')
    await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('2 / '))
    await slider.press('End')
    await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1875 / '))
    await slider.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'prevFrame')
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'nextFrame')
    // The checkbox is in the following panel.
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'rawFrame')
    await p.keyboard.press('Space')
    assert(await p.locator('#rawFrame').isChecked())
    const clipped=await p.evaluate(()=>{
     const selectors=['[data-clip]','#leaveVideo','#clipInfo','#prevFrame','#nextFrame','#currentFrame','#rawFrame']
     return [...document.querySelectorAll(selectors.join(','))].filter(el=>{
      const r=el.getBoundingClientRect()
      return !r.width||!r.height||r.left<-.5||r.right>innerWidth+.5||el.scrollWidth>el.clientWidth+1
     }).map(el=>el.id||el.dataset.clip)
    })
    assert.deepEqual(clipped,[])
    await p.locator('#leaveVideo').press('Enter')
    await p.waitForSelector('#videos')
    console.log(zoom,['ru','en','zh'][i],'keyboard, seeking and control bounds OK')
   }
  }
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
