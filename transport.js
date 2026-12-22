// Finite target. Coordinates in voxels, stopping in keV/nm, solid angle in msr.
const Transport=(()=>{
 const db=typeof module==='object'?require('./rbs.js'):RBS
 const ion=typeof module==='object'?require('./ion.js'):Ion
 const rad=Math.PI/180,n=32
 const defaults={shape:0,size:5,radius:28,height:85,shell:7,beam:4,E:300,theta:145,omega:1,cut:5,order:3,count:3000,seed:42,
  layers:[{name:'Au',density:59,S:.45,x:1},{name:'Si',density:50,S:.2,x:1},{name:'SiO2',density:66,S:.25,x:1}]}
 function limit(v,a,b,key,int=false){
  if(!Number.isFinite(v)||v<a||v>b||(int&&!Number.isInteger(v)))throw Error(key+' ∈ ['+a+', '+b+']')
 }
 function grid(p){
  limit(p.shape,0,4,'3D',true);limit(p.size,.1,100,'Δ')
  const s=p.size,r=p.radius,h=p.height
  limit(r,s/2,8*s,'r');limit(h,s,22*s,'h');limit(p.shell,0,r,'δ')
  const cells=new Uint8Array(n**3)
  for(let i=0;i<cells.length;i++){
   const x=(i%16-7.5)*s,y=((i>>5)%16-7.5)*s,z=(21.5-(i>>10))*s
   const d=Math.hypot(x,y),D=Math.hypot(d,z-r)
   let a=z<0?2:0
   if(z>0){
    if(p.shape===0&&D<=r)a=D>r-p.shell?3:1
    if(p.shape===1&&z<h&&d<=r)a=1
    if(p.shape===2&&z<h&&Math.max(Math.abs(x),Math.abs(y))<=r)a=1
    if(p.shape===3&&z<h&&d>r)a=1
    if(p.shape===4&&z<h)a=1
   }
   cells[i]=a
  }
  return {cells,s}
 }
 const move=(o,v,t)=>v.map((d,i)=>o[i]+t*d)
 // DDA. Keep absolute ray distances through voids and coalesce adjacent cells.
 function trace(g,o,v){
  const step=v.map(Math.sign),c=o.map((x,i)=>step[i]<0?Math.ceil(x)-1:Math.floor(x))
  const next=c.map((x,i)=>step[i]?(x+(step[i]>0?1:0)-o[i])/v[i]:Infinity)
  const segments=[]
  let t=0
  while(c.every(x=>x>=0&&x<n)){
   const a=g.cells[c[0]+n*(c[1]+n*c[2])],b=Math.min(...next)
   if(!Number.isFinite(b))throw Error('v = 0')
   if(b>t){
    const last=segments.at(-1)
    if(last?.a===a)last.b=b
    else segments.push({a,t,b})
   }
   for(let i=0;i<3;i++)if(next[i]===b){c[i]+=step[i];next[i]+=1/Math.abs(v[i])}
   t=b
  }
  return segments
 }
 function turn([x,y,z],a,phi){
  const d=Math.hypot(x,y),u=d?x/d:1,w=d?y/d:0
  const b=Math.sin(a)*Math.cos(phi),c=Math.sin(a)*Math.sin(phi),k=Math.cos(a)
  return [x*k+z*u*b-w*c,y*k+z*w*b+u*c,z*k-d*b]
 }
 function run(p){
  const g=grid(p),m=p.beam,z=m===4?2:1
  if(![1,4].includes(m)||p.layers.length!==3)throw Error('¹H / ⁴He')
  for(const [key,a,b,int] of [['E',60,10000],['theta',90,180],['cut',1,45],['omega',.01,100],['order',1,6,true],['count',1,30000,true],['seed',0,4294967295,true]])limit(p[key],a,b,key,int)
  let seed=p.seed
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296
  const media=[{A:0,S:0},...p.layers.map(layer=>{
   limit(layer.S,0,20,'S');limit(layer.density,0,500,'ρ')
   let A=0
   const species=ion.components(layer),cdf=[]
   // Integrate over logarithmic polar intervals, including azimuth.
   for(const e of species){
    e.rho=e.fraction*layer.density
    for(let i=0;i<512;i++){
     const a=p.cut*(180/p.cut)**(i/512),b=p.cut*(180/p.cut)**((i+1)/512)
     A+=2*Math.PI*e.rho*ion.cross(z,e.Z,m,e.mass,1,Math.sqrt(a*b))*(Math.cos(a*rad)-Math.cos(b*rad))
     cdf.push({A,a,b,e})
    }
   }
   return {A,S:layer.S,species,cdf}
  })]
  // Integral of A/E² along a segment with linear stopping. Terminate at 20 keV.
  function path(o,v,E){
   const parts=trace(g,o,v)
   let tau=0
   for(const q of parts){
    const {A,S}=media[q.a],L=(q.b-q.t)*g.s
    q.E=E
    const end=Math.max(20,E-L*S)
    q.dt=A*(S?(E-end)/S:L)/(E*end)
    tau+=q.dt
    E=end
    if(E<=20)break
   }
   return {parts,tau,E}
  }
  const det=[Math.sin(p.theta*rad),0,Math.cos(p.theta*rad)],bins=400
  const spectra=Array.from({length:p.order},()=>new Float64Array(bins)),tracks=[]
  for(let i=0;i<p.count;i++){
   let o=[rand()*n,rand()*n,0],v=[0,0,1],E=p.E,weight=1/p.count
   const points=[o],energies=[E]
   for(let k=0;k<p.order&&E>20;k++){
    const {parts,tau}=path(o,v,E),prob=-Math.expm1(-tau)
    if(!(prob>0))break
    weight*=prob
    let t=-Math.log1p(-rand()*prob)
    const q=parts.find(q=>{if(t<q.dt)return true;t-=q.dt;return false})
    if(!q)break
    const {A,S,species,cdf}=media[q.a],L=t*q.E*q.E/(A+t*q.E*S)
    o=move(o,v,q.t+L/g.s);E=q.E-S*L
    points.push(o);energies.push(E)
    // Connect this vertex to the detector, summing over possible target nuclei.
    const angle=Math.acos(Math.max(-1,Math.min(1,v[0]*det[0]+v[2]*det[2])))/rad
    if(angle>=p.cut)for(const e of species){
     const outgoing=E*db.factor(m,e.mass,angle)
     if(outgoing<=20)continue
     const exit=path(o,det,outgoing)
     if(exit.E<=20)continue
     const score=weight*p.omega*.001*e.rho*ion.cross(z,e.Z,m,e.mass,1,angle)/A*Math.exp(-exit.tau)
     spectra[k][Math.min(bins-1,Math.floor(bins*exit.E/p.E))]+=score
     if(score>0&&tracks.length<6*p.order&&tracks.filter(x=>x.order===k+1).length<6)
      tracks.push({order:k+1,points:[...points,move(o,det,exit.parts.at(-1)?.b||0)],energies:[...energies,exit.E],score})
    }
    if(k+1===p.order)break
    const u=rand()*A
    let l=0,h=cdf.length-1
    while(l<h){const mid=(l+h)>>1;if(cdf[mid].A<u)l=mid+1;else h=mid}
    const {a,b,e}=cdf[l],angle2=a+(b-a)*rand()
    E*=db.factor(m,e.mass,angle2)
    v=turn(v,angle2*rad,2*Math.PI*rand())
   }
  }
  return {g,spectra,tracks}
 }
 return {defaults,grid,n,trace,turn,run}
})()
if(typeof module==='object')module.exports=Transport
