/* Two-zone kinematic indexing with a shared direct-beam position. */
const Grains=(()=>{
 const {phases,allowed,reciprocal,wavelength}=typeof module==='object'?require('./physics.js'):globalThis.crystalGeometry
 const {zone}=typeof module==='object'?require('./crystal.js'):Crystal
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>a.x*b.y-a.y*b.x
 const energy={kv:200,camera:100,scale:.012,tolerance:2}
 const minExclusive=4,maxIndex=10

 function candidates(obs,cell,tolerance){
  const [a,type,c]=cell,hex=type==='H'
  const anchors=[]
  for(const p of obs){
   if(anchors.filter(q=>Math.abs(cross(p,q))<.035).length<2)anchors.push(p)
   if(anchors.length===26)break
  }
  const maxG=anchors.at(-1).g/(1-tolerance)
  const limit=Math.min(maxIndex,Math.ceil(maxG*Math.max(a,c||0)))
  const possible=anchors.map(()=>[])
  for(let h=-limit;h<=limit;h++)for(let k=-limit;k<=limit;k++)for(let l=-limit;l<=limit;l++){
   if(!allowed(type,h,k,l))continue
   const vector=reciprocal(cell,h,k,l)
   const g=Math.hypot(...vector)
   if(!g||g>maxG)continue
   const canonical=h>=k&&k>=0&&l>=0&&(hex||k>=l)
   for(let i=0;i<anchors.length;i++){
    if(Math.abs(g-anchors[i].g)<=tolerance*g)possible[i].push({indices:[h,k,l],vector,g,canonical})
   }
  }

  const fits=new Map()
  let attempts=0
  pairs:for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
   const p=anchors[i],q=anchors[j],sin=cross(p,q),cos=p.x*q.x+p.y*q.y
   if(Math.abs(sin)<.2)continue
   for(const A of possible[i]){
    if(!A.canonical)continue
    for(const B of possible[j]){
     const angle=dot(A.vector,B.vector)/(A.g*B.g)
     if(Math.abs(angle-cos)>2*tolerance*Math.abs(sin))continue
     const axis=zone(A.indices,B.indices)
     if(!axis)continue
     if(++attempts>12000)break pairs
     const e=A.vector.map(x=>x/A.g)
     const f=B.vector.map((v,k)=>(v/B.g-angle*e[k])*Math.sign(sin)/Math.sqrt(1-angle*angle))
     const used=new Map()
     for(const o of obs){
      const u=o.g*(o.x*p.x+o.y*p.y),v=o.g*cross(p,o)
      const g=e.map((x,k)=>x*u+f[k]*v)
      const h=Math.round(g[0]*a),k=Math.round(hex?(Math.sqrt(3)*g[1]-g[0])*a/2:g[1]*a),l=Math.round(g[2]*(c||a))
      if(Math.max(Math.abs(h),Math.abs(k),Math.abs(l))>maxIndex||!allowed(type,h,k,l)||dot(axis,[h,k,l]))continue
      const ref=reciprocal(cell,h,k,l),err=Math.hypot(...g.map((x,k)=>x-ref[k]))/o.g
      if(err>tolerance)continue
      const hkl=[h,k,l].join(' ')
      if(!used.has(hkl)||used.get(hkl).err>err)used.set(hkl,{hkl,err,id:o.id})
     }
     if(used.size<minExclusive)continue
     const rows=[...used.values()].sort((a,b)=>a.id-b.id)
     if(!rows.some(r=>r.id===p.id)||!rows.some(r=>r.id===q.id))continue
     const key=rows.map(r=>r.id).join(',')
     const error=Math.sqrt(rows.reduce((sum,r)=>sum+r.err**2,0)/rows.length)
     if(!fits.has(key)||fits.get(key).error>error+1e-10)fits.set(key,{axis,error,rows,key})
    }
   }
  }
  return [...fits.values()].sort((a,b)=>b.rows.length-a.rows.length||a.error-b.error).slice(0,40)
 }

 function index(points,{kv,camera,scale,tolerance,phaseA,phaseB}){
  const cellA=phases[phaseA],cellB=phases[phaseB]
  if(!Array.isArray(points)||!cellA||!cellB||![kv,camera,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)
     ||tolerance>4||!points[0]?.every(Number.isFinite)||points.length>101)return {status:'invalid'}
  const [cx,cy]=points[0],lambda=wavelength(kv)
  const obs=points.slice(1).map(([x,y],id)=>{
   const dx=x-cx,dy=cy-y,r=Math.hypot(dx,dy)
   return {id,g:2*Math.sin(Math.atan(r*scale/camera)/2)/lambda,x:dx/r,y:dy/r}
  }).filter(p=>p.g>0&&Number.isFinite(p.g)).sort((a,b)=>a.g-b.g)
  if(obs.length<2*minExclusive)return {status:'insufficient',total:obs.length}
  const byId=new Map(obs.map(p=>[p.id,p]))
  const independent=rows=>{
   if(rows.length<minExclusive)return false
   const first=byId.get(rows[0].id)
   return rows.some(row=>Math.abs(cross(first,byId.get(row.id)))>.2)
  }
  const poolA=candidates(obs,cellA,tolerance/100)
  const poolB=phaseA===phaseB?poolA:candidates(obs,cellB,tolerance/100)
  const single=Math.max(poolA[0]?.rows.length||0,poolB[0]?.rows.length||0)
  const total=obs.length
  if(total-single<minExclusive)return {status:'unresolved',single,total}
  const pairs=[]
  for(let i=0;i<poolA.length;i++)for(let j=phaseA===phaseB?i+1:0;j<poolB.length;j++){
   const a=poolA[i],b=poolB[j]
   const idsA=new Map(a.rows.map(r=>[r.id,r])),idsB=new Map(b.rows.map(r=>[r.id,r]))
   const onlyA=a.rows.filter(r=>!idsB.has(r.id)),onlyB=b.rows.filter(r=>!idsA.has(r.id))
   if(!independent(onlyA)||!independent(onlyB))continue
   const covered=a.rows.length+onlyB.length
   if(covered<Math.max(single+minExclusive,Math.ceil(total*.7)))continue
   const error=Math.sqrt(obs.reduce((sum,{id})=>{
    const rowA=idsA.get(id),rowB=idsB.get(id)
    return sum+(rowA||rowB?Math.min(rowA?.err??Infinity,rowB?.err??Infinity)**2:0)
   },0)/covered)
   pairs.push({a,b,idsA,idsB,onlyA:onlyA.length,onlyB:onlyB.length,covered,error})
  }
  pairs.sort((a,b)=>b.covered-a.covered||a.error-b.error||Math.min(b.onlyA,b.onlyB)-Math.min(a.onlyA,a.onlyB))
  if(!pairs.length)return {status:'unresolved',single,total}
  const best=pairs[0]
  // Close fits with a different assignment support a second grain, but not a unique decomposition.
  const ambiguous=pairs.slice(1).some(p=>p.covered===best.covered&&p.error-best.error<.001)
  const rows=obs.slice().sort((a,b)=>a.id-b.id).map(({id,g})=>{
   const a=best.idsA.get(id),b=best.idsB.get(id)
   return {id,d:1/g,a,b,group:a?(b?'shared':'a'):(b?'b':'unassigned')}
  })
  return {status:ambiguous?'ambiguous':'resolved',a:best.a,b:best.b,rows,single,total,
   onlyA:best.onlyA,onlyB:best.onlyB,covered:best.covered,error:best.error}
 }

 function example(mode){
  const center=[292,292],lambda=wavelength(energy.kv)
  const phaseB=mode==='mixed'?'Cu':mode==='gan'?'w-GaN':'Si'
  const points=[{xy:center,group:'center'}]
  function add(name,axis,angle,group){
   const cell=phases[name],theta=angle*Math.PI/180
   for(let h=-5;h<=5;h++)for(let k=-5;k<=5;k++)for(let l=-5;l<=5;l++){
    if(!allowed(cell[1],h,k,l)||dot(axis,[h,k,l]))continue
    const [x,y,z]=reciprocal(cell,h,k,l),g=Math.hypot(x,y,z)
    if(!g||g>1.3)continue
    const r=energy.camera*Math.tan(2*Math.asin(g*lambda/2))/energy.scale
    const phi=Math.atan2(axis[0]?z:y,axis[0]?Math.hypot(x,y)*Math.sign(x):x)+theta
    const xy=[center[0]+r*Math.cos(phi),center[1]-r*Math.sin(phi)]
    const duplicate=points.find(p=>Math.hypot(p.xy[0]-xy[0],p.xy[1]-xy[1])<7)
    if(duplicate){
     if(Math.hypot(duplicate.xy[0]-xy[0],duplicate.xy[1]-xy[1])<.01)duplicate.group='shared'
     continue
    }
    points.push({xy,group})
   }
  }
  add('Si',[0,0,1],11,'a')
  if(mode!=='single')add(phaseB,[1,-1,0],mode==='shared'?11:41,'b')
  points.push({xy:[96,67],group:'unassigned'},{xy:[509,117],group:'unassigned'})
  return {points,phaseA:'Si',phaseB,...energy,width:586,height:586}
 }
 return {index,example,energy}
})()
if(typeof module!=='undefined')module.exports=Grains
