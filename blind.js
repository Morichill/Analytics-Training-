const BlindTEM=(()=>{
 const C=typeof module==='undefined'?Crystal:require('./crystal')
 const Twin=typeof module==='undefined'?AuTwin:require('./au-twin')
 const {wavelength,phases}=typeof module==='undefined'?crystalGeometry:require('./physics')
 function cameraScale(g,pixels,kv,L){
  const angle=2*Math.asin(g*wavelength(kv)/2)
  return g>0&&pixels>0&&angle<Math.PI/2?L*Math.tan(angle)/pixels:NaN
 }
 function directions(points,ids){
  const [cx,cy]=points[0],axes=[]
  for(const id of ids){
   const [x,y]=points[id+1],dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy)
   if(!r)continue
   const u=dx/r,v=dy/r
   if(axes.every(([a,b])=>Math.abs(a*v-b*u)>.085))axes.push([u,v])
  }
  return axes.length
 }
 function search(points,{kv,L,scale,tolerance,uncertainty=0,automatic=false,reserve=[],weak=[],phase=null}){
  const empty=status=>({status,candidates:[],plausible:[],observed:Math.max(0,points.length-1)})
  if(![kv,L,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)||
     !Number.isFinite(uncertainty)||uncertainty<0||uncertainty>10||tolerance>10||
     (phase&&!Object.hasOwn(phases,phase))||points.some(p=>p.length!==2||!p.every(Number.isFinite)))return empty('invalid')
  if(points.length<5||directions(points,points.slice(1).map((_,i)=>i))<3)return empty('insufficient')
  const observed=points.length-1
  const fractions=automatic?[0,-1,1,-.5,.5,-.25,.25,-.75,.75]:[0,-1,1,-.5,.5]
  const offsets=uncertainty?fractions.map(fraction=>uncertainty*fraction):[0]
  const compare=(a,b)=>b.count-a.count||(Math.abs(a.error-b.error)>1e-8?a.error-b.error:Math.abs(a.offset)-Math.abs(b.offset))
  const bestByPhase=new Map()
  for(const offset of offsets){
   const fittedScale=scale*(1+offset/100)
   for(const hit of C.index(points,kv,L,fittedScale,tolerance,phase,true,true)){
    if(hit.count<4)continue
    const n=directions(points,hit.rows.map(r=>r.id))
    if(n<3)continue
    const candidate={...hit,offset,fittedScale,directions:n}
    const previous=bestByPhase.get(hit.name)
    if(!previous||compare(candidate,previous)<0)bestByPhase.set(hit.name,candidate)
   }
  }
  const candidates=[...bestByPhase.values()].sort(compare)
  const best=candidates[0],minimum=Math.max(4,Math.ceil(observed*.65))
  if(!best||best.count<minimum)return {status:'unresolved',candidates,plausible:[],observed}
  const rmsMargin=Math.min(1.25,Math.max(.15,tolerance*.3))
  const plausible=candidates.filter(hit=>hit.count>=minimum&&
    best.count-hit.count<=(best.count>=8?1:0)&&hit.error<=best.error+rmsMargin)
  const gold=plausible.find(hit=>hit.name==='Au')
  if(gold)gold.twin=Twin.index(points,gold,{kv,L,tolerance,reserve,weak})
  return {status:plausible.length>1?'ambiguous':'leading',candidates,plausible,observed}
 }
 return {search,cameraScale}
})()
if(typeof module!=='undefined')module.exports=BlindTEM
