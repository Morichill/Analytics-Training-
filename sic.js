/* Ideal SiC structures. Geometry in Å; reciprocal coordinates in Å⁻¹. */
const SiC=(()=>{
 const lateral={A:[0,0],B:[1/3,2/3],C:[2/3,1/3]}
 const fcc=[[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]]
 const cubicAtoms=fcc.flatMap(p=>[[...p,14],[...p.map(x=>x+.25),6]])
 function hexAtoms(stacking){
  return Array.from(stacking).flatMap((layer,i)=>{
   const [x,y]=lateral[layer]
   return [[x,y,i/stacking.length,14],[x,y,(i+.75)/stacking.length,6]]
  })
 }
 const cells={
  '3C':{a:4.3596,stacking:'ABC',stackAxis:'[111]',atoms:cubicAtoms},
  '4H':{a:3.073,c:10.053,stacking:'ABAC',stackAxis:'[0001]',atoms:hexAtoms('ABAC')},
  '6H':{a:3.073,c:15.117,stacking:'ABCACB',stackAxis:'[0001]',atoms:hexAtoms('ABCACB')}
 }
 function reciprocalLength(cell,[h,k,l]){
  const {a,c}=cell
  return c?Math.sqrt(4*(h*h+h*k+k*k)/(3*a*a)+(l/c)**2):Math.hypot(h,k,l)/a
 }
 function intensity(cell,[h,k,l]){
  let real=0,imag=0
  for(const [x,y,z,weight] of cell.atoms){
   const phase=2*Math.PI*(h*x+k*y+l*z)
   real+=weight*Math.cos(phase)
   imag+=weight*Math.sin(phase)
  }
  return real*real+imag*imag
 }
 function reflections(cell,maxG,visit){
  const hk=Math.ceil(maxG*cell.a),lMax=Math.ceil(maxG*(cell.c||cell.a))
  for(let h=-hk;h<=hk;h++)for(let k=-hk;k<=hk;k++)for(let l=-lMax;l<=lMax;l++){
   const hkl=[h,k,l],g=reciprocalLength(cell,hkl)
   if(!g||g>maxG+1e-10)continue
   const power=intensity(cell,hkl)
   if(power>1e-8)visit(hkl,g,power)
  }
 }
 function powder(name,wavelength,min=20,max=90){
  const cell=cells[name]
  const bound=2*Math.sin(max*Math.PI/360)/wavelength,groups=new Map()
  reflections(cell,bound,(hkl,g,power)=>{
   const angle=360*Math.asin(wavelength*g/2)/Math.PI
   if(angle<min||angle>max)return
   const key=g.toFixed(8)
   if(!groups.has(key))groups.set(key,{angle,d:1/g,power:0,indices:[],multiplicity:0})
   const row=groups.get(key)
   row.power+=power;row.multiplicity++
   if(hkl.every(n=>n>=0))row.indices.push(hkl)
   if(!row.representative)row.representative=hkl
  })
  const rows=[...groups.values()].sort((a,b)=>a.angle-b.angle)
  const peak=Math.max(1,...rows.map(row=>row.power))
  for(const row of rows){
   row.relative=row.power/peak*100
   if(!row.indices.length)row.indices=[row.representative]
  }
  return rows
 }
 function pattern(name,view,radius=.85){
  const cell=cells[name],points=[]
  reflections(cell,radius,([h,k,l],g,power)=>{
   let x,y
   if(view==='edge'){
    if(cell.c){
     if(k!==0)return
     x=2*h/(Math.sqrt(3)*cell.a);y=l/cell.c
    }else{
     if(h!==k)return
     x=(h+k-2*l)/(Math.sqrt(6)*cell.a);y=(h+k+l)/(Math.sqrt(3)*cell.a)
    }
   }else if(cell.c){
    if(l!==0)return
    x=h/cell.a;y=(h+2*k)/(Math.sqrt(3)*cell.a)
   }else{
    if(h+k+l!==0)return
    x=(h-k)/(Math.SQRT2*cell.a);y=(h+k-2*l)/(Math.sqrt(6)*cell.a)
   }
   points.push({hkl:[h,k,l],x,y,g,power})
  })
  return points
 }
 // Feasible 1-to-1 ordered matches. Maximize matches, then minimize squared error.
 function match(observed,calculated,tolerance){
  const a=observed.slice().sort((x,y)=>x-y),b=calculated.map(row=>row.angle)
  const empty={count:0,square:0,pairs:[]}
  let previous=Array(b.length+1).fill(empty)
  function best(left,right){
   return left.count>right.count||(left.count===right.count&&left.square<=right.square)?left:right
  }
  for(const angle of a){
   const current=[empty]
   for(let j=1;j<=b.length;j++){
    const delta=angle-b[j-1]
    let entry=best(previous[j],current[j-1])
    if(Math.abs(delta)<=tolerance){
     const choice=previous[j-1]
     entry=best(entry,{count:choice.count+1,square:choice.square+delta**2,pairs:[...choice.pairs,[angle,calculated[j-1]]]})
    }
    current.push(entry)
   }
   previous=current
  }
  const result=previous[b.length]
  return {...result,rms:result.count?Math.sqrt(result.square/result.count):null}
 }
 return {cells,reciprocalLength,intensity,powder,pattern,match}
})()
if(typeof module==='object')module.exports=SiC
