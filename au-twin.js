/* Kinematic indexing by the coherent FCC twin orientation relationship. */
const AuTwin=(()=>{
 const {phases,allowed,wavelength}=typeof module==='object'?require('./physics'):crystalGeometry
 const normals=[[1,1,1],[1,1,-1],[1,-1,1],[-1,1,1]]
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
 const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3])
 const norm=a=>Math.hypot(...a)
 const unit=a=>a.map(x=>x/norm(a))
 const hkl=row=>row.hkl.split(' ').map(Number)
 function mirror(v,n){
  const component=2*dot(v,n)/3
  return v.map((x,i)=>x-component*n[i])
 }
 function reduced(a){
  const gcd=(x,y)=>y?gcd(y,x%y):Math.abs(x)
  const d=a.reduce(gcd)
  return a.map(x=>x/d||0)
 }
 const unsigned=indices=>reduced(indices.map(x=>indices.find(Boolean)<0?-x:x)).join(' ')
 function fitFrame(observed,fit){
  const e=unit(hkl(fit.rows[0])),f=unit(cross(fit.axis,e))
  let best
  // The axis sign is arbitrary; pick the handedness and camera-plane angle
  // supported by all main-zone observations.
  for(const sign of [-1,1]){
   let sin=0,cos=0
   for(const row of fit.rows){
    const indices=unit(hkl(row)),{x,y,g}=observed[row.id]
    const u=dot(indices,e),v=sign*dot(indices,f)
    sin+=(u*y-v*x)/g;cos+=(u*x+v*y)/g
   }
   const score=Math.hypot(sin,cos),angle=Math.atan2(sin,cos)
   if(!best||score>best.score){
    const c=Math.cos(angle),s=Math.sin(angle)
    best={score,convert:({x,y})=>e.map((v,i)=>v*(x*c+y*s)+sign*f[i]*(y*c-x*s))}
   }
  }
  return best
 }
 const independent=(a,b)=>Math.abs(dot(unit(a),unit(b)))<Math.cos(15*Math.PI/180)
 const distinct=rows=>rows.reduce((basis,row)=>basis.every(r=>independent(r.indices,row.indices))?[...basis,row]:basis,[])
 function simultaneous(variants){
  const choices=[]
  const separate=(a,b)=>a.id!==b.id&&norm(a.point.map((v,i)=>v-b.point[i]))>=2
  for(let mask=1;mask<2**variants.length;mask++){
   const group=variants.filter((_,i)=>mask&(1<<i))
   if(group.length<2)continue
   const domains=group.map((variant,i)=>{
    const own=variant.rows.filter(row=>group.every(other=>other===variant||other.rows.every(r=>separate(row,r))))
    return {...variant,domain:i+1,own}
   })
   if(domains.some(v=>v.own.length<3||distinct(v.own).length<2))continue
   const count=domains.reduce((sum,v)=>sum+v.own.length,0)
   const error=100*Math.sqrt(domains.reduce((sum,v)=>sum+v.own.reduce((s,r)=>s+r.err*r.err,0),0)/count)
   choices.push({domains,count,error})
  }
  choices.sort((a,b)=>b.domains.length-a.domains.length||b.count-a.count||a.error-b.error)
  if(choices[1]&&choices[1].domains.length===choices[0].domains.length&&choices[1].count===choices[0].count&&
     choices[1].error-choices[0].error<.35)return null
  return choices[0]
 }
 function index(points,fit,{kv,tolerance,L,reserve=[],weak=[]}){
  if(fit?.name!=='Au'||fit.count<4||points.length+reserve.length-fit.count<3)return {status:'insufficient',variants:[]}
  const [a,type]=phases.Au,lambda=wavelength(kv),[cx,cy]=points[0],tol=Math.min(tolerance+2.5,6)/100
  const measure=([x,y],id)=>{
   const dx=x-cx,dy=cy-y,r=Math.hypot(dx,dy)
   const g=2*Math.sin(Math.atan(r*fit.fittedScale/L)/2)/lambda
   return {id,x:r?dx*g/r:0,y:r?dy*g/r:0,g,point:[x,y],reserve:id>=points.length-1}
  }
  const observed=points.slice(1).concat(reserve).map(measure)
  const validation=weak.map((point,i)=>measure(point,observed.length+i))
  const frame=fitFrame(observed,fit),main=new Map(fit.rows.map(row=>[row.id,hkl(row)]))
  function nearest(vector,axis,g,limit=tol){
   const indices=vector.map(x=>Math.round(x*a))
   if(!g||!indices.some(Boolean)||indices.some(x=>Math.abs(x)>10)||
      dot(indices,axis)||!allowed(type,...indices))return null
   const err=norm(vector.map((x,i)=>x-indices[i]/a))/g
   return err<=limit?{indices,err}:null
  }
  const variants=[]
  for(const normal of normals){
   const axis=reduced(fit.axis.map((v,i)=>3*v-2*dot(fit.axis,normal)*normal[i]))
   const exclusive=new Map(),shared=[]
   for(const o of observed){
    const matrix=frame.convert(o),match=nearest(mirror(matrix,normal),axis,o.g)
    if(!match)continue
    const row={...match,id:o.id,hkl:match.indices.join(' '),d:1/o.g,point:o.point,reserve:o.reserve}
    const parent=main.get(o.id)
    if(parent){
     const predicted=mirror(match.indices,normal)
     if(norm(predicted.map((v,i)=>v-parent[i]))<1e-8)shared.push(row)
    }else if((!o.reserve||Math.max(...match.indices.map(Math.abs))<=2)&&!nearest(matrix,fit.axis,o.g)){
     const previous=exclusive.get(row.hkl)
     if(!previous||previous.reserve&&!row.reserve||previous.reserve===row.reserve&&row.err<previous.err)exclusive.set(row.hkl,row)
    }
   }
   const observedDirections=new Set([...exclusive.values()].filter(r=>!r.reserve).map(r=>unsigned(r.indices)))
   const inverse=row=>row.indices.map(x=>-x).join(' ')
   const rows=[...exclusive.values()].filter(r=>!r.reserve||!observedDirections.has(unsigned(r.indices))||
    exclusive.get(inverse(r))&&!exclusive.get(inverse(r)).reserve)
   const opposite=rows.some(row=>rows.some(r=>r.hkl===inverse(row)))
   const seedDirections=distinct(rows).length
   // An opposite pair supports one direction. Require overlap with the matrix
   // pattern in this case, and report it separately from independent evidence.
   if(rows.length<2||seedDirections<2&&!(opposite&&shared.length)||rows.every(r=>r.reserve)&&!(opposite&&shared.length))continue
   if(seedDirections===1&&opposite&&shared.length){
    // Search a held-out direction using only filled maxima measured from the
    // image. The center, calibration and orientation are fixed by prior data.
    const limit=Math.min(.022,tol*.55),seed=rows[0].indices
    const alternatives=[]
    for(const o of validation){
     const matrix=frame.convert(o),match=nearest(mirror(matrix,normal),axis,o.g,limit)
     if(!match||Math.max(...match.indices.map(Math.abs))>4||!independent(seed,match.indices)||
        nearest(matrix,fit.axis,o.g)||rows.some(row=>norm(row.point.map((v,i)=>v-o.point[i]))<2))continue
     alternatives.push({...match,id:o.id,hkl:match.indices.join(' '),d:1/o.g,point:o.point,reserve:true,heldOut:true})
    }
    alternatives.sort((a,b)=>a.err-b.err)
    if(alternatives.length)rows.push(alternatives[0])
   }
   const basis=distinct(rows),directions=basis.length
   const angle=directions>1?Math.acos(Math.min(1,Math.abs(dot(unit(basis[0].indices),unit(basis[1].indices)))))*180/Math.PI:0
   const error=100*Math.sqrt(rows.reduce((sum,r)=>sum+r.err*r.err,0)/rows.length)
   variants.push({normal,axis,rows,shared,directions,angle,error})
  }
  variants.sort((a,b)=>b.rows.length-a.rows.length||a.error-b.error)
  if(!variants.length)return {status:'unresolved',variants}
  const joint=simultaneous(variants)
  if(joint)return {status:'multiple',...joint,best:variants[0],variants,tolerance:tol*100}
  const best=variants[0]
  const ties=variants.filter(v=>v.rows.length===best.rows.length&&v.error-best.error<.35)
  return {status:ties.length>1?'ambiguous':best.directions<2?'pair':'indexed',best,variants:ties,tolerance:tol*100}
 }
 return {index}
})()
if(typeof module!=='undefined')module.exports=AuTwin
