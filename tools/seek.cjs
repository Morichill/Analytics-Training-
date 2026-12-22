// Compare decoded pixel samples with OpenCV via check-seek.py.
const {_electron}=require(process.env.STUDIO_PLAYWRIGHT||'playwright'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]),args:['--disable-gpu']})
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  await p.selectOption('#lang',{index:1})
  await p.click('#videos')
  const exhaustive=process.argv.includes('--all')
  const rows=[]
  fs.mkdirSync('.cache',{recursive:true})
  const output=exhaustive?fs.createWriteStream('.cache/all-frames.ndjson'):null
  const completed=output?require('node:stream/promises').finished(output):null
  for(let i=0;i<12;i++){
   const button=p.locator('[data-clip]').nth(i)
   const id=await button.getAttribute('data-clip')
   await button.click()
   await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / '))
   const end=Number(await p.getAttribute('#frameIndex','max'))
   const frames=exhaustive?Array.from({length:end+1},(_,i)=>(i+1)%(end+1)):[end,Math.floor(end/2),1,Math.floor(end*.8),0]
   for(const frame of frames){
    await p.locator('#frameIndex').evaluate((s,f)=>{s.value=f;s.dispatchEvent(new Event('input'))},frame)
    await p.waitForFunction(f=>document.querySelector('#currentFrame').value.startsWith((f+1)+' / '),frame,{timeout:10000,polling:10})
    const samples=await p.evaluate(()=>{
     const c=document.querySelector('#clipFrame'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
     const g=[]
     for(let y=5;y<c.height;y+=19)for(let x=5;x<c.width;x+=19)g.push(d[(y*c.width+x)*4+1])
     return g
    })
    const row={id,frame,samples}
    if(output){
     if(!output.write(JSON.stringify(row)+'\n'))await require('node:events').once(output,'drain')
    }else rows.push(row)
   }
  }
  if(output){output.end();await completed}
  else fs.writeFileSync('.cache/seek.json',JSON.stringify(rows))
  console.log(exhaustive?'All frame positions checked':rows.length+' seeks')
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
