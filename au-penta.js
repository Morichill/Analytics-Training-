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
 function slots(points,origin,angle,radius,gate,tangent,weight=0,likelihood){
  const candidates=directions.flatMap((step,i)=>{
   const theta=(angle+step)*rad
   const aim=[origin[0]+radius*Math.cos(theta),origin[1]-radius*Math.sin(theta)]
   let winner=null,distance=Infinity,score=Infinity
   const cos=Math.cos(theta),sin=-Math.sin(theta)
   for(const p of points){
    const x=p.point[0]-aim[0],y=p.point[1]-aim[1],d=Math.hypot(x,y)
    const radial=Math.abs(x*cos+y*sin),angular=Math.abs(y*cos-x*sin)
    if(tangent?(radial>=gate||angular>=tangent):d>=gate)continue
    const adjusted=likelihood?-likelihood(radial,angular,p):
     (tangent?Math.hypot(radial,angular*gate/tangent):d)-weight*Math.min(p.snr||0,6)
    if(adjusted<score){winner=p;distance=d;score=adjusted}
   }
   return winner?[{...winner,slot:i,aim,error:distance/radius,...(likelihood?{response:-score}:{})}]:[]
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
 const controlAngles=[-12,-6,6,12]
 const supported=(rows,controls)=>rows.length>=7&&new Set(rows.map(p=>p.slot%5)).size===5&&
  oppositePairs(rows)>=2&&rows.length-Math.max(...controls)>=3
 // Register the compact inner ring from measured spots only. Translation,
 // azimuth and scale are locked before testing the separate outer ring.
 function compactHeldOut(evidence,{kv,L,scale,uncertainty}){
  if(!evidence)return null
  const lambda=wavelength(kv),project=g=>L*Math.tan(2*Math.asin(lambda*g/2))
  const nominal=project(Math.sqrt(3)/a)/scale,span=uncertainty/100
  const undersampled=Boolean(evidence.innerAperture)
  if(nominal<(undersampled?6:8)||nominal>21)return null
  const sampled=nominal<=10.5&&evidence.sampleAperture
  const {beam,reference,weak}=evidence
  const guides=undersampled?reference.concat(evidence.innerAperture(nominal)):reference
  const near=guides.filter(p=>Math.abs(Math.hypot(p.point[0]-beam[0],p.point[1]-beam[1])-nominal)<2.6+nominal*span)
  const minimum=undersampled?7:sampled?8:9
  if(near.length<minimum)return null
  const clampRadius=r=>Math.max(nominal/(1+span),Math.min(nominal/(1-span),r))
  let best
  for(const dy of [-.65,0,.65])for(const dx of [-.65,0,.65])for(const offset of span?[-span,0,span]:[0]){
   const origin=[beam[0]+dx,beam[1]+dy],radius=nominal/(1+offset)
   for(let angle=0;angle<36;angle+=.5){
    const rows=slots(near,origin,angle+18,radius,1.25,1.25)
    const score=rows.length+.4*oppositePairs(rows)-.6*rows.reduce((s,p)=>s+(p.error*radius)**2,0)
    if(!best||best.score<score)best={origin,radius,angle,rows,score}
   }
  }
  let {origin,radius,angle,rows}=best
  // Least-squares similarity fit with the calibration bounds applied to radius.
  for(let i=0;i<2&&rows.length>=Math.min(minimum,8);i++){
   let x=0,y=0,u=0,v=0
   for(const p of rows){
    const theta=(angle+18+36*p.slot)*rad
    x+=p.point[0];y+=p.point[1];u+=Math.cos(theta);v-=Math.sin(theta)
   }
   x/=rows.length;y/=rows.length;u/=rows.length;v/=rows.length
   let dot=0,cross=0,norm=0
   for(const p of rows){
    const theta=(angle+18+36*p.slot)*rad
    const du=Math.cos(theta)-u,dv=-Math.sin(theta)-v,dx=p.point[0]-x,dy=p.point[1]-y
    dot+=du*dx+dv*dy;cross+=du*dy-dv*dx;norm+=du*du+dv*dv
   }
   const turn=Math.atan2(-cross,dot),cos=Math.cos(turn),sin=Math.sin(turn)
   radius=clampRadius(Math.hypot(dot,cross)/norm)
   origin=[x-radius*(u*cos+v*sin),y-radius*(v*cos-u*sin)]
   angle+=Math.round(2*turn/rad)/2
   rows=slots(near,origin,angle+18,radius,1.22,1.22)
  }
  const pairs=oppositePairs(rows)
  const fullReference=rows.length>=9&&pairs>=4
  const partialReference=sampled&&(undersampled?rows.length>=7&&pairs>=2&&rows.length-pairs>=4:
   rows.length>=8&&pairs>=3&&rows.length-pairs===5)
  if((!fullReference&&!partialReference)||Math.hypot(origin[0]-beam[0],origin[1]-beam[1])>1.3||
     Math.sqrt(rows.reduce((sum,p)=>sum+(p.error*radius)**2,0)/rows.length)>.87)return null
  const fittedScale=project(Math.sqrt(3)/a)/radius,r=project(2/a)/fittedScale
  const radialFloor=(r+radius)/2-.1
  const outside=p=>!sampled||Math.hypot(p.point[0]-origin[0],p.point[1]-origin[1])>=radialFloor
  const candidates=weak.filter(p=>outside(p)&&rows.every(q=>Math.hypot(p.point[0]-q.point[0],p.point[1]-q.point[1])>1.55))
  // Limit tangential drift to about half the separation of the nearest
  // 6° control. Allow more radial displacement on a poorly sampled spot.
  const gate=Math.min(.95,r*Math.sin(3*rad)+.035)
  const measure=offset=>slots(candidates,origin,angle+offset,r,1.3,gate,.08)
  const confirmed=measure(0),controls=controlAngles.map(offset=>measure(offset).length)
  const bestFit={origin,fittedScale,angle,rows,offset:+(100*(fittedScale/scale-1)).toFixed(2)}
  if(!undersampled&&fullReference&&supported(confirmed,controls))return finish(bestFit,confirmed,controls,'compact')
  return sampled?sampledHeldOut(evidence,bestFit,r,candidates,outside):null
 }
 // A 6° shift is about one pixel at this radius. Use wider angular
 // controls and give them the same subpixel angular search as the target.
 function sampledHeldOut(evidence,best,radius,candidates,outside){
  const outer=evidence.sampleAperture(best.origin,radius,best.rows).filter(p=>outside(p)&&
   best.rows.every(q=>Math.hypot(p.point[0]-q.point[0],p.point[1]-q.point[1])>1.45))
  const peaks=candidates.concat(outer)
  const controls=[-16,-12,12,16]
  function trials(offset){
   const fits=[]
   for(let delta=-2;delta<=2;delta+=.5){
    const rows=slots(peaks,best.origin,best.angle+offset+delta,radius,1.35,.87,.08)
    const score=rows.length-.25*rows.reduce((s,p)=>s+(p.error*radius)**2,0)-.02*delta**2
    fits.push({rows,score,delta})
   }
   return fits
  }
  const rotated=controls.map(offset=>Math.max(...trials(offset).map(f=>f.rows.length)))
  const median=values=>{
   const sorted=values.sort((a,b)=>a-b),middle=(sorted.length-1)/2
   return (sorted[Math.floor(middle)]+sorted[Math.ceil(middle)])/2
  }
  const undersampled=Boolean(evidence.innerAperture)
  const agrees=rows=>{
   const offsets=rows.map(({point:[x,y]})=>Math.hypot(x-best.origin[0],y-best.origin[1])-radius)
   if(Math.abs(median(offsets.slice()))>.35)return false
   if(!undersampled)return true
   // A narrow radial core must cover all domains at small radii. Otherwise
   // shoulders of the inner ring can populate the wider search windows.
   const core=new Set(rows.filter((_,index)=>Math.abs(offsets[index])<=.60).map(p=>p.slot%5))
   return core.size===5&&rows.length+best.rows.length>=15&&median(offsets.map(Math.abs))<=.31&&
    median(rows.map(p=>p.error*radius))<=.47
  }
  const target=trials(0).sort((a,b)=>b.score-a.score).find(f=>supported(f.rows,rotated)&&agrees(f.rows))
  if(!target)return null
  return {...finish(best,target.rows,rotated,'sampled'),controlAngles:controls,outerAngleOffset:target.delta}
 }

 const reverseControls=[-16,-12,12,16]
 // Each spot contributes at most one unit. A strong but displaced maximum
 // counts less than an equally strong maximum on the expected ray.
 const footprintScore=(dr,dt,p)=>Math.exp(-.5*((dr/.58)**2+(dt/.57)**2))*(1-Math.exp(-(p.snr??4)/3))
 const ringScore=rows=>rows.reduce((sum,row)=>sum+row.response,0)
 const sectorCount=rows=>new Set(rows.map(p=>p.slot%5)).size
 function outerFirst(evidence,{kv,L,scale}){
  if(!evidence?.shiftedApertures)return null
  const lambda=wavelength(kv),radius=g=>L*Math.tan(2*Math.asin(lambda*g/2))/scale
  const inner=radius(Math.sqrt(3)/a),outer=radius(2/a)
  if(inner<6||inner>8.3)return null
  const {beam,weak}=evidence,reference=evidence.reference.concat(evidence.innerAperture(inner))
  const measure=(points,origin,angle,r)=>slots(points,origin,angle,r,1.28,.82,0,footprintScore)
  const complete=rows=>rows.length>=7&&sectorCount(rows)===5&&oppositePairs(rows)>=2
  const margin=(rows,controls)=>ringScore(rows)-Math.max(...controls.map(ringScore))
  const hypotheses=[]
  let strongest=0
  for(const dy of [-.3,0,.3])for(const dx of [-.3,0,.3]){
   const origin=[beam[0]+dx,beam[1]+dy],beamPenalty=.6*(dx*dx+dy*dy)
   const distance=point=>Math.hypot(point[0]-origin[0],point[1]-origin[1])
   const guides=reference.filter(p=>Math.abs(distance(p.point)-inner)<.4)
   const aperture=evidence.sampleAperture(origin,outer,guides).concat(evidence.shiftedApertures(origin,outer,guides))
   const candidates=weak.concat(aperture).filter(p=>distance(p.point)>(inner+outer)/2-.17&&!evidence.onStroke(p.point))
   for(let angle=0;angle<36;angle+=.5){
    const rows=measure(candidates,origin,angle,outer),score=ringScore(rows)-beamPenalty
    strongest=Math.max(strongest,score)
    if(score>=4.5&&complete(rows))hypotheses.push({origin,angle,candidates,score})
   }
  }
  for(const {origin,angle,candidates,score} of hypotheses.sort((a,b)=>b.score-a.score)){
   if(strongest-score>.65)break
   // Freeze the outer fit, then check the inner ring and rule out any
   // support coming from pixels shared by its bright spots and the outer ring.
   const rows=measure(reference,origin,angle+18,inner),pairs=oppositePairs(rows)
   if(rows.length<5||pairs<1||rows.length-pairs<4)continue
   const innerControls=reverseControls.map(offset=>measure(reference,origin,angle+18+offset,inner))
   if(ringScore(rows)<3.1||margin(rows,innerControls)<2.5)continue
   const separate=candidates.filter(p=>rows.every(q=>Math.hypot(p.point[0]-q.point[0],p.point[1]-q.point[1])>=1.65))
   const confirmed=measure(separate,origin,angle,outer)
   // At least one local maximum must be visible outside the apertures.
   if(!complete(confirmed)||ringScore(confirmed)<4.5||!confirmed.some(p=>p.detector==='compact'))continue
   const errors=confirmed.map(p=>Math.hypot(p.point[0]-origin[0],p.point[1]-origin[1])-outer)
   const median=values=>{
    const sorted=values.sort((a,b)=>a-b),mid=(sorted.length-1)/2
    return (sorted[Math.floor(mid)]+sorted[Math.ceil(mid)])/2
   }
   const radialBias=median(errors.slice())
   if(radialBias<-.14||radialBias>.35||median(errors.map(Math.abs))>.42||median(confirmed.map(p=>p.error*outer))>.55)continue
   const rotated=reverseControls.map(offset=>measure(separate,origin,angle+offset,outer))
   const unfiltered=reverseControls.map(offset=>measure(candidates,origin,angle+offset,outer))
   const outerMargin=margin(confirmed,unfiltered),innerMargin=margin(rows,innerControls)
   if(margin(confirmed,rotated)<3.2||outerMargin<2.9)continue
   return {...finish({origin,angle,rows,fittedScale:scale,offset:0},confirmed,rotated.map(r=>r.length),'reverse'),
    controlAngles:reverseControls,outerMargin,innerMargin}
  }
  return null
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
  const peakMatches=slots(candidates,origin,angle,r,gate)
  let confirmed=peakMatches,controls=controlAngles.map(offset=>slots(candidates,origin,angle+offset,r,gate).length)
  let detector='peak'
  if(!supported(confirmed,controls)){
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
   confirmed=match(0);controls=controlAngles.map(offset=>match(offset).length)
   if(!supported(confirmed,controls)||confirmed.length-Math.max(...controls)<4)return null
   detector='aperture'
  }
  return finish(best,confirmed,controls,detector)
 }
 function finish(best,confirmed,controls,detector){
  const {origin,angle}=best
  function assignments(row,family){
   const target=(angle+(family==='111'?18:0)+36*row.slot)*rad
   const matches=[]
   for(let domain=0;domain<5;domain++)for(const q of reflections.filter(q=>q.family===family)){
    const direction=(angle+72*domain)*rad+q.angle
    if(Math.cos(target-direction)>Math.cos(1.1*rad))matches.push({...q,domain})
   }
   return matches
  }
  const reverse=detector==='reverse',innerEvidence=reverse?'held_out':'reference',outerEvidence=reverse?'geometry':'held_out'
  const rows=best.rows.map(row=>({...row,assignments:assignments(row,'111'),evidence:innerEvidence}))
   .concat(confirmed.map(row=>({...row,assignments:assignments(row,'200'),evidence:outerEvidence})))
   .sort((a,b)=>a.evidence===b.evidence?a.slot-b.slot:a.evidence===innerEvidence?-1:1)
   .map((row,id)=>({...row,id}))
  const domains=Array.from({length:5},(_,i)=>({
   id:i+1,angle:angle+72*i,
   axial:rows.filter(r=>r.assignments.some(a=>a.domain===i&&a.family==='200')).length,
   offAxis:rows.filter(r=>r.assignments.some(a=>a.domain===i&&a.family==='111')).length
  }))
  return {...best,rows,domains,status:'indexed',supported:5,pairs:oppositePairs(confirmed),verification:reverse?'inner_held_out':'held_out',detector,controls}
 }
 function index(points,{kv,L,scale,tolerance,uncertainty=0,reserve=[],weak=[],cyclic,verifyWeak=false}){
  const compactSpots=verifyWeak&&cyclic?.compactSpots
  if((points.length<5&&!compactSpots)||![kv,L,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)||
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
  let [cx,cy]=points[0]||[],obs
  const origins=points.length?[points[0]]:[]
  for(const p of cyclic?.centers||[]){
   if(origins.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>2))origins.push(p)
  }
  if(verifyWeak){
   const params={kv,L,scale,uncertainty}
   return heldOut(origins,reference,cyclic?.faint,cyclic?.aperture,params)||compactHeldOut(compactSpots,params)||
    outerFirst(compactSpots,params)||{status:points.length<5&&!compactSpots?.innerAperture?'insufficient':'unresolved'}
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
