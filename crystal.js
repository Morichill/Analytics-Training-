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
 function spots({width:w,height:h,data},fraction){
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
    points.push({x:x/size+.5,y:y/size+.5,size})
  }
  // Opposite reflections vote for their midpoint, even with a beam stop.
  let list=points.sort((a,b)=>b.size-a.size).slice(0,100),bins=new Map()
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
  const dist=p=>Math.hypot(p.x-cx,p.y-cy)
  return [[cx,cy],...list.filter(p=>dist(p)>step).sort((a,b)=>dist(a)-dist(b)).map(p=>[p.x,p.y])]
 }
 function index(points,kv,L,scale,tolerance,selection=null){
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
   let anchors=obs.filter((p,i)=>!obs.slice(0,i).some(q=>Math.abs(p.x*q.y-p.y*q.x)<.035)).slice(0,5)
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
 return {index,spots,zone}
})()
if(typeof module!=='undefined')module.exports=Crystal
