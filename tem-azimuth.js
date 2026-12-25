/* Area-preserving elliptical correction, supported by separate diffraction rings. */
const TEMAzimuth=(()=>{
 const R=typeof module==='undefined'?Rings:require('./rings')
 const detect=typeof module==='undefined'?detectPattern:require('./detect')
 const tau=2*Math.PI
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)]
 function contrast(raster){
  const {width:w,height:h,data}=raster
  const samples=Array.from({length:225},(_,i)=>{
   const x=Math.floor((i%15+.5)*w/15),y=Math.floor((Math.floor(i/15)+.5)*h/15)
   const k=4*(y*w+x)
   return (data[k]+data[k+1]+data[k+2])/3
  })
  return median(samples)>140
 }

 function beamCandidate({width:w,height:h,data},dark){
  let best=-Infinity,center=[w/2,h/2]
  const sign=dark?-1:1,step=Math.max(1,Math.floor(Math.min(w,h)/400))
  for(let y=Math.ceil(.25*h);y<.75*h;y+=step)for(let x=Math.ceil(.25*w);x<.75*w;x+=step){
   let sum=0
   for(let dy=-2;dy<=2;dy+=2)for(let dx=-2;dx<=2;dx+=2){
    const i=4*((y+dy)*w+x+dx)
    sum+=sign*(data[i]+data[i+1]+data[i+2])*data[i+3]/255
   }
   const score=sum-450*Math.hypot((x-w/2)/w,(y-h/2)/h)
   if(score>best){best=score;center=[x,y]}
  }
  const [u,v]=center
  const half=Math.max(6,Math.round(Math.min(w,h)*.025)),samples=[]
  for(let y=v-half;y<=v+half;y++)for(let x=u-half;x<=u+half;x++){
   const i=4*(y*w+x)
   samples.push([x,y,data[i+3]?sign*(data[i]+data[i+1]+data[i+2]):0])
  }
  const floor=Math.min(...samples.map(row=>row[2]))
  const weight=samples.reduce((sum,row)=>sum+row[2]-floor,0)
  return weight?[0,1].map(i=>samples.reduce((sum,row)=>sum+row[i]*(row[2]-floor),0)/weight):center
 }

 function coverage(points,center){
  const directions=points.map(([x,y])=>(Math.atan2(y-center[1],x-center[0])+tau)%tau).sort((a,b)=>a-b)
  const sectors=new Set(directions.map(angle=>Math.floor(12*angle/tau)))
  if(sectors.size<8)return 0
  const gaps=directions.slice(1).map((v,i)=>v-directions[i])
  return Math.max(directions[0]+tau-directions.at(-1),...gaps)<=tau/3?sectors.size:0
 }
 const shape=fit=>[fit.distortion*Math.cos(2*fit.angle),fit.distortion*Math.sin(2*fit.angle)]

 function measureRings(raster,center,marks,dark){
  const size=Math.min(raster.width,raster.height)
  return marks.slice(1).filter(point=>distance(center,point)>=Math.max(14,.05*size)).flatMap(point=>{
   const radius=distance(center,point),band=Math.max(4,Math.min(28,radius*.048))
   const fit=R.fit(R.trace(raster,center,radius,band,dark,4),center)
   if(!fit||fit.used.length<18||fit.distortion>12||fit.after>Math.max(.7,.009*radius)||
    distance(fit.center,center)>Math.max(3,radius*.027))return []
   const sectors=coverage(fit.used,fit.center)
   return sectors?[{...fit,band,sectors,shape:shape(fit)}]:[]
  }).sort((a,b)=>b.sectors-a.sectors||b.used.length-a.used.length)
 }

 function match(fit,candidate){
  return Math.abs(fit.radius-candidate.radius)>Math.max(6,.075*Math.max(fit.radius,candidate.radius))&&
   distance(fit.center,candidate.center)<=Math.max(1.6,.01*Math.min(fit.radius,candidate.radius))&&
   distance(fit.shape,candidate.shape)<=Math.max(.48,.36*fit.distortion)
 }

 function assess(raster){
  const {width:w,height:h,data}=raster
  if(Math.min(w,h)<40||data.length!==4*w*h)return {status:'insufficient'}
  const backgroundDark=contrast(raster),primary=detect(raster,false,.07)
  const groups=[]
  for(const dark of [backgroundDark,!backgroundDark]){
   const seeds=[primary[0],beamCandidate(raster,dark),[w/2,h/2]].filter(Boolean)
   const visited=[]
   const initialCount=seeds.length
   for(const [index,seed] of seeds.entries()){
    if(visited.some(previous=>distance(previous,seed)<.45))continue
    visited.push(seed)
    const marks=detect(raster,false,.07,seed,dark)
    const candidates=measureRings(raster,seed,marks,dark)
    if(index<initialCount&&candidates.length>=2){
     const refined=[0,1].map(axis=>median(candidates.map(fit=>fit.center[axis])))
     if(distance(seed,refined)>.35&&distance(seed,refined)<3)seeds.push(refined)
    }
    for(const fit of candidates){
     if(fit.distortion<.6||fit.before<fit.after+.07)continue
     const independent=candidates.filter(other=>match(fit,other)).map(other=>({
      radius:other.radius,points:other.used,...R.spread(other.used,fit),sectors:other.sectors
     })).filter(test=>test.before-test.after>=Math.max(.06,.13*test.before))
     if(!independent.length)continue
     groups.push({status:'corrected',fit,dark,independent,
      score:(1+independent.length)*20+fit.sectors+Math.min(fit.used.length,72)/16+
       independent.reduce((sum,ring)=>sum+ring.sectors/12,0)})
    }
   }
  }
  groups.sort((a,b)=>b.score-a.score)
  return groups[0]||{status:'insufficient'}
 }

 function profile(fit,width,height){
  return {format:'analytics-studio-tem-azimuth',version:1,width,height,ratio:fit.b/fit.a,angle:fit.angle}
 }
 function readProfile(value,width,height){
  if(value?.format!=='analytics-studio-tem-azimuth'||value.version!==1||value.width!==width||value.height!==height||
   !Number.isFinite(value.ratio)||value.ratio<.88||value.ratio>1||!Number.isFinite(value.angle)||Math.abs(value.angle)>tau)return null
  return {a:1,b:value.ratio,radius:Math.sqrt(value.ratio),angle:value.angle,center:[width/2,height/2]}
 }

 function draw(context,source,fit){
  const [x,y]=fit.center
  context.save()
  context.translate(x,y)
  context.rotate(fit.angle)
  context.scale(fit.radius/fit.a,fit.radius/fit.b)
  context.rotate(-fit.angle)
  context.translate(-x,-y)
  context.drawImage(source,0,0)
  context.restore()
 }
 function fromImage(image){
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height
  const factor=Math.min(1,1024/Math.max(w,h)),canvas=document.createElement('canvas')
  canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor)
  const context=canvas.getContext('2d',{willReadFrequently:true})
  context.drawImage(image,0,0,w*factor,h*factor)
  const result=assess(context.getImageData(0,0,canvas.width,canvas.height))
  if(result.fit)result.fit={...result.fit,center:result.fit.center.map(value=>value/factor)}
  return result
 }

 function correctedCanvas(source,fit){
  const canvas=document.createElement('canvas')
  canvas.width=source.naturalWidth||source.width
  canvas.height=source.naturalHeight||source.height
  draw(canvas.getContext('2d'),source,fit)
  return canvas
 }
 return {assess,profile,readProfile,draw,fromImage,correctedCanvas}
})()
if(typeof module!=='undefined')module.exports=TEMAzimuth
