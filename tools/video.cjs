const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'}),p=await b.newPage({offline:true,viewport:{width:1500,height:1000}})
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
   proto.drawImage=function(...args){this.canvas.dataset.caption='';return draw.apply(this,args)}
   proto.fillText=function(...args){this.canvas.dataset.caption=args[0];return fill.apply(this,args)}
  })
  await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
  p.setDefaultTimeout(6000)
  for(let i=0;i<3;i++){
   await p.selectOption('#lang',{index:i})
   await p.click('#videos')
   assert.equal(await p.locator('[data-clip]').count(),12)
   for(let j=0;j<12;j++){
    await p.locator('[data-clip]').nth(j).click()
    await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / '))
    await p.locator('#frameIndex').press('End')
    await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith((+document.querySelector('#frameIndex').max+1)+' / '))
    if(j===7){
     if(!i)await p.screenshot({path:'docs/video.png'})
     const sample=()=>p.getAttribute('#clipFrame','data-caption')
     const labeled=await sample()
     await p.click('#rawFrame')
     assert.equal(labeled,['499 с','','499 秒'][i]);assert.equal(await sample(),'')
     await p.click('#prevFrame')
     await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1874 /'))
    }
   }
   await p.click('#leaveVideo')
  }
  assert.deepEqual(errors,[]);console.log('12 movies offline RU EN ZH OK')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)})
