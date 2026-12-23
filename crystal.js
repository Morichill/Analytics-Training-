/* Kinematic indexing in the plane normal to a zone. Pixel y increases downward. */
const Crystal=(()=>{
 const {phases,allowed,reciprocal,wavelength}=typeof module==='object'?require('./physics.js'):globalThis.crystalGeometry
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const norm=a=>Math.hypot(...a)
 const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a)
 function zone(a,b){
  const c=a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3])
  const d=c.reduce(gcd)
  return d?c.map(x=>x/d):null
 }
 function spots({width:w,height:h,data},fraction,params=null,alternatives=[]){
  const N=w*h,gray=new Uint8Array(N),hist=new Uint32Array(256)
  for(let i=0;i<N;i++){
   let j=i*4
   gray[i]=Math.round((data[j]+data[j+1]+data[j+2])/3*data[j+3]/255)
   hist[gray[i]]++
  }
  let m=0,n=hist[0]
  while(n<N/2)n+=hist[++m]
  let dark=m>128,range=dark?m:255-m,cut=Math.max(8,range*fraction)
  for(let i=0;i<N;i++)gray[i]=Number((dark?m-gray[i]:gray[i]-m)>cut)
  const points=[],stack=[]
  for(let i=0;i<N;i++){
   if(!gray[i])continue
   let x=0,y=0,size=0,x0=w,x1=0,y0=h,y1=0
   stack.push(i);gray[i]=0
   while(stack.length){
    let u=stack.pop(),a=u%w,b=Math.floor(u/w)
    x+=a;y+=b;size++
    x0=Math.min(a,x0);x1=Math.max(a,x1);y0=Math.min(b,y0);y1=Math.max(b,y1)
    for(let v of [u-1,u+1,u-w,u+w]){
     if(gray[v]&&Math.abs(v%w-a)<=1){gray[v]=0;stack.push(v)}
    }
   }
   let ratio=(x1-x0+1)/(y1-y0+1)
   if(size>=4&&size<N*.015&&ratio>.38&&ratio<2.6&&size>.24*(x1-x0+1)*(y1-y0+1))
    {
     const mid=4*(Math.floor(x/size)+Math.floor(y/size)*w)
     const value=(data[mid]+data[mid+1]+data[mid+2])/3
     points.push({x:x/size+.5,y:y/size+.5,size,width:x1-x0+1,height:y1-y0+1,
      hollow:ratio>.48&&ratio<.95&&(dark?m-value:value-m)<cut*.6})
    }
  }
  // A published diffraction inset can carry a four-index "0000" next
  // to the direct beam. Look for four equally spaced hollow glyphs and
  // a compact neighbouring spot. Do not rely on a filename or coordinates.
  let annotated=null
  const glyphs=points.filter(p=>p.hollow).sort((a,b)=>a.x-b.x).slice(0,200)
  for(const first of glyphs){
   const line=glyphs.filter(p=>p.x>=first.x&&Math.abs(p.y-first.y)<first.height*.12&&
    Math.abs(p.height/first.height-1)<.12&&Math.abs(p.width/first.width-1)<.17)
   const pitch=line[1]?.x-first.x
   if(line.length!==4||pitch<first.width||pitch>first.width*1.55||
    line.some((p,i)=>Math.abs(p.x-first.x-i*pitch)>pitch*.16))continue
   const nearby=points.filter(p=>!p.hollow&&p.width<first.width&&p.height<first.height&&
    Math.abs(p.y-first.y)<first.height*.32&&
    Math.min(Math.abs(p.x-first.x+pitch*.8),Math.abs(p.x-line[3].x-pitch*.8))<pitch*.36)
   if(nearby.length===1){annotated=nearby[0];break}
  }
  // Opposite reflections vote for their midpoint, even with a beam stop.
  let list=points.filter(p=>!annotated||!p.hollow).sort((a,b)=>b.size-a.size).slice(0,100),bins=new Map()
  if(list.length<3)return []
  let step=Math.max(3,Math.min(w,h)*.006)
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   let x=(list[i].x+list[j].x)/2,y=(list[i].y+list[j].y)/2
   for(let a=0;a<2;a++)for(let b=0;b<2;b++){
    let key=[a,b,Math.floor(x/step+a/2),Math.floor(y/step+b/2)].join()
    let bin=bins.get(key)||{x:0,y:0,n:0}
    bin.x+=x;bin.y+=y;bin.n++;bins.set(key,bin)
   }
  }
  let best=[...bins.values()].sort((a,b)=>b.n-a.n)[0]
  let cx=best.n>=2?best.x/best.n:list[0].x,cy=best.n>=2?best.y/best.n:list[0].y
  if(annotated){cx=annotated.x;cy=annotated.y}
  const dist=p=>Math.hypot(p.x-cx,p.y-cy)
  const build=()=>[[cx,cy],...list.filter(p=>dist(p)>step).sort((a,b)=>dist(a)-dist(b)).map(p=>[p.x,p.y])]
  let initial=build()
  if(!params?.[4]||initial.length<5)return initial
  // With a known cell, compare inversion centres and candidate direct beams.
  // Never use saved marker positions to select a centre.
  const middle=p=>Math.hypot(p.x-w/2,p.y-h/2)/Math.min(w,h)
  const candidates=[{x:cx,y:cy},...list.slice().sort((a,b)=>middle(a)-middle(b)).slice(0,9),
   ...[...bins.values()].filter(b=>b.n>=2).sort((a,b)=>b.n-a.n).slice(0,18).map(b=>({x:b.x/b.n,y:b.y/b.n}))]
  let seen=[],scored=[]
  for(const candidate of candidates){
   if(seen.some(p=>Math.hypot(candidate.x-p.x,candidate.y-p.y)<step*.6))continue
   seen.push(candidate)
   cx=candidate.x;cy=candidate.y
   const positions=build(),hit=index(positions,...params,true)[0]
   if(!hit||hit.count<4)continue
   const keys=new Set(hit.rows.map(row=>row.hkl))
   const paired=hit.rows.filter(row=>keys.has(row.hkl.split(' ').map(x=>-x).join(' '))).length
   const labelSupport=annotated&&dist(annotated)<step?paired:0
   const merit=(hit.count+paired+labelSupport)/(1+(hit.error/params[3])**2)-middle(candidate)
   scored.push({positions,merit})
  }
  for(const {positions} of scored.sort((a,b)=>b.merit-a.merit)){
   const [x,y]=positions[0]
   if(!alternatives.some(p=>Math.hypot(p[0][0]-x,p[0][1]-y)<step*2))alternatives.push(positions)
   if(alternatives.length===4)break
  }
  return alternatives[0]||initial
 }
 function index(points,kv,L,scale,tolerance,selection=null,robust=false,blind=false){
  if(points.length<3||![kv,L,scale,tolerance].every(x=>Number.isFinite(x)&&x>0)||tolerance>10)return []
  let [cx,cy]=points[0],lambda=wavelength(kv),tol=tolerance/100
  const obs=points.slice(1).map(([x,y],id)=>{
   let dx=x-cx,dy=cy-y,r=Math.hypot(dx,dy)
   let g=2*Math.sin(Math.atan(r*scale/L)/2)/lambda
   return {id,g,x:dx/r,y:dy/r}
  }).filter(p=>p.g>0).sort((a,b)=>a.g-b.g)
  let result=[]
  for(const name of selection?[selection]:Object.keys(phases)){
   const cell=phases[name],[a,type,c]=cell,hex=type==='H'
   let anchors=blind?obs:obs.filter((p,i)=>!obs.slice(0,i).some(q=>Math.abs(p.x*q.y-p.y*q.x)<.035)).slice(0,robust&&selection?18:5)
   if(anchors.length<2)continue
   let possible=anchors.map(()=>[]),maxG=Math.max(...anchors.map(p=>p.g))/(1-tol)
   let limit=Math.min(10,Math.ceil(maxG*Math.max(a,c||0)))
   for(let h=-limit;h<=limit;h++)for(let k=-limit;k<=limit;k++)for(let l=-limit;l<=limit;l++){
    if(!allowed(type,h,k,l))continue
    let vector=reciprocal(cell,h,k,l),g=norm(vector)
    if(!g||g>maxG)continue
    for(let i=0;i<anchors.length;i++)if(Math.abs(g-anchors[i].g)<=tol*g)
     possible[i].push({indices:[h,k,l],vector,g,canonical:h>=k&&k>=0&&l>=0&&(hex||k>=l)})
   }
   if(blind){
    const directions=[]
    const eligible=anchors.flatMap((p,i)=>{
     if(!possible[i].length||directions.some(q=>Math.abs(p.x*q.y-p.y*q.x)<.035))return []
     directions.push(p)
     return [{point:p,reflections:possible[i]}]
    }).slice(0,18)
    anchors=eligible.map(a=>a.point);possible=eligible.map(a=>a.reflections)
   }
   let best=null,attempts=0
   pairs:for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
    let p=anchors[i],q=anchors[j],cos=p.x*q.x+p.y*q.y,sin=p.x*q.y-p.y*q.x
    if(Math.abs(sin)<.2)continue
    for(let A of possible[i]){
     if(!A.canonical)continue
     for(let B of possible[j]){
      const angle=dot(A.vector,B.vector)/(A.g*B.g)
      if(Math.abs(angle-cos)>2*tol*Math.abs(sin))continue
      const axis=zone(A.indices,B.indices)
      if(!axis)continue
      if(++attempts>2000)break pairs
      const e=A.vector.map(x=>x/A.g)
      const f=B.vector.map((v,k)=>(v/B.g-angle*e[k])*Math.sign(sin)/Math.sqrt(1-angle*angle))
      const used=new Map()
      for(let o of obs){
       let u=o.g*(o.x*p.x+o.y*p.y),v=o.g*(o.y*p.x-o.x*p.y)
       const g=e.map((x,k)=>x*u+f[k]*v)
       let h=Math.round(g[0]*a),k=Math.round(hex?(Math.sqrt(3)*g[1]-g[0])*a/2:g[1]*a),l=Math.round(g[2]*(c||a))
       if(Math.max(Math.abs(h),Math.abs(k),Math.abs(l))>10||!allowed(type,h,k,l)||dot(axis,[h,k,l]))continue
       const ref=reciprocal(cell,h,k,l),err=norm(g.map((x,k)=>x-ref[k]))/o.g
       if(err>tol)continue
       const key=[h,k,l].join(' ')
       if(!used.has(key)||used.get(key).err>err)used.set(key,{hkl:key,err,id:o.id,d:1/o.g})
      }
      const rows=[...used.values()],count=rows.length
      if(!rows.some(r=>r.id===p.id)||!rows.some(r=>r.id===q.id))continue
      const error=100*Math.sqrt(rows.reduce((s,r)=>s+r.err*r.err,0)/count)
      if(!best||count>best.count||count===best.count&&error<best.error-1e-8)
       best={name,count,error,rows,axis}
      if(count===obs.length&&error<.03)break pairs
     }
    }
   }
   if(best)result.push(best)
  }
  return result.sort((a,b)=>b.count-a.count||a.error-b.error)
 }
 function millerBravais([u,v,w]){
  const axis=[2*u-v,2*v-u,-u-v,3*w],factor=axis.reduce(gcd)
  return factor?axis.map(x=>x/factor||0):null
 }
 function bounds(d,kv,percent){
  if(!(percent>=0&&percent<100))return null
  const lambda=wavelength(kv),r=Math.tan(2*Math.asin(lambda/(2*d)))
  return [1+percent/100,1-percent/100].map(f=>lambda/(2*Math.sin(Math.atan(r*f)/2)))
 }
 return {index,spots,zone,millerBravais,bounds}
})()
if(typeof module!=='undefined')module.exports=Crystal
