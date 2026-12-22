// Compare decoded pixel samples with OpenCV via check-seek.py.
const {_electron}=require('playwright'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),args:['--disable-gpu']})
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  await p.selectOption('#lang',{index:1})
  await p.click('#videos')
  const rows=[]
  for(let i=0;i<12;i++){
   const button=p.locator('[data-clip]').nth(i)
   const id=await button.getAttribute('data-clip')
   await button.click()
   await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / '))
   const end=Number(await p.getAttribute('#frameIndex','max'))
   for(const frame of [end,Math.floor(end/2),1,Math.floor(end*.8),0]){
    await p.locator('#frameIndex').evaluate((s,f)=>{s.value=f;s.dispatchEvent(new Event('input'))},frame)
    await p.waitForFunction(f=>document.querySelector('#currentFrame').value.startsWith((f+1)+' / '),frame,{timeout:10000})
    const samples=await p.evaluate(()=>{
     const c=document.querySelector('#clipFrame'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     const g=[]
     for(let y=5;y<c.height;y+=19)for(let x=5;x<c.width;x+=19)g.push(d[(y*c.width+x)*4+1])
     return g
    })
    rows.push({id,frame,samples})
   }
  }
  fs.writeFileSync('.cache/seek.json',JSON.stringify(rows))
  console.log(rows.length,'seeks')
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
