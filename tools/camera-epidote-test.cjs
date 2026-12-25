const assert=require('node:assert/strict')
const {readSmv,centroid,observeSpot}=require('./camera-image.cjs')
const path=require('node:path')
const {calibrateCamera,wavelength}=require('../physics')
const data=require('../camera-epidote.js')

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

function observe(info,folder=path.join(__dirname,'fixtures','camera-epidote')){
 const {frame,sha256,beamSeed,peaks}=info
 const file=String(frame).padStart(5,'0')+'.img'
 const {fields,pixel}=readSmv(path.join(folder,file),sha256)
 assert.equal(+fields.PIXEL_SIZE,data.scale)
 assert.equal(+fields.DISTANCE,data.nominal)
 const center=centroid(pixel,...beamSeed,9)
 const rows=peaks.map(({hkl,seed,peak,radius},i)=>{
  assert(indexResidual({hkl,seed},info)<.016,frame+' '+peak+' hkl')
  const point=observeSpot(pixel,seed)
  const measured=Math.hypot(point[0]-center[0],point[1]-center[1])
  assert(Math.abs(measured-radius)<1e-6,frame+' '+peak)
  return {line:i+1,peak,hkl,point,radius:measured,d:data.spacing(hkl)}
 })
 return {frame,center,rows,reference:+fields.DISTANCE}
}

module.exports=function checkExperimentalCamera(){
 const [fit,held]=data.frames.map(frame=>observe(frame))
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
module.exports.observe=observe
if(require.main===module){
 const {result,comparison,heldOut}=module.exports()
 console.log('Experimental epidote: L = '+result.length.toFixed(2)+' mm, independent frame '+comparison.length.toFixed(2)+
  ' mm, '+heldOut.filter(row=>Math.abs(row.delta)<=2).length+'/'+heldOut.length+' held-out radii within 2%.')
}
