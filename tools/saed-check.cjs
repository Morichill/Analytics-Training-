// Run from the repository root with Playwright and Edge installed.
const {chromium}=require('playwright')
const {published}=require('../published.js')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
  const p=await b.newPage({offline:true})
  await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
  for(const sample of published){
   const src='data:image/jpeg;base64,'+readFileSync('atlas/SAED-'+sample.figure+'.jpg').toString('base64')
   const result=await p.evaluate(async ({sample,src})=>{
    const im=new Image();im.src=src;await im.decode()
    const [x,y,w,h]=sample.crop,z=7,c=document.createElement('canvas')
    c.width=w*z;c.height=h*z
    const ctx=c.getContext('2d')
    ctx.drawImage(im,x,y,w,h,0,0,c.width,c.height)
    const raw=ctx.getImageData(0,0,c.width,c.height)
    const marks=sample.points.map(p=>p.map(t=>(t+.5)*z))
    const scale=referenceScale(sample)/z
    const fit=(points,robust=false)=>{
     const r=Crystal.index(points,200,500,scale,6,sample.phase,robust)[0]
     return r?[r.axis.join(' '),r.count,points.length-1,Number(r.error.toFixed(2))]:null
    }
    const alternatives=[],auto=Crystal.spots(raw,.35,[200,500,scale,6,sample.phase],alternatives)
    return {manual:fit(marks),excludingReference:fit(marks.filter((_,i)=>i!==1)),auto:fit(auto,true),
     centerErrorPx:auto.length?Number((Math.hypot(auto[0][0]-marks[0][0],auto[0][1]-marks[0][1])/z).toFixed(2)):null,
     candidates:alternatives.map(a=>[fit(a,true),Number((Math.hypot(a[0][0]-marks[0][0],a[0][1]-marks[0][1])/z).toFixed(2))]),detected:auto.length?auto.length-1:0}
   },{sample,src})
   assert(result.manual&&result.excludingReference)
   assert(result.auto&&result.auto[1]>=8)
   const axis=result.auto[0].split(' ').map(Number)
   assert.deepEqual(axis.map(Math.abs).sort(),sample.phase==='Si'?[0,1,1]:[0,0,1])
   if(sample.phase==='w-GaN')assert.equal(axis[2],0)
   assert(result.candidates.slice(0,2).some(([,err])=>err<1))
   console.log(sample.phase,JSON.stringify(result))
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
