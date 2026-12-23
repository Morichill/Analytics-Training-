/* Ellipse geometry in image pixels. Positive angles turn clockwise in the image. */
const Rings=(()=>{
 const tau=2*Math.PI
 const distance=(x,y)=>Math.hypot(x,y)
 function solve(matrix){
  const n=matrix.length
  for(let i=0;i<n;i++){
   let pivot=i
   for(let j=i+1;j<n;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i]))pivot=j
   if(Math.abs(matrix[pivot][i])<1e-10)return null
   ;[matrix[pivot],matrix[i]]=[matrix[i],matrix[pivot]]
   const v=matrix[i][i]
   for(let k=i;k<=n;k++)matrix[i][k]/=v
   for(let j=0;j<n;j++){
    if(i===j)continue
    const f=matrix[j][i]
    for(let k=i;k<=n;k++)matrix[j][k]-=f*matrix[i][k]
   }
  }
  return matrix.map(row=>row[n])
 }
 function spans(points,[cx,cy],fixed){
  const angles=points.map(([x,y])=>Math.atan2(y-cy,x-cx)).sort((a,b)=>a-b)
  const gap=Math.max(angles[0]+tau-angles.at(-1),...angles.slice(1).map((a,i)=>a-angles[i]))
  return gap<=(fixed?285:150)*Math.PI/180
 }
 const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
 function estimate(points,[ox,oy],scale,fixed){
  const n=fixed?3:5,matrix=Array.from({length:n},()=>Array(n+1).fill(0))
  for(const [x,y] of points){
   const u=(x-ox)/scale,v=(y-oy)/scale,row=[u*u,2*u*v,v*v]
   if(!fixed)row.push(u,v)
   for(let i=0;i<n;i++){
    for(let j=0;j<n;j++)matrix[i][j]+=row[i]*row[j]
    matrix[i][n]+=row[i]
   }
  }
  const fit=solve(matrix)
  if(!fit)return null
  const [A,B,C,D=0,E=0]=fit,det=A*C-B*B
  if(!(A>0&&det>0))return null
  const x=(B*E-C*D)/(2*det),y=(B*D-A*E)/(2*det),s=1-(D*x+E*y)/2
  const disc=distance(A-C,2*B),small=(A+C-disc)/2,large=(A+C+disc)/2
  const a=scale*Math.sqrt(s/small),b=scale*Math.sqrt(s/large)
  if(![a,b].every(Number.isFinite)||b<2||a/b>1.5||distance(x,y)>.4)return null
  const angle=(Math.atan2(2*B,A-C)/2+Math.PI/2)%Math.PI
  return {center:[ox+x*scale,oy+y*scale],a,b,angle,radius:Math.sqrt(a*b),distortion:100*(1-b/a)}
 }
 function correct([x,y],fit){
  const dx=x-fit.center[0],dy=y-fit.center[1],c=Math.cos(fit.angle),s=Math.sin(fit.angle)
  const u=(c*dx+s*dy)*fit.radius/fit.a,v=(-s*dx+c*dy)*fit.radius/fit.b
  return [fit.center[0]+u*c-v*s,fit.center[1]+u*s+v*c]
 }
 function spread(points,fit){
  function rms(values){
   const mean=values.reduce((sum,n)=>sum+n,0)/values.length
   return Math.sqrt(values.reduce((sum,n)=>sum+(n-mean)**2,0)/values.length)
  }
  const radius=([x,y])=>distance(x-fit.center[0],y-fit.center[1])
  return {before:rms(points.map(radius)),after:rms(points.map(p=>radius(correct(p,fit))))}
 }
 function fit(points,center,fixed=false){
  if(points.length<12||!spans(points,center,fixed))return null
  const scale=median(points.map(([x,y])=>distance(x-center[0],y-center[1])))
  if(!(scale>2))return null
  let used=points,result
  for(let pass=0;pass<3;pass++){
   result=estimate(used,center,scale,fixed)
   if(!result)return null
   if(pass===2)break
   const radii=used.map(p=>{const [x,y]=correct(p,result);return distance(x-result.center[0],y-result.center[1])})
   const mid=median(radii),limit=Math.max(.65,3.8*median(radii.map(r=>Math.abs(r-mid))))
   const selected=used.filter((_,i)=>Math.abs(radii[i]-mid)<=limit)
   if(selected.length===used.length)break
   if(selected.length<12||!spans(selected,result.center,fixed))return null
   used=selected
  }
  if(!spans(used,result.center,fixed))return null
  return {...result,used,total:points.length,...spread(used,result)}
 }

 function trace({width,height,data},[cx,cy],radius,band,dark=false,threshold=5){
  if(!Number.isFinite(radius)||!Number.isFinite(band)||band<2||radius<=band||radius>Math.hypot(width,height))return []
  const sign=dark?-1:1,step=.5,start=radius-band,samples=Math.floor(2*band/step)+1
  const pixel=(x,y)=>{const i=(y*width+x)*4;return sign*(data[i]+data[i+1]+data[i+2])/3}
  function intensity(x,y){
   const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
   if(i<0||j<0||i+1>=width||j+1>=height)return NaN
   return (1-b)*((1-a)*pixel(i,j)+a*pixel(i+1,j))+b*((1-a)*pixel(i,j+1)+a*pixel(i+1,j+1))
  }
  const points=[]
  for(let k=0;k<144;k++){
   const angle=tau*k/144,c=Math.cos(angle),s=Math.sin(angle)
   const profile=Array.from({length:samples},(_,i)=>intensity(cx+(start+i*step)*c,cy+(start+i*step)*s))
   let best=0,index=0
   for(let i=3;i<samples-3;i++){
    const p=profile[i]
    if(!(p>profile[i-1]&&p>=profile[i+1]))continue
    const left=Math.min(...profile.slice(0,i)),right=Math.min(...profile.slice(i+1))
    const prominence=p-Math.max(left,right)
    if(prominence>best){best=prominence;index=i}
   }
   if(best<threshold||!index)continue
   const [l,p,r]=profile.slice(index-1,index+2),sub=.5*(l-r)/(l+r-2*p)
   const rho=start+(index+sub)*step
   points.push([cx+rho*c,cy+rho*s])
  }
  return points
 }
 return {fit,trace,correct,spread,spans}
})()
if(typeof module!=='undefined')module.exports=Rings
