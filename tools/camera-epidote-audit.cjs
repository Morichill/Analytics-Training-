const path=require('node:path')
const {readSmv,observeSpot,centroid}=require('./camera-image.cjs')
const {calibrateCamera,wavelength}=require('../physics')
const checkEpidote=require('./camera-epidote-test.cjs')
const data=require('../camera-epidote')

const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length
const rms=values=>Math.sqrt(mean(values.map(value=>value*value)))
function median(values){
 const sorted=values.slice().sort((a,b)=>a-b),mid=(sorted.length-1)/2
 return (sorted[Math.floor(mid)]+sorted[Math.ceil(mid)])/2
}

// Fit the second angular harmonic on a single frame, without choosing an axis in advance.
function fitDirection(rows){
 const c=mean(rows.map(row=>row.c)),s=mean(rows.map(row=>row.s)),y=mean(rows.map(row=>row.length))
 const cov=(keyA,keyB,a,b)=>rows.reduce((sum,row)=>sum+(row[keyA]-a)*(row[keyB]-b),0)
 const cc=cov('c','c',c,c),ss=cov('s','s',s,s),cs=cov('c','s',c,s)
 const cy=cov('c','length',c,y),sy=cov('s','length',s,y),den=cc*ss-cs*cs
 const A=(cy*ss-sy*cs)/den,B=(sy*cc-cy*cs)/den
 return {average:y-A*c-B*s,cos:A,sin:B,amplitude:Math.hypot(A,B),axis:Math.atan2(B,A)*90/Math.PI}
}
const evaluate=(model,row)=>model.average+model.cos*row.c+model.sin*row.s

module.exports=function auditEpidote(experiment=checkEpidote()){
 const options={input:'spacing',kv:data.kv,scale:data.scale,nominal:data.nominal,tolerance:data.tolerance}
 const lambda=wavelength(data.kv)
 const describe=(observed,info)=>{
  const file=String(info.frame).padStart(5,'0')+'.img'
  const {fields,pixel}=readSmv(path.join(__dirname,'fixtures','camera-epidote',file),info.sha256)
  const solve=(center,points=observed.rows.map(row=>row.point))=>calibrateCamera(observed.rows.map((row,i)=>({
   ...row,radius:Math.hypot(center[0]-points[i][0],center[1]-points[i][1])
  })),options).length
  const apertureLengths=[7,9,11].flatMap(beamHalf=>[2,3,4].map(spotHalf=>solve(
   centroid(pixel,...info.beamSeed,beamHalf),info.peaks.map(row=>observeSpot(pixel,row.seed,spotHalf))
  )))
  const rows=observed.rows.map(row=>{
   const [x,y]=row.point.map((value,i)=>value-observed.center[i])
   const phi=Math.atan2(y,x)
   return {...row,c:Math.cos(2*phi),s:Math.sin(2*phi),length:row.radius*data.scale/Math.tan(2*Math.asin(lambda/(2*row.d)))}
  })
  const scalar=median(rows.map(row=>row.length)),model=fitDirection(rows)
  return {rows,scalar,model,controls:{
   headerCenter:solve([+fields.BEAM_CENTER_X,+fields.BEAM_CENTER_Y]),
   authorsCenter:solve(info.authorsCenter),
   aperture:[Math.min(...apertureLengths),Math.max(...apertureLengths)],
   crossGuard:median(rows.filter(row=>row.point.every(value=>Math.abs(value-257)>12)).map(row=>row.length)),
   smallAngle:median(rows.map(row=>row.radius*data.scale*row.d/lambda)),
   scalarRms:rms(rows.map(row=>row.length-scalar)),fitRms:rms(rows.map(row=>row.length-evaluate(model,row)))
  }}
 }
 const [fit,held]=[experiment.fit,experiment.held].map((frame,i)=>describe(frame,data.frames[i]))
 const heldOut=held.rows.map(row=>({
  hkl:row.hkl,radius:row.radius,scalarDelta:100*(fit.scalar/row.length-1),
  directionalDelta:100*(evaluate(fit.model,row)/row.length-1)
 }))
 return {processingReference:data.scale/(.006230*.02508),fit:fit.model,fitControls:fit.controls,
  held:held.model,heldControls:held.controls,heldOut,
  scalarRms:rms(heldOut.map(row=>row.scalarDelta)),directionalRms:rms(heldOut.map(row=>row.directionalDelta)),
  directionalAccepted:heldOut.filter(row=>Math.abs(row.directionalDelta)<=2).length}
}
if(require.main===module)console.log(JSON.stringify(module.exports(),null,2))
