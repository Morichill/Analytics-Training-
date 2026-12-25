const TEMMarkers=(()=>{
 function blur(values,w,h,sigma,radius=Math.ceil(2.5*sigma)){
  const weights=Array.from({length:radius+1},(_,i)=>Math.exp(-.5*(i/sigma)**2))
  const norm=weights[0]+2*weights.slice(1).reduce((a,b)=>a+b,0)
  const horizontal=new Float32Array(values.length),output=new Float32Array(values.length)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const index=y*w+x
   let sum=weights[0]*values[index]
   for(let i=1;i<=radius;i++)sum+=weights[i]*(values[y*w+Math.max(0,x-i)]+values[y*w+Math.min(w-1,x+i)])
   horizontal[index]=sum/norm
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const index=y*w+x
   let sum=weights[0]*horizontal[index]
   for(let i=1;i<=radius;i++)sum+=weights[i]*(horizontal[Math.max(0,y-i)*w+x]+horizontal[Math.min(h-1,y+i)*w+x])
   output[index]=sum/norm
  }
  return output
 }
 function grayscale({width:w,height:h,data}){
  const image=new Float32Array(w*h)
  let colored=0,sum=0
  for(let i=0;i<image.length;i++){
   const p=i*4
   if(Math.max(data[p],data[p+1],data[p+2])-Math.min(data[p],data[p+1],data[p+2])>12)colored++
  }
  const sparseColor=colored/image.length<.05
  for(let i=0;i<image.length;i++){
   const p=i*4
   const signal=sparseColor?Math.min(data[p],data[p+1],data[p+2]):Math.max(.7*data[p],data[p+1],.7*data[p+2])
   image[i]=signal*data[p+3]/255
   sum+=image[i]
  }
  if(sum/image.length>140)for(let i=0;i<image.length;i++)image[i]=255-image[i]
  return image
 }
 function peaks(image,w,h,contrast){
  const size=Math.min(w,h),found=[]
  const angles=Array.from({length:12},(_,i)=>i*Math.PI/6)
  for(const fraction of [.004,.007,.011]){
   const sigma=Math.max(.8,size*fraction)
   const fine=blur(image,w,h,sigma),coarse=blur(image,w,h,sigma*2)
   const signal=fine.map((z,i)=>z-coarse[i])
   const step=Math.max(1,Math.round(sigma)),edge=Math.max(step*2,Math.round(size*.035))
   for(let y=edge;y<h-edge;y++)for(let x=edge;x<w-edge;x++){
    const i=y*w+x,z=signal[i]
    if(z<contrast||z<=signal[i-1]||z<signal[i+1]||z<=signal[i-w]||z<signal[i+w]||
       z<signal[i-w-1]||z<signal[i-w+1]||z<signal[i+w-1]||z<signal[i+w+1])continue
    const dy=step*w
    const xx=2*z-signal[i-step]-signal[i+step],yy=2*z-signal[i-dy]-signal[i+dy]
    const xy=(signal[i-dy+step]+signal[i+dy-step]-signal[i-dy-step]-signal[i+dy+step])/4
    const spread=Math.hypot(xx-yy,2*xy),trace=xx+yy
    const roundness=(trace-spread)/(trace+spread)
    if(trace<=0||roundness<.42||trace<z*.34)continue
    const subpixel=(a,b)=>a+b<2*z?Math.max(-.5,Math.min(.5,(a-b)/(2*(a+b-2*z)))):0
    const ring=angles.map(angle=>{
     const r=sigma*3
     return fine[(y+Math.round(r*Math.sin(angle)))*w+x+Math.round(r*Math.cos(angle))]
    }).sort((a,b)=>a-b)
    const asymmetry=(ring[10]-ring[1])/z
    found.push({asymmetry,x:x+.5+subpixel(signal[i-1],signal[i+1]),y:y+.5+subpixel(signal[i-w],signal[i+w]),
     strength:z,score:z*Math.sqrt(roundness),sigma})
   }
  }
  const unique=[]
  for(const p of found.sort((a,b)=>b.score-a.score)){
   if(unique.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>2*Math.max(p.sigma,q.sigma)))unique.push(p)
  }
  return unique.slice(0,100)
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 // Look for a bright annulus around a dark central region. A beam stop can
 // hide the central maximum, while the surrounding diffuse halo remains visible.
 function halo(image,w,h){
  const size=Math.min(w,h),stride=Math.max(2,Math.round(size*.035))
  const directions=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
  const field=blur(image,w,h,Math.max(1,size*.012))
  const sample=(x,y)=>field[Math.round(y)*w+Math.round(x)]||0
  let best=null
  for(let y=h*.24;y<h*.76;y+=stride)for(let x=w*.24;x<w*.76;x+=stride)
   for(let r=size*.065;r<size*.22;r+=stride*.65){
    const ring=directions.map(([u,v])=>sample(x+r*u,y+r*v)).sort((a,b)=>a-b)
    const inner=directions.map(([u,v])=>sample(x+r*.50*u,y+r*.50*v)).sort((a,b)=>a-b)
    const outer=directions.map(([u,v])=>sample(x+r*1.50*u,y+r*1.50*v)).sort((a,b)=>a-b)
    const score=ring[5]-Math.max(inner[17],outer[17])
    if(score>18&&(!best||score>best.score))best={x,y,r,score}
   }
  return best
 }
 function center(peaks,w,h,ring){
  const eps=Math.max(1.5,Math.min(w,h)*.006)
  const usable=peaks.filter(p=>p.score>=Math.max(10,peaks[0]?.score*.26))
  const pairs=[],bins=new Map()
  for(let i=0;i<usable.length;i++)for(let j=i+1;j<usable.length;j++){
   const a=usable[i],b=usable[j],x=(a.x+b.x)/2,y=(a.y+b.y)/2
   const radius=distance(a,b)/2
   if(x<w*.12||x>w*.88||y<h*.12||y>h*.88||radius<eps*5)continue
   const angle=Math.atan2(a.y-b.y,a.x-b.x)
   const pair={x,y,a,b,angle,radius,weight:Math.min(a.score,b.score)}
   pairs.push(pair)
   for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++){
    const key=[dx,dy,Math.floor(x/eps+dx/2),Math.floor(y/eps+dy/2)].join()
    const bin=bins.get(key)||{x:0,y:0,weight:0}
    bin.x+=x*pair.weight;bin.y+=y*pair.weight;bin.weight+=pair.weight
    bins.set(key,bin)
   }
  }
  const scores=[],seen=[]
  for(const bin of [...bins.values()].sort((a,b)=>b.weight-a.weight).slice(0,100)){
   const seed={x:bin.x/bin.weight,y:bin.y/bin.weight}
   if(seen.some(c=>distance(c,seed)<eps/2))continue
   seen.push(seed)
   const supporters=pairs.filter(p=>distance(p,seed)<=eps)
   const unique=[],axes=[],used=new Set()
   for(const p of supporters.sort((a,b)=>b.weight-a.weight)){
    if(used.has(p.a)||used.has(p.b))continue
    unique.push(p);used.add(p.a);used.add(p.b)
    if(axes.every(theta=>Math.abs(Math.sin(theta-p.angle))>.28))axes.push(p.angle)
   }
   if(axes.length<2)continue
   const weight=unique.reduce((s,p)=>s+p.weight,0)
   const position={x:unique.reduce((s,p)=>s+p.x*p.weight,0)/weight,y:unique.reduce((s,p)=>s+p.y*p.weight,0)/weight}
   const direct=usable.find(p=>distance(p,position)<eps)
   const beamBoost=ring?Math.exp(-2*(distance(position,ring)/ring.r)**2):direct?1+2*(direct.score/usable[0].score)**2:1
   scores.push({...position,x:!ring&&direct?direct.x:position.x,y:!ring&&direct?direct.y:position.y,
    pairs:unique,score:weight*Math.sqrt(axes.length)*beamBoost})
  }
  return scores.sort((a,b)=>b.score-a.score)
 }
 // A reciprocal net is fitted without cell parameters. Peaks must occupy
 // separate integer nodes; otherwise labels and halos can support a spurious fit.
 function lattice(origin,peaks,size){
  const xy=p=>[p.x-origin.x,p.y-origin.y]
  const anchors=[...new Set(origin.pairs.flatMap(p=>[p.a,p.b]))]
   .filter(p=>distance(p,origin)>size*.045).sort((a,b)=>distance(a,origin)-distance(b,origin)).slice(0,20)
  let best=null
  function match(a,b){
   const det=a[0]*b[1]-a[1]*b[0],nodes=new Map()
   for(const p of peaks){
    const [x,y]=xy(p),r=Math.hypot(x,y)
    if(r<size*.04)continue
    const u=Math.round((x*b[1]-y*b[0])/det),v=Math.round((a[0]*y-a[1]*x)/det)
    if((!u&&!v)||Math.max(Math.abs(u),Math.abs(v))>6)continue
    const d=Math.hypot(x-u*a[0]-v*b[0],y-u*a[1]-v*b[1])
    const tol=Math.max(1.25,size*.0035)+r*.024
    if(d>tol)continue
    const score=Math.sqrt(p.score)*(1-.55*(d/tol)**2),key=u+','+v
    if(!nodes.has(key)||nodes.get(key).score<score)nodes.set(key,{p,u,v,x,y,score})
   }
   return [...nodes.values()]
  }
  for(let i=0;i<anchors.length;i++)for(let j=i+1;j<anchors.length;j++){
   let a=xy(anchors[i]),b=xy(anchors[j])
   const det=a[0]*b[1]-a[1]*b[0]
   if(Math.abs(det)<.29*Math.hypot(...a)*Math.hypot(...b))continue
   let matches=match(a,b)
   if(matches.length<4)continue
   for(let k=0;k<2;k++){
    let uu=0,vv=0,uv=0,ux=0,vx=0,uy=0,vy=0
    for(const {u,v,x,y,score} of matches){
     uu+=score*u*u;vv+=score*v*v;uv+=score*u*v;ux+=score*u*x;vx+=score*v*x;uy+=score*u*y;vy+=score*v*y
    }
    const determinant=uu*vv-uv*uv
    if(determinant<=0)break
    a=[(ux*vv-vx*uv)/determinant,(uy*vv-vy*uv)/determinant]
    b=[(vx*uu-ux*uv)/determinant,(vy*uu-uy*uv)/determinant]
    matches=match(a,b)
   }
   const score=matches.reduce((s,p)=>s+p.score,0)
   if(matches.length>=4&&(!best||score>best.score))best={matches,score}
  }
  return best
 }
 // Look for filled local maxima on a shorter scale than the background
 // filter. A circled reflection can remain brighter than its immediate
 // surroundings even if the drawn circle dominates the larger Gaussian window.
 function filledPeaks(image,w,h,contrast){
  const size=Math.min(w,h),sigma=Math.max(.65,size*.0022)
  const fine=blur(image,w,h,sigma),r=Math.max(2,Math.round(size*.0078))
  const directions=Array.from({length:8},(_,i)=>[Math.round(r*Math.cos(i*Math.PI/4)),Math.round(r*Math.sin(i*Math.PI/4))])
  const found=[]
  for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
   const i=y*w+x,value=fine[i]
   if(value<25||value<=fine[i-1]||value<fine[i+1]||value<=fine[i-w]||value<fine[i+w]||
    value<fine[i-w-1]||value<fine[i-w+1]||value<fine[i+w-1]||value<fine[i+w+1])continue
   const drops=directions.map(([dx,dy])=>value-fine[i+dy*w+dx]).sort((a,b)=>a-b)
   if(drops[0]<contrast||drops[3]<2*contrast||drops[0]<.24*drops[3])continue
   const subpixel=(a,b)=>Math.max(-.5,Math.min(.5,(a-b)/(2*(a+b-2*value))))
   found.push({x:x+.5+subpixel(fine[i-1],fine[i+1]),y:y+.5+subpixel(fine[i-w],fine[i+w]),score:drops[3]})
  }
  return found.sort((a,b)=>b.score-a.score).slice(0,768)
 }
 // A saturated direct beam can be too broad for the spot filter. A broad
 // local intensity maximum gives one more center to test in dense patterns.
 function broadBeam(image,w,h){
  const size=Math.min(w,h)
  const field=blur(image,w,h,Math.max(1,size*.025))
  let best=-1
  for(let y=Math.ceil(h*.25);y<h*.75;y++)for(let x=Math.ceil(w*.25);x<w*.75;x++){
   const i=y*w+x
   if(best<0||field[i]>field[best])best=i
  }
  return field[best]>85?[best%w+.5,Math.floor(best/w)+.5]:null
 }
 // Sensitive channel for faint compact maxima. Estimate noise and contrast
 // in the immediate annulus so beam halos do not set a global threshold.
 function faintMaxima(image,w,h){
  const size=Math.min(w,h),fine=blur(image,w,h,Math.max(.55,size*.0022))
  const radius=Math.max(2,Math.round(size*.0078))
  const ring=Array.from({length:8},(_,k)=>Math.round(radius*Math.cos(k*Math.PI/4))+w*Math.round(radius*Math.sin(k*Math.PI/4)))
  const found=[]
  for(let y=radius;y<h-radius;y++)for(let x=radius;x<w-radius;x++){
   const i=y*w+x,value=fine[i]
   if(value<5||value<=fine[i-1]||value<fine[i+1]||value<=fine[i-w]||value<fine[i+w]||
    value<fine[i-w-1]||value<fine[i-w+1]||value<fine[i+w-1]||value<fine[i+w+1])continue
   const samples=ring.map(d=>fine[i+d]).sort((a,b)=>a-b)
   const median=(samples[3]+samples[4])/2
   const deviations=samples.map(v=>Math.abs(v-median)).sort((a,b)=>a-b)
   const noise=Math.max(1.2,1.4826*(deviations[3]+deviations[4])/2)
   const contrast=value-median,snr=contrast/noise
   if(contrast<3||snr<3||samples[6]>value-.15*contrast)continue
   const subpixel=(a,b)=>Math.max(-.5,Math.min(.5,(a-b)/(2*(a+b-2*value))))
   found.push({point:[x+.5+subpixel(fine[i-1],fine[i+1]),y+.5+subpixel(fine[i-w],fine[i+w])],snr})
  }
  return found.sort((a,b)=>b.snr-a.snr).slice(0,768)
 }
 // Sum the footprint of a poorly sampled spot before judging its contrast.
 // The local annulus is winsorized for its noise estimate; a bright tail
 // still vetoes overlap with a line, label or neighbouring strong peak.
 function apertureMaxima(image,w,h){
  const area=new Float32Array(w*h),bg=[]
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
   const r2=dx*dx+dy*dy
   if(r2>=5&&r2<=15)bg.push(dy*w+dx)
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x
   area[i]=(image[i-w-1]+2*image[i-w]+image[i-w+1]+2*image[i-1]+4*image[i]+
    2*image[i+1]+image[i+w-1]+2*image[i+w]+image[i+w+1])/16
  }
  function quantile(sorted,p){
   const index=p*(sorted.length-1),lo=Math.floor(index),hi=Math.ceil(index)
   return sorted[lo]+(sorted[hi]-sorted[lo])*(index-lo)
  }
  const found=[]
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
   const i=y*w+x,value=area[i]
   if(value<1.6||value<=area[i-1]||value<area[i+1]||value<=area[i-w]||value<area[i+w]||
    value<area[i-w-1]||value<area[i-w+1]||value<area[i+w-1]||value<area[i+w+1])continue
   const samples=bg.map(d=>image[i+d]).sort((a,b)=>a-b)
   const median=quantile(samples,.5),contrast=value-median
   if(contrast<1.5||quantile(samples,.95)-median>.65*contrast+1.5)continue
   const lo=quantile(samples,.2),hi=quantile(samples,.8)
   const bounded=samples.map(v=>Math.max(lo,Math.min(hi,v)))
   const mean=bounded.reduce((s,v)=>s+v,0)/bounded.length
   const noise=Math.max(.55,Math.sqrt(bounded.reduce((s,v)=>s+(v-mean)**2,0)/bounded.length))
   const snr=contrast/noise
   if(snr<2.5)continue
   const subpixel=(a,b)=>a+b<2*value?Math.max(-.5,Math.min(.5,(a-b)/(2*(a+b-2*value)))):0
   found.push({point:[x+.5+subpixel(area[i-1],area[i+1]),y+.5+subpixel(area[i-w],area[i+w])],snr,detector:'aperture'})
  }
  return found.sort((a,b)=>b.snr-a.snr).slice(0,512)
 }
 // A faint peak can be a single digitized count above a sloping background.
 // Regress the Gaussian footprint and a local plane together. Mask bright
 // annotations and the already registered inner reflections.
 function sampledAperture(image,w,h,origin,radius,references,strong=false,shiftX=0,shiftY=0){
  const valid=image.map((value,i)=>(strong||value<=30)&&!references.some(({point:[x,y]})=>
   Math.hypot(i%w+.5-x,Math.floor(i/w)+.5-y)<1.3)?1:0)
  const annulus=[]
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
   const r2=dx*dx+dy*dy
   if(r2>=5&&r2<=15)annulus.push(dy*w+dx)
  }
  const found=[],shifted=shiftX!==0||shiftY!==0
  for(const sigma of shifted?[.55,.75]:[.4,.6,.8]){
   const kernel=[]
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
    kernel.push({dx,dy,index:dy*w+dx,g:Math.exp(-((dx-shiftX)**2+(dy-shiftY)**2)/(2*sigma*sigma))})
   const signal=new Float64Array(w*h),snr=new Float64Array(w*h),contrast=new Float64Array(w*h)
   for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
    const i=y*w+x,r=Math.hypot(x+.5-origin[0],y+.5-origin[1])
    if(!valid[i]||r<radius-2.3||r>radius+3.1)continue
    const ring=annulus.filter(d=>valid[i+d]).map(d=>image[i+d]).sort((a,b)=>a-b)
    if(ring.length<10)continue
    const ceiling=Math.max(2*ring[Math.floor(ring.length*.8)],ring[Math.floor(ring.length*.5)]+4)
    const adjacentCeiling=Math.max(image[i]*1.8,image[i]+2)
    const samples=[]
    let n=0,sx=0,sy=0,xx=0,yy=0,xy=0,sv=0,xv=0,yv=0,sg=0,xg=0,yg=0,gg=0,vg=0
    for(const {dx,dy,index,g} of kernel){
     const j=i+index,v=image[j]
     if(!valid[j]||index!==0&&v>Math.min(ceiling,adjacentCeiling))continue
     samples.push({dx,dy,v,g})
     n++;sx+=dx;sy+=dy;xx+=dx*dx;yy+=dy*dy;xy+=dx*dy
     sv+=v;xv+=dx*v;yv+=dy*v;sg+=g;xg+=dx*g;yg+=dy*g;gg+=g*g;vg+=v*g
    }
    if(n<12)continue
    const a=xx-sx*sx/n,b=xy-sx*sy/n,c=yy-sy*sy/n,det=a*c-b*b
    if(det<=0)continue
    const plane=(sum,xsum,ysum)=>{
     const u=xsum-sx*sum/n,v=ysum-sy*sum/n
     const dx=(c*u-b*v)/det,dy=(a*v-b*u)/det
     return [(sum-sx*dx-sy*dy)/n,dx,dy]
    }
    // Project the footprint away from the nuisance plane before testing it.
    const [q,qx,qy]=plane(sg,xg,yg),[base,bx,by]=plane(sv,xv,yv)
    const energy=gg-q*sg-qx*xg-qy*yg
    if(energy<.21)continue
    const amplitude=(vg-base*sg-bx*xg-by*yg)/energy
    const residual=samples.map(({dx,dy,v,g})=>Math.abs(v-base-bx*dx-by*dy-amplitude*(g-q-qx*dx-qy*dy)))
     .sort((a,b)=>a-b)
    signal[i]=amplitude*Math.sqrt(energy)
    snr[i]=signal[i]/Math.max(.35,1.4826*residual[Math.floor(residual.length/2)])
    contrast[i]=shifted?amplitude:image[i]-base
   }
   for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){
    const i=y*w+x,z=signal[i]
    if((strong&&(z<2||snr[i]<2.5))||z<.43||snr[i]<1.45||(contrast[i]<.8&&(contrast[i]<(shifted?.53:.72)||snr[i]<2))||
       z<=signal[i-1]||z<signal[i+1]||z<=signal[i-w]||z<signal[i+w]||
       z<signal[i-w-1]||z<signal[i-w+1]||z<signal[i+w-1]||z<signal[i+w+1])continue
    const sub=(a,b)=>2*z>a+b?Math.max(-.5,Math.min(.5,(b-a)/(2*(2*z-a-b)))):0
    const point=shifted?[x+.5+shiftX,y+.5+shiftY]:[x+.5+sub(signal[i-1],signal[i+1]),y+.5+sub(signal[i-w],signal[i+w])]
    found.push({point,snr:snr[i],detector:shifted?'subpixel':'sampled'})
   }
  }
  return found
 }
 function brightStrokes(image,w,h){
  const seen=new Uint8Array(w*h),blocked=[]
  for(let i=0;i<image.length;i++){
   if(image[i]<30||seen[i])continue
   const pixels=[i]
   seen[i]=1
   let x0=w,x1=0,y0=h,y1=0
   for(const p of pixels){
    const x=p%w,y=Math.floor(p/w)
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const j=p+dy*w+dx
     if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||image[j]<30||seen[j])continue
     seen[j]=1
     pixels.push(j)
    }
   }
   const width=x1-x0+1,height=y1-y0+1
   const span=Math.max(width,height),thickness=Math.min(width,height)
   if(span>=4||span>=3&&thickness===1)blocked.push(...pixels.map(p=>[p%w+.5,Math.floor(p/w)+.5]))
  }
  return ([x,y])=>blocked.some(([u,v])=>Math.hypot(x-u,y-v)<1.15)
 }
 // On a poorly sampled pattern a weak reflection may fit in one pixel.
 // Extract compact maxima at several scales and compare the band-pass
 // response with the local background. Also scan with saturated strokes
 // masked so their sidelobes do not hide nearby spots.
 // Bright connected strokes can masquerade as spots at the edge of a
 // printed annotation. Short, compact bright clusters remain usable.
 function compactEvidence(image,w,h){
  const sigmaBeam=Math.max(1,Math.min(w,h)*.023)
  const beamField=blur(image,w,h,sigmaBeam,Math.ceil(3*sigmaBeam))
  let center=-1
  for(let y=Math.ceil(h*.25);y<h*.75;y++)for(let x=Math.ceil(w*.25);x<w*.75;x++){
   const i=y*w+x
   if(center<0||beamField[i]>beamField[center])center=i
  }
  if(beamField[center]<40)return null
  const offsets=[1,-1,w,-w,w+1,w-1,-w+1,-w-1],annulus=[]
  for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
   const r2=x*x+y*y
   if(r2>=5&&r2<=13)annulus.push(y*w+x)
  }
  const position=(i,field)=>{
   const sub=(a,b,c)=>2*b>a+c?Math.max(-.5,Math.min(.5,(c-a)/(2*(2*b-a-c)))):0
   return [i%w+.5+sub(field[i-1],field[i],field[i+1]),Math.floor(i/w)+.5+sub(field[i-w],field[i],field[i+w])]
  }
  const cap=Math.max(38,beamField[center]*.35)
  const masked=image.map(v=>v>cap?0:v)
  const reference=[],weak=[]
  for(const field of [image,masked]){
   const background=blur(field,w,h,1.35,5)
   for(const sigma of [.36,.55,.78]){
    const fine=blur(field,w,h,sigma,Math.ceil(3*sigma)),signal=fine.map((z,i)=>z-background[i])
    for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
     const i=y*w+x,z=signal[i],value=fine[i]
     if(z<.35||z<=signal[i-1]||z<signal[i+1]||z<=signal[i-w]||z<signal[i+w]||
       z<signal[i-w-1]||z<signal[i-w+1]||z<signal[i+w-1]||z<signal[i+w+1])continue
     if(field===masked&&[0,1,-1,w,-w].some(d=>image[i+d]>cap))continue
     const samples=annulus.map(d=>field[i+d]).sort((a,b)=>a-b)
     const median=samples[Math.floor(samples.length/2)],contrast=value-median,tail=samples.at(-3)-median
     const deviations=samples.slice(3,-3).map(v=>Math.abs(v-median)).sort((a,b)=>a-b)
     const rawSnr=contrast/Math.max(.45,1.4826*deviations[Math.floor(deviations.length/2)])
     const wings=annulus.map(d=>Math.abs(signal[i+d])).sort((a,b)=>a-b)
     const bandSnr=z/Math.max(.31,wings[Math.floor(wings.length*.38)])
     const drop=offsets.map(d=>value-fine[i+d]).sort((a,b)=>a-b)[1]
     if(z>=1.1&&contrast>=1.5&&bandSnr>=2.5&&drop>=-.9&&tail<1.6*contrast+1.5)
      reference.push({point:position(i,signal)})
     if(contrast>=.65&&(rawSnr>=1.8||bandSnr>=1.85)&&drop>=-.9&&value<38&&
        (tail<2.7*contrast+3.5||drop>.46*contrast&&contrast>1.5))
      weak.push({point:position(i,signal),snr:Math.max(rawSnr,bandSnr),detector:'compact'})
    }
   }
  }
  const beam=position(center,beamField)
  const evidence={beam,reference,weak,sampleAperture:(origin,radius,rows)=>sampledAperture(image,w,h,origin,radius,rows)}
  if(Math.min(w,h)<32){
   evidence.onStroke=brightStrokes(image,w,h)
   evidence.innerAperture=radius=>sampledAperture(image,w,h,beam,radius,[],true)
   // Reposition the footprint over the same sensor samples. This can
   // distinguish a weak reflection shared by adjacent pixels.
   evidence.shiftedApertures=(origin,radius,rows)=>[[0,.5],[.5,0],[.5,.5]].flatMap(([x,y])=>
    sampledAperture(image,w,h,origin,radius,rows,false,x,y))
  }
  return evidence
 }
 function detect(raster,contrast=7){
  const {width:w,height:h}=raster,size=Math.min(w,h)
  if(size<24||raster.data.length!==w*h*4)return {points:[],status:'insufficient'}
  const image=grayscale(raster)
  const compactSpots=Math.max(w,h)<=96?compactEvidence(image,w,h):null
  const insufficient=()=>compactSpots?{points:[],cyclic:{compactSpots},status:'insufficient'}:{points:[],status:'insufficient'}
  if(size<32)return insufficient()
  const marks=peaks(image,w,h,contrast),ring=halo(image,w,h)
  const compact=marks.filter(p=>p.asymmetry<1.3||ring&&distance(p,ring)<1.9*ring.r)
  const centers=center(compact,w,h,ring)
  const origin=centers[0],net=origin&&lattice(origin,compact,size)
  if(!net)return insufficient()
  const retained=net.matches.map(m=>m.p)
  // Keep strong reflected pairs beside the accepted net as additional observations.
  // They may represent a twin and should remain visible for the phase solver.
  const extras=new Set()
  const unassigned=compact.filter(p=>!retained.includes(p)&&p.score>=.48*compact[0].score)
  const radii=retained.map(p=>distance(p,origin))
  const eps=Math.max(2,size*.009)
  for(const a of unassigned){
   const radius=distance(a,origin)
   if(!radii.some(r=>Math.abs(radius-r)<r*.09))continue
   const b=unassigned.find(p=>p!==a&&Math.hypot(p.x+a.x-2*origin.x,p.y+a.y-2*origin.y)<2*eps)
   if(b){extras.add(a);extras.add(b)}
  }
  const assigned=[...retained,...extras]
  const points=[[origin.x,origin.y],...assigned.map(p=>[p.x,p.y])]
  const reserve=marks.filter(p=>p.asymmetry<1.6&&p.score>=.25*marks[0].score&&
   distance(p,origin)>size*.04&&assigned.every(q=>distance(p,q)>Math.max(3,2*q.sigma)))
  const weak=filledPeaks(image,w,h,contrast).filter(p=>distance(p,origin)>size*.04&&
   assigned.every(q=>distance(p,q)>Math.max(3,2*q.sigma)))
  const cyclic={centers:[broadBeam(image,w,h),...centers.slice(0,5).map(c=>[c.x,c.y])].filter(Boolean),
   peaks:compact.slice(0,100).map(p=>[p.x,p.y]),faint:faintMaxima(image,w,h),
   aperture:size<=128?apertureMaxima(image,w,h):[],compactSpots}
  return {points,reserve:reserve.map(p=>[p.x,p.y]),weak:weak.map(p=>[p.x,p.y]),cyclic,status:'marked'}
 }
 // A convergent-beam aperture disk contributes many maxima. Match the exterior
 // edge around the azimuth so the aperture pattern yields one center.
 function disks(raster,radius){
  const {width:w,height:h}=raster,size=Math.min(w,h)
  const insufficient={points:[],status:'insufficient'}
  if(!Number.isFinite(radius)||radius<5||radius>size*.15||raster.data.length!==4*w*h)return insufficient
  const field=blur(grayscale(raster),w,h,Math.max(1,radius*.035))
  const edge=Math.ceil(radius*1.25),stride=Math.max(2,Math.floor(radius*.15))
  const angles=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)])
  function sample(x,y){
   const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v,i=v*w+u
   return (1-b)*((1-a)*field[i]+a*field[i+1])+b*((1-a)*field[i+w]+a*field[i+w+1])
  }
  function merit(x,y){
   if(x<edge||y<edge||x>=w-edge||y>=h-edge)return -Infinity
   let sum=0,square=0,positive=0
   for(const [u,v] of angles){
    const value=sample(x+.91*radius*u,y+.91*radius*v)-sample(x+1.18*radius*u,y+1.18*radius*v)
    sum+=value;square+=value*value;positive+=value>0
   }
   const mean=sum/angles.length
   return mean-.54*Math.sqrt(Math.max(0,square/angles.length-mean*mean))-Math.max(0,19-positive)*1.25
  }
  const scores=new Float32Array(w*h),seeds=[]
  for(let y=edge;y<h-edge;y+=stride)for(let x=edge;x<w-edge;x+=stride)
   scores[y*w+x]=merit(x,y)
  for(let y=edge;y<h-edge;y+=stride)for(let x=edge;x<w-edge;x+=stride){
   const i=y*w+x,value=scores[i]
   if(value<1.5||[-stride,stride,-stride*w,stride*w].some(offset=>scores[i+offset]>value))continue
   seeds.push({x,y,score:value})
  }
  const refined=[]
  for(const seed of seeds.sort((a,b)=>b.score-a.score).slice(0,64)){
   let fit=seed
   for(let step=stride/2;step>=.18;step/=2){
    const base=fit
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const x=base.x+i*step,y=base.y+j*step,score=merit(x,y)
     if(score>fit.score)fit={x,y,score}
    }
   }
   refined.push(fit)
  }
  const accepted=[]
  for(const fit of refined.sort((a,b)=>b.score-a.score)){
   if(fit.score<Math.max(2.5,refined[0].score*.14))break
   if(accepted.every(other=>distance(other,fit)>1.65*radius))accepted.push(fit)
  }
  const origin=accepted.filter(p=>Math.hypot(p.x-w/2,p.y-h/2)<size*.13)
   .sort((a,b)=>Math.hypot(a.x-w/2,a.y-h/2)-Math.hypot(b.x-w/2,b.y-h/2))[0]
  if(!origin)return insufficient
  const matching=accepted.filter(p=>p!==origin)
  const pairs=[]
  for(let i=0;i<matching.length;i++)for(let j=i+1;j<matching.length;j++){
   const a=matching[i],b=matching[j]
   if(Math.hypot(a.x+b.x-2*origin.x,a.y+b.y-2*origin.y)<radius*.19)pairs.push({a,b})
  }
  const net=lattice({...origin,pairs},matching,size)
  if(!net)return insufficient
  return {status:'marked',points:[origin,...net.matches.map(row=>row.p)].map(p=>[p.x+.5,p.y+.5]),reserve:[],weak:[]}
 }
 // Sample large uploads at a bounded working size while keeping the result in
 // original pixel coordinates so the user's reciprocal scale stays valid.
 function fromImage(source,contrast,diskRadius){
  const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height
  const factor=Math.min(1,768/Math.max(w,h)),canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(w*factor));canvas.height=Math.max(1,Math.round(h*factor))
  const context=canvas.getContext('2d',{willReadFrequently:true})
  context.drawImage(source,0,0,canvas.width,canvas.height)
  const raster=context.getImageData(0,0,canvas.width,canvas.height)
  const result=diskRadius==null?detect(raster,contrast):disks(raster,diskRadius*factor)
  const original=([x,y])=>[x*w/canvas.width,y*h/canvas.height]
  const observations=rows=>rows?.map(r=>({...r,point:original(r.point)}))
  const cyclic=result.cyclic&&{centers:result.cyclic.centers?.map(original),peaks:result.cyclic.peaks?.map(original),
   faint:observations(result.cyclic.faint),aperture:observations(result.cyclic.aperture),
   // Compact analysis is only built for rasters at their original size.
   compactSpots:result.cyclic.compactSpots}
  return {...result,points:result.points.map(original),reserve:(result.reserve||[]).map(original),weak:(result.weak||[]).map(original),cyclic}
 }
 return {detect,disks,fromImage}
})()
if(typeof module!=='undefined')module.exports=TEMMarkers
