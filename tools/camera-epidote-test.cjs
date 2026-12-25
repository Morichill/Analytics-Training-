const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const {calibrateCamera,wavelength}=require('../physics')
const data=require('../camera-epidote.js')

function centroid(pixel,x,y,half){
 const edge=[]
 for(let dy=-half;dy<=half;dy++)for(let dx=-half;dx<=half;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))===half)edge.push(pixel(x+dx,y+dy))
 }
 edge.sort((a,b)=>a-b)
 const mid=edge.length/2,background=(edge[mid-1]+edge[mid])/2
 let weight=0,sx=0,sy=0
 for(let dy=1-half;dy<half;dy++)for(let dx=1-half;dx<half;dx++){
  const w=Math.max(0,pixel(x+dx,y+dy)-background)
  weight+=w;sx+=(x+dx)*w;sy+=(y+dy)*w
 }
 return [sx/weight,sy/weight]
}

// Assign hkl from the REDp orientation before using the independently fitted X-ray cell.
const basis=[[-.02869220,-.10303293,-.05919543],[-.16737781,.01657722,.04456643],[-.02573757,.01126430,-.10299709]]
const alignment=[[.6214322883037884,.7834527667434292,-.004865525211412068],
 [-.7834544647139984,.6214460035541295,.0019915788468517505],[.004583969155577581,.002574286049922788,.9999861800435611]]
const radians=Math.PI/180
const axis=[Math.cos(-51.657454*radians),Math.sin(-51.657454*radians),0]
const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0)
const multiply=(v,m)=>[0,1,2].map(j=>v.reduce((sum,value,i)=>sum+value*m[i][j],0))
function indexResidual({hkl,seed},info){
 const [x,y]=seed.map((p,i)=>(p-info.authorsCenter[i])*.00623)
 const z=Math.sqrt((1/.02508)**2-x*x-y*y)-1/.02508,q=[x,y,z]
 const tilt=info.tilt*radians,c=Math.cos(tilt),s=Math.sin(tilt),parallel=dot(q,axis)*(1-c)
 const cross=[axis[1]*z,-axis[0]*z,axis[0]*y-axis[1]*x]
 const observed=multiply(q.map((v,i)=>c*v+s*cross[i]+parallel*axis[i]),alignment)
 const predicted=multiply(hkl,basis)
 return Math.hypot(...observed.map((v,i)=>v-predicted[i]))
}

function observe(info){
 const {frame,sha256,beamSeed,peaks}=info
 const file=String(frame).padStart(5,'0')+'.img'
 const bytes=fs.readFileSync(path.join(__dirname,'fixtures','camera-epidote',file))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,file)
 const header=bytes.toString('ascii',0,512)
 const fields=Object.fromEntries([...header.matchAll(/^([A-Z_0-9]+)=\s*([^;]+);/gm)].map(([,key,value])=>[key,value]))
 assert.equal(fields.TYPE,'unsigned_short')
 assert.equal(fields.BYTE_ORDER,'little_endian')
 assert.equal(+fields.PIXEL_SIZE,data.scale)
 assert.equal(+fields.DISTANCE,data.nominal)
 const width=+fields.SIZE1,height=+fields.SIZE2,offset=+fields.HEADER_BYTES
 assert.equal(bytes.length,offset+2*width*height)
 const pixel=(x,y)=>bytes.readUInt16LE(offset+2*(width*y+x))
 const center=centroid(pixel,...beamSeed,9)
 const rows=peaks.map(({hkl,seed,peak,radius},i)=>{
  assert(indexResidual({hkl,seed},info)<.016,frame+' '+peak+' hkl')
  const [x,y]=seed
  let u=x,v=y
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   if(pixel(x+dx,y+dy)>pixel(u,v)){u=x+dx;v=y+dy}
  }
  const point=centroid(pixel,u,v,3)
  const measured=Math.hypot(point[0]-center[0],point[1]-center[1])
  assert(Math.abs(measured-radius)<1e-6,frame+' '+peak)
  return {line:i+1,peak,hkl,point,radius:measured,d:data.spacing(hkl)}
 })
 return {frame,center,rows,reference:+fields.DISTANCE}
}

module.exports=function checkExperimentalCamera(){
 const [fit,held]=data.frames.map(observe)
 const options={input:'spacing',kv:data.kv,scale:data.scale,nominal:data.nominal,tolerance:data.tolerance}
 const result=calibrateCamera(fit.rows,options)
 const comparison=calibrateCamera(held.rows,options)
 assert.equal(result.status,'calibrated')
 assert.equal(result.accepted,12)
 assert(Math.abs(result.length-342.72804)<.001)
 assert.equal(comparison.status,'calibrated')
 assert.equal(comparison.accepted,11)
 assert(Math.abs(comparison.length-347.99825)<.001)
 const lambda=.71073
 const withAngles=calibrateCamera(fit.rows.map(row=>({...row,angle:360/Math.PI*Math.asin(lambda/(2*row.d))})),
  {...options,input:'angle',lambda})
 assert(Math.abs(withAngles.length-result.length)<1e-8)
 const heldOut=held.rows.map(row=>{
  const predicted=result.length*Math.tan(2*Math.asin(wavelength(data.kv)/(2*row.d)))/data.scale
  return {...row,predicted,delta:(predicted/row.radius-1)*100}
 })
 assert.equal(heldOut.length,13)
 assert.equal(heldOut.filter(row=>Math.abs(row.delta)<=2).length,12)
 assert(Math.max(...heldOut.map(row=>Math.abs(row.delta)))<2.11)
 return {fit,held,result,comparison,heldOut}
}
if(require.main===module){
 const {result,comparison,heldOut}=module.exports()
 console.log('Experimental epidote: L = '+result.length.toFixed(2)+' mm, independent frame '+comparison.length.toFixed(2)+
  ' mm, '+heldOut.filter(row=>Math.abs(row.delta)<=2).length+'/'+heldOut.length+' held-out radii within 2%.')
}
