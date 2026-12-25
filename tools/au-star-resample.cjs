// Called in the offline renderer. The same decoded source pixels feed every size.
async function scanAuStar({source,nativeSize,radius,algorithms,sizes,exportPng=false,variants=[],checkReference=false}){
 const image=new Image()
 image.src=source
 await image.decode()
 if(image.naturalWidth!==nativeSize||image.naturalHeight!==nativeSize)throw Error('Incorrect Au star source size')
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=nativeSize
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0)
 const original=ctx.getImageData(0,0,nativeSize,nativeSize)
 const g111=10*Math.sqrt(3)/crystalGeometry.phases.Au[0],kv=200,L=500
 const results=[]
 const reference=checkReference?await AuStarReference.load():null
 for(const algorithm of algorithms)for(const size of sizes){
  const step=nativeSize/size
  function weights(output){
   const start=output*step,end=(output+1)*step,center=(start+end)/2
   if(algorithm==='nearest')return [[Math.floor(center),1]]
   const entries=[]
   for(let pixel=0;pixel<nativeSize;pixel++){
    const weight=algorithm==='area'?Math.max(0,Math.min(end,pixel+1)-Math.max(start,pixel)):
     Math.max(0,1-Math.abs(pixel+.5-center)/step)
    if(weight>0)entries.push([pixel,weight])
   }
   const total=entries.reduce((sum,[,weight])=>sum+weight,0)
   return entries.map(([pixel,weight])=>[pixel,weight/total])
  }
  let raster=original
  if(size!==nativeSize){
   const axis=Array.from({length:size},(_,index)=>weights(index))
   raster=new ImageData(size,size)
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const offset=4*(y*size+x)
    for(let c=0;c<3;c++){
     let value=0
     for(const [sy,wy] of axis[y])for(const [sx,wx] of axis[x])
      value+=original.data[4*(sy*nativeSize+sx)+c]*wy*wx
     raster.data[offset+c]=value
    }
    raster.data[offset+3]=255
   }
  }
  const bar=radius*size/nativeSize
  for(const variant of ['',...variants]){
   let input=raster
   if(variant){
    input=new ImageData(new Uint8ClampedArray(raster.data),size,size)
    const center=(size-1)/2,rotation=variant.startsWith('outer-rotated')
    const turn=(variant==='outer-rotated-16'?16:12)*Math.PI/180
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const dx=x-center,dy=y-center,i=4*(y*size+x)
     if(variant==='transpose'){
      const j=4*(x*size+y)
      input.data.set(raster.data.subarray(j,j+4),i)
     }else if(Math.hypot(dx,dy)>1.07*bar){
      const sx=Math.max(0,Math.min(size-1,Math.round(center+dx*Math.cos(turn)-dy*Math.sin(turn))))
      const sy=Math.max(0,Math.min(size-1,Math.round(center+dy*Math.cos(turn)+dx*Math.sin(turn))))
      const brightAnnotation=x>=size*.47&&y>=size*.76&&Math.min(raster.data[i],raster.data[i+1],raster.data[i+2])>30
      if(variant!=='annotation-only'||!brightAnnotation)
       for(let c=0;c<3;c++)input.data[i+c]=rotation?raster.data[4*(sy*size+sx)+c]:2
     }
    }
   }
   const detected=TEMMarkers.detect(input)
   const solution=AuPenta.index(detected.points.map(p=>p.map(x=>+x.toFixed(5))),{
    kv,L,scale:BlindTEM.cameraScale(g111/10,bar,kv,L),tolerance:3,uncertainty:2,verifyWeak:true,
    reserve:detected.reserve,weak:detected.weak,cyclic:detected.cyclic
   })
   const outerEvidence=solution.verification==='inner_held_out'?'geometry':'held_out'
   const outer=solution.rows?.filter(r=>r.evidence===outerEvidence)||[]
   const row={algorithm,size,bar,variant,markers:detected.points.length,detector:solution.detector??null,
    status:solution.status,supported:solution.supported??null,
    reference:solution.rows?solution.rows.length-outer.length:null,outer:solution.rows?outer.length:null,
    aperture:solution.rows?outer.filter(r=>r.detector==='aperture').length:null,pairs:solution.pairs??null,
    measured:outer.filter(r=>r.detector==='sampled').length,
    controls:solution.controls??null,controlAngles:solution.controlAngles??null,
    outerMargin:solution.outerMargin??null,innerMargin:solution.innerMargin??null,
    outerAngleOffset:solution.outerAngleOffset??null,center:solution.origin??null}
   if(checkReference){
    const match=AuStarReference.match(input,reference,bar)
    row.referenceInner=match?.inner??null
    row.referenceOuter=match?.outer??null
   }
   if(exportPng){
    canvas.width=canvas.height=size
    ctx.putImageData(input,0,0)
    row.png=canvas.toDataURL('image/png').split(',')[1]
   }
   results.push(row)
  }
 }
 return results
}
module.exports=scanAuStar
