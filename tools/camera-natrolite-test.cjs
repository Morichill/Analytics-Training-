const assert=require('node:assert/strict')
const path=require('node:path')
const {readTiff,observeSpot}=require('./camera-image.cjs')
const {calibrateCamera,wavelength}=require('../physics')
const data=require('../camera-natrolite')

const ub=[[.03513,.04136,.00697],[-.00451,.00065,.15120],[.04042,-.03587,.0108]]
function observe({frame,center,sha256,peaks},folder=path.join(__dirname,'fixtures','camera-natrolite'),{maxIndex=.015,maxShift=.51}={}){
 const pixel=readTiff(path.join(folder,frame+'.tiff'),sha256)
 const rows=peaks.map(({hkl,seed,peak,radius,q},index)=>{
  const predicted=ub.map(axis=>axis.reduce((sum,value,i)=>sum+value*hkl[i],0))
  assert(Math.hypot(...predicted.map((value,i)=>value-q[i]))<maxIndex,frame+' '+peak+' hkl')
  const point=observeSpot(pixel,seed)
  assert(Math.hypot(point[0]-seed[0],point[1]-seed[1])<maxShift,frame+' '+peak+' centroid')
  const measured=Math.hypot(point[0]-center[0],point[1]-center[1])
  assert(Math.abs(measured-radius)<1e-6,frame+' '+peak+' radius')
  return {line:index+1,peak,hkl,point,radius:measured,d:data.spacing(hkl)}
 })
 return {frame,center,rows}
}

module.exports=function checkNatrolite(){
 const [fit,held]=data.frames.map(frame=>observe(frame))
 const options={input:'spacing',kv:data.kv,scale:data.scale,nominal:data.nominal,tolerance:data.tolerance}
 const result=calibrateCamera(fit.rows,options)
 const comparison=calibrateCamera(held.rows,options)
 assert.equal(result.status,'calibrated')
 assert.equal(result.rows.length,28)
 assert.equal(result.accepted,27)
 assert(Math.abs(result.length-375.22839)<.001)
 assert.equal(comparison.status,'calibrated')
 assert.equal(comparison.accepted,27)
 assert(Math.abs(comparison.length-376.98987)<.001)
 const lambda=wavelength(data.kv)
 const heldOut=held.rows.map(row=>{
  const predicted=result.length*Math.tan(2*Math.asin(lambda/(2*row.d)))/data.scale
  return {...row,predicted,delta:100*(predicted/row.radius-1)}
 })
 assert.equal(heldOut.length,27)
 assert(Math.max(...heldOut.map(row=>Math.abs(row.delta)))<1.85)
 return {fit,held,result,comparison,heldOut}
}

module.exports.observe=observe
if(require.main===module){
 const {result,comparison,heldOut}=module.exports()
 console.log('Experimental natrolite: '+result.length.toFixed(2)+' mm, independent frame '+comparison.length.toFixed(2)+
  ' mm, '+heldOut.length+' held-out radii within 2%.')
}
