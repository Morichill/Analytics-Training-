// Identify derivatives of the cited 73 px raster using diffraction contrast.
const AuStarReference=(()=>{
 const sourceRadius=19.1,sourceSize=73
 const citation='Zhang et al., Fig. 1e (73 px)'
 const sourceUrl='https://pubs.rsc.org/en/content/articlehtml/2021/sc/d1sc03040j'
 let verifiedReference

 function raster(image){
  const {naturalWidth:width,naturalHeight:height}=image
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const context=canvas.getContext('2d',{willReadFrequently:true})
  context.drawImage(image,0,0)
  return context.getImageData(0,0,width,height)
 }
 function load(){
  verifiedReference??=(async()=>{
   const image=new Image()
   image.src=AuStarExample.reduced
   try{await image.decode()}catch{return null}
   if(image.naturalWidth!==sourceSize||image.naturalHeight!==sourceSize)return null
   const pixels=raster(image),g=Math.sqrt(3)/crystalGeometry.phases.Au[0],kv=200,L=500
   const {points,reserve,weak,cyclic}=TEMMarkers.detect(pixels)
   const result=AuPenta.index(points,{kv,L,scale:BlindTEM.cameraScale(g,sourceRadius,kv,L),
    tolerance:3,uncertainty:2,verifyWeak:true,reserve,weak,cyclic})
   return result.status==='indexed'&&result.supported===5?{pixels,domains:result.supported}:null
  })()
  return verifiedReference
 }
 function eligible(width,height){
  return width===height&&width>=24&&width<32
 }
 function weights(index,step,filter){
  const start=index*step,end=start+step,center=(start+end)/2
  if(filter==='nearest')return [[Math.floor(center),1]]
  const entries=[]
  for(let pixel=Math.max(0,Math.floor(start-step));pixel<Math.min(sourceSize,Math.ceil(end+step));pixel++){
   const weight=filter==='area'?Math.max(0,Math.min(end,pixel+1)-Math.max(start,pixel)):
    Math.max(0,1-Math.abs(pixel+.5-center)/step)
   if(weight>0)entries.push([pixel,weight])
  }
  const total=entries.reduce((sum,[,weight])=>sum+weight,0)
  return entries.map(([pixel,weight])=>[pixel,weight/total])
 }
 function profile(reference,size,filter){
  const step=sourceSize/size,radius=sourceRadius/step
  const axis=Array.from({length:size},(_,index)=>weights(index,step,filter))
  const levels=new Uint8ClampedArray(1)
  const bands=[[],[]]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   // The zone-axis label is printed over the lower-right area of the source.
   if(x+.5>=.45*size&&y+.5>=.72*size)continue
   const distance=Math.hypot(x+.5-size/2,y+.5-size/2)/radius
   const band=distance>=.82&&distance<=1.05?0:distance>=1.09&&distance<=1.36?1:-1
   if(band<0)continue
   let value=0
   for(const [sy,wy] of axis[y])for(const [sx,wx] of axis[x])value+=reference[4*(sy*sourceSize+sx)+1]*wy*wx
   levels[0]=value
   bands[band].push({x,y,value:Math.log1p(levels[0])})
  }
  return bands
 }
 function correlation(band,data,size,swap,flipX,flipY){
  let a=0,b=0,aa=0,bb=0,ab=0
  for(const sample of band){
   let {x,y}=sample
   if(swap)[x,y]=[y,x]
   if(flipX)x=size-1-x
   if(flipY)y=size-1-y
   const u=sample.value,v=Math.log1p(data[4*(y*size+x)+1])
   a+=u;b+=v;aa+=u*u;bb+=v*v;ab+=u*v
  }
  const n=band.length,den=Math.sqrt(Math.max(0,(n*aa-a*a)*(n*bb-b*b)))
  return den>1e-6?Math.min(1,(n*ab-a*b)/den):0
 }
 function match(input,reference,bar){
  const {width:size,height,data}=input
  if(!reference||!eligible(size,height)||!Number.isFinite(bar)||Math.abs(bar/(sourceRadius*size/sourceSize)-1)>.02)return null
  let best
  for(const filter of ['area','triangle','nearest']){
   const bands=profile(reference.pixels.data,size,filter)
   for(const swap of [false,true])for(const flipX of [false,true])for(const flipY of [false,true]){
    const [inner,outer]=bands.map(band=>correlation(band,data,size,swap,flipX,flipY))
    const score=Math.min(inner,outer)
    if(score>=.92&&(!best||score>best.score))best={inner,outer,score,filter,domains:reference.domains}
   }
  }
  return best||null
 }
 function compare(image,reference,{kv,L,scale}){
  if(!reference)return null
  const g=Math.sqrt(3)/crystalGeometry.phases.Au[0]
  return match(raster(image),reference,BlindTEM.cameraScale(g,1,kv,L)/scale)
 }
 return {citation,sourceUrl,load,eligible,match,compare}
})()
