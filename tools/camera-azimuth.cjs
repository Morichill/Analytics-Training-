const {wavelength}=require('../physics')

const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length
const rms=values=>Math.sqrt(mean(values.map(value=>value*value)))

function directionalRows({center,rows},{kv,scale}){
 const lambda=wavelength(kv)
 return rows.map(row=>{
  const [x,y]=row.point.map((value,i)=>value-center[i])
  const phi=Math.atan2(y,x)
  return {...row,c:Math.cos(2*phi),s:Math.sin(2*phi),length:row.radius*scale/Math.tan(2*Math.asin(lambda/(2*row.d)))}
 })
}

// Centered least squares for the second harmonic, with angles in detector coordinates (y down).
function fitDirection(rows){
 const c=mean(rows.map(row=>row.c)),s=mean(rows.map(row=>row.s)),y=mean(rows.map(row=>row.length))
 const cov=(keyA,keyB,a,b)=>rows.reduce((sum,row)=>sum+(row[keyA]-a)*(row[keyB]-b),0)
 const cc=cov('c','c',c,c),ss=cov('s','s',s,s),cs=cov('c','s',c,s)
 const cy=cov('c','length',c,y),sy=cov('s','length',s,y),den=cc*ss-cs*cs
 if(!Number.isFinite(den)||den<=Number.EPSILON*cc*ss)throw new Error('Insufficient azimuth coverage')
 const A=(cy*ss-sy*cs)/den,B=(sy*cc-cy*cs)/den
 return {average:y-A*c-B*s,cos:A,sin:B,amplitude:Math.hypot(A,B),axis:Math.atan2(B,A)*90/Math.PI}
}
const evaluate=(model,row)=>model.average+model.cos*row.c+model.sin*row.s

function accuracy(errors){
 return {
  rms:rms(errors),bias:mean(errors),max:Math.max(...errors.map(Math.abs)),
  within2:errors.filter(value=>Math.abs(value)<=2).length,count:errors.length
 }
}

module.exports={rms,directionalRows,fitDirection,evaluate,accuracy}
