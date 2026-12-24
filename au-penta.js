/* Five {110} Au sectors around a common axis. The 72 degree closure is
   an approximation to strained neighbouring {111} twin orientations. */
const AuPenta=(()=>{
 const {phases,allowed,wavelength}=typeof module==='object'?require('./physics'):crystalGeometry
 const [a,type]=phases.Au
 const rad=Math.PI/180
 const reflections=[]
 for(let h=-2;h<=2;h++)for(let k=-1;k<=1;k++){
  if((!h&&!k)||!allowed(type,h,k,k))continue
  const g=Math.hypot(h,Math.SQRT2*k)/a
  reflections.push({h,k,g,angle:Math.atan2(Math.SQRT2*k,h),hkl:[h,k,k].join(' '),
   family:k===0?'200':'111'})
 }
 function index(points,{kv,L,scale,tolerance,uncertainty=0,reserve=[],weak=[],cyclic}){
  if(points.length<5||![kv,L,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)||
     !Number.isFinite(uncertainty)||uncertainty<0||uncertainty>10||tolerance>10)return {status:'insufficient'}
  const lambda=wavelength(kv),locations=points.slice(1).map((point,id)=>({point,id}))
  for(const point of reserve.concat(cyclic?.peaks||[],weak)){
   if(locations.every(q=>Math.hypot(q.point[0]-point[0],q.point[1]-point[1])>2))
    locations.push({point,id:locations.length})
  }
  const cap=locations.slice(0,320)
  let [cx,cy]=points[0],obs
  const origins=[points[0]]
  for(const p of cyclic?.centers||[]){
   if(origins.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>2))origins.push(p)
  }
  const tol=Math.min(5,tolerance+1.5)/100
  const order=[0,-1,1,-.5,.5],scales=uncertainty?order:[0]
  let best
  function match(angle,fittedScale){
   const hypotheses=[]
   for(let domain=0;domain<5;domain++){
    const turn=(angle+72*domain)*rad
    for(const q of reflections){
     const r=L*Math.tan(2*Math.asin(lambda*q.g/2))/fittedScale
     const x=cx+r*Math.cos(turn+q.angle),y=cy-r*Math.sin(turn+q.angle)
     const gate=Math.max(2,r*tol)
     let error=gate,measurement
     for(const m of obs){
      if(Math.abs(m.r-r)>gate||Math.abs(m.x-x)>gate||Math.abs(m.y-y)>gate)continue
      const d=Math.hypot(m.x-x,m.y-y)
      if(d<error){measurement=m;error=d}
     }
     if(measurement)hypotheses.push({...q,domain,id:measurement.id,error:error/r,position:[x,y]})
    }
   }
   const grouped=new Map()
   for(const hit of hypotheses){
    const hits=grouped.get(hit.id)||[]
    hits.push(hit);grouped.set(hit.id,hits)
   }
   return [...grouped].map(([id,hits])=>{
    hits.sort((a,b)=>a.error-b.error)
    const preferred=hits[0]
    const assignments=hits.filter(h=>Math.hypot(h.position[0]-preferred.position[0],h.position[1]-preferred.position[1])<=2.5)
    return {id,point:cap[id].point,assignments,error:preferred.error}
   })
  }
  for(const origin of origins){
   cx=origin[0];cy=origin[1]
   obs=cap.map(({point:[x,y],id})=>({id,x,y,r:Math.hypot(x-cx,y-cy)}))
   for(const delta of scales){
    const offset=delta*uncertainty,fittedScale=scale*(1+offset/100)
    for(let k=0;k<144;k++){
     const angle=k*.25,rows=match(angle,fittedScale)
     const sectors=Array.from({length:5},(_,domain)=>rows.filter(r=>r.assignments.some(a=>a.domain===domain&&a.family==='200')).length)
     const all=sectors.filter(Boolean).length,pairs=sectors.filter(n=>n===2).length
     const weighted=rows.reduce((s,r)=>s+1-(r.error/tol)**2*.5,0)
     const score=all*2+pairs+weighted
     if(!best||score>best.score)best={angle,offset,fittedScale,sectors,score,rows,origin}
    }
   }
  }
  if(!best)return {status:'unresolved'}
  const rows=best.rows
  const domains=best.sectors.map((count,i)=>({
   id:i+1,angle:best.angle+72*i,axial:count,
   offAxis:best.rows.filter(r=>r.assignments.some(a=>a.domain===i&&a.family==='111')).length
  }))
  const supported=domains.filter(d=>d.axial&&d.offAxis)
  const pairs=domains.filter(d=>d.axial===2).length
  const confirmed=supported.length===5&&pairs>=3&&best.rows.length>=12
  const radial=domains.filter(d=>d.axial).length
  return {status:confirmed?'indexed':radial===5&&pairs>=4?'radial':'unresolved',...best,domains,rows,supported:supported.length,pairs}
 }
 return {index}
})()
if(typeof module!=='undefined')module.exports=AuPenta
