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
 const directions=Array.from({length:10},(_,i)=>i*36)
 function slots(points,origin,angle,radius,gate){
  const candidates=directions.flatMap((step,i)=>{
   const theta=(angle+step)*rad
   const aim=[origin[0]+radius*Math.cos(theta),origin[1]-radius*Math.sin(theta)]
   let winner=null,distance=gate
   for(const p of points){
    const d=Math.hypot(p.point[0]-aim[0],p.point[1]-aim[1])
    if(d<distance){winner=p;distance=d}
   }
   return winner?[{...winner,slot:i,aim,error:distance/radius}]:[]
  })
  const unique=new Set()
  return candidates.sort((a,b)=>a.error-b.error).filter(p=>{
   if(unique.has(p.point))return false
   unique.add(p.point);return true
  })
 }
 function oppositePairs(rows){
  const indices=new Set(rows.map(r=>r.slot))
  return [0,1,2,3,4].filter(i=>indices.has(i)&&indices.has(i+5)).length
 }
 function heldOut(origins,reference,weak,aperture,params){
  if(reference.length<9||!weak?.length)return null
  const {kv,L,scale,uncertainty}=params,lambda=wavelength(kv)
  const radius=(g,s)=>L*Math.tan(2*Math.asin(lambda*g/2))/s
  const scales=uncertainty?[0,-1,1,-.5,.5]:[0]
  let best
  // The ten unresolved pairs of {111} projections lie at the midpoints
  // between the {200} rays. Use only these observations to fit the model.
  for(const origin of origins)for(const delta of scales){
   const offset=delta*uncertainty,fittedScale=scale*(1+offset/100),r=radius(Math.sqrt(3)/a,fittedScale)
   if(r<8)continue
   for(let k=0;k<144;k++){
    const angle=k*.25,rows=slots(reference,origin,angle+18,r,Math.max(1.1,r*.032))
    const pairs=oppositePairs(rows)
    if(rows.length<9||pairs<4)continue
    const score=rows.length+.4*pairs-rows.reduce((sum,p)=>sum+p.error*p.error,0)*90
    if(!best||score>best.score)best={origin,offset,fittedScale,angle,rows,score}
   }
  }
  if(!best)return null
  const {origin,fittedScale,angle}=best,r=radius(2/a,fittedScale),gate=Math.max(.74,r*.029)
  const independent=p=>best.rows.every(q=>Math.hypot(p.point[0]-q.point[0],p.point[1]-q.point[1])>1.6)
  const candidates=weak.filter(independent)
  const offsets=[-12,-6,6,12]
  const support=(rows,controls)=>rows.length>=7&&new Set(rows.map(p=>p.slot%5)).size===5&&
   oppositePairs(rows)>=2&&rows.length-Math.max(...controls)>=3
  const peakMatches=slots(candidates,origin,angle,r,gate)
  let confirmed=peakMatches,controls=offsets.map(offset=>slots(candidates,origin,angle+offset,r,gate).length)
  let detector='peak'
  if(!support(confirmed,controls)){
   if(r>32||peakMatches.length<3||!aperture?.length)return null
   const integrated=aperture.filter(independent),pixelGate=Math.max(1.15,gate)
   const match=(offset)=>{
    const peaks=slots(candidates,origin,angle+offset,r,gate)
    const bySlot=new Map(peaks.map(p=>[p.slot,p]))
    for(const p of slots(integrated,origin,angle+offset,r,pixelGate)){
     if(!bySlot.has(p.slot)&&peaks.every(q=>Math.hypot(p.point[0]-q.point[0],p.point[1]-q.point[1])>1))
      bySlot.set(p.slot,p)
    }
    return [...bySlot.values()]
   }
   confirmed=match(0);controls=offsets.map(offset=>match(offset).length)
   if(!support(confirmed,controls)||confirmed.length-Math.max(...controls)<4)return null
   detector='aperture'
  }
  function assignments(row,family){
   const target=Math.atan2(origin[1]-row.aim[1],row.aim[0]-origin[0])
   const matches=[]
   for(let domain=0;domain<5;domain++)for(const q of reflections.filter(q=>q.family===family)){
    const direction=(angle+72*domain)*rad+q.angle
    if(Math.cos(target-direction)>Math.cos(1.1*rad))matches.push({...q,domain})
   }
   return matches
  }
  const rows=best.rows.map(row=>({...row,assignments:assignments(row,'111'),evidence:'reference'}))
   .concat(confirmed.map(row=>({...row,assignments:assignments(row,'200'),evidence:'held_out'})))
   .sort((a,b)=>a.evidence===b.evidence?a.slot-b.slot:a.evidence==='reference'?-1:1)
   .map((row,id)=>({...row,id}))
  const domains=Array.from({length:5},(_,i)=>({
   id:i+1,angle:angle+72*i,
   axial:rows.filter(r=>r.assignments.some(a=>a.domain===i&&a.family==='200')).length,
   offAxis:rows.filter(r=>r.assignments.some(a=>a.domain===i&&a.family==='111')).length
  }))
  return {...best,rows,domains,status:'indexed',supported:5,pairs:oppositePairs(confirmed),verification:'held_out',detector,controls}
 }
 function index(points,{kv,L,scale,tolerance,uncertainty=0,reserve=[],weak=[],cyclic,verifyWeak=false}){
  if(points.length<5||![kv,L,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)||
     !Number.isFinite(uncertainty)||uncertainty<0||uncertainty>10||tolerance>10)return {status:'insufficient'}
  const lambda=wavelength(kv),locations=points.slice(1).map((point,id)=>({point,id}))
  for(const point of reserve.concat(cyclic?.peaks||[])){
   if(locations.every(q=>Math.hypot(q.point[0]-point[0],q.point[1]-point[1])>2))
    locations.push({point,id:locations.length})
  }
  const reference=locations.slice(0,160)
  for(const point of weak){
   if(locations.every(q=>Math.hypot(q.point[0]-point[0],q.point[1]-point[1])>2))
    locations.push({point,id:locations.length})
  }
  const cap=locations.slice(0,320)
  let [cx,cy]=points[0],obs
  const origins=[points[0]]
  for(const p of cyclic?.centers||[]){
   if(origins.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>2))origins.push(p)
  }
  if(verifyWeak){
   return heldOut(origins,reference,cyclic?.faint,cyclic?.aperture,{kv,L,scale,uncertainty})||{status:'unresolved'}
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
