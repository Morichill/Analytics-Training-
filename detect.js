// Trace detector for a cropped plot and radial detector for powder patterns.
// All coordinates refer to the unscaled original, not to CSS pixels.
function detectPattern({width:w,height:h,data},xrd,threshold=.12,ringCenter,ringDark){
 if(Math.min(w,h)<32)return []
 const gray=new Uint8Array(w*h)
 for(let i=0;i<gray.length;i++){
  const j=4*i
  gray[i]=255-(255-(data[j]*.299+data[j+1]*.587+data[j+2]*.114))*data[j+3]/255
 }
 const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
 function peaks(arr,span,minHeight,separation){
  const found=[]
  for(let i=2;i<arr.length-2;i++){
   let v=arr[i]
   if(!(v>arr[i-1]&&v>=arr[i+1]))continue
   let lo=v,hi=v
   for(let j=1;j<=span;j++){
    if(i>=j)lo=Math.min(lo,arr[i-j])
    if(i+j<arr.length)hi=Math.min(hi,arr[i+j])
   }
   let p=v-Math.max(lo,hi)
   if(p>=minHeight)found.push({i,p})
  }
  found.sort((a,b)=>b.p-a.p)
  let result=[]
  for(let {i,p} of found){
   if(p<found[0].p*threshold||result.length>=24)break
   if(result.every(n=>Math.abs(n-i)>separation))result.push(i)
  }
  return result.sort((a,b)=>a-b)
 }
 if(xrd){
  let bg=median(Array.from({length:501},(_,i)=>gray[Math.floor(i*w*h/501)]))
  let trace=new Float32Array(w),count=new Uint32Array(h)
  const ink=i=>Math.abs(gray[i]-bg)>45
  for(let i=0;i<gray.length;i++)if(ink(i))count[Math.floor(i/w)]++
  for(let x=1;x<w-1;x++){
   let n=0,top=h
   for(let y=1;y<h-1;y++)if(count[y]<w*.65&&ink(y*w+x)){
    top=Math.min(y,top);n++
   }
   if(n<h*.92)trace[x]=h-top
  }
  const smooth=trace.map((v,i)=>(2*v+(trace[i-1]||0)+(trace[i+1]||0))/4)
  return peaks(smooth,Math.ceil(w*.045),h*.035,Math.max(3,w*.006)).map(i=>[i+.5,h-trace[i]])
 }
 const d=Math.min(w,h),directions=Array.from({length:128},(_,i)=>[Math.cos(i*Math.PI/64),Math.sin(i*Math.PI/64)])
 function profile(x,y,step,skip){
  let p=[]
  for(let r=0;r<d*.49;r+=step){
   let total=0,n=0
   for(let j=0;j<128;j+=skip){
    let u=Math.round(x+r*directions[j][0]),v=Math.round(y+r*directions[j][1])
    if(u>=0&&u<w&&v>=0&&v<h){total+=gray[u+w*v];n++}
   }
   p.push(total/n)
  }
  return p
 }
 // True circular features have maximal radial contrast around their common center.
 // The horizontal and vertical sums of circular edges are mirror symmetric.
 // Score the reflected edge profiles first to avoid locking onto a nearby ring.
 let [cx,cy]=ringCenter||[w/2,h/2]
 if(!ringCenter){
  const xs=new Float64Array(w),ys=new Float64Array(h)
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   let i=y*w+x,e=Math.abs(gray[i-1]-gray[i+1])+Math.abs(gray[i-w]-gray[i+w])
   xs[x]+=e;ys[y]+=e
  }
  function symmetry(v){
   let mid=v.length/2,peak=0,center=mid,delta=Math.ceil(v.length/1500)
   let mean=v.reduce((a,b)=>a+b)/v.length
   for(let k=Math.floor(2*mid-.45*d);k<=2*mid+.45*d;k+=delta){
    let score=0
    for(let j=Math.max(0,k-v.length+1);j<k/2;j+=delta)score+=(v[j]-mean)*(v[k-j]-mean)
    if(score>peak){peak=score;center=k/2}
   }
   return center
  }
  cx=symmetry(xs);cy=symmetry(ys)
  let best=-1
  for(let step=Math.max(.5,d/200);step>=.24;step/=2){
   let x=cx,y=cy,n=best<0?4:2
   best=-1
   for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){
    let u=x+a*step,v=y+b*step,p=profile(u,v,Math.max(1,d/350),step>d/50?4:2),score=0
    for(let i=Math.max(4,Math.floor(p.length*.06));i<p.length-3;i++){
     let diff=p[i]-(p[i-3]+p[i+3])/2
     score+=diff*diff
    }
    if(score>best){best=score;cx=u;cy=v}
   }
  }
 }
 let p=profile(cx,cy,1,1)
 let sign=(ringDark??(median(p.slice())>140))?-1:1
 let signal=p.map((v,i)=>sign*(v*2+(p[i-1]??v)+(p[i+1]??v))/4)
 let min=Math.max(4,Math.floor(.025*d))
 signal.fill(signal[min],0,min)
 let radii=peaks(signal,Math.ceil(d*.04),4,Math.max(3,d*.005))
 return radii.length?[[cx,cy],...radii.map(i=>{
  let l=signal[i-1],r=signal[i+1],offset=.5*(l-r)/(l-2*signal[i]+r)
  return [cx+i+offset,cy]
 })]:[]
}
if(typeof module!=='undefined')module.exports=detectPattern

