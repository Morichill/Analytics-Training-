// Pixel coordinates refer to pixel centers. ROI bounds include both endpoints.
const Measure=(()=>{
 function gray(rgba){
  const values=new Uint8Array(rgba.length/4)
  for(let i=0;i<values.length;i++)values[i]=Math.round(.299*rgba[4*i]+.587*rgba[4*i+1]+.114*rgba[4*i+2])
  return values
 }
 function bounds([x1,y1,x2,y2]){
  return [Math.min(x1,x2),Math.min(y1,y2),Math.max(x1,x2),Math.max(y1,y2)]
 }
 function length([x1,y1,x2,y2]){
  return Math.hypot(x2-x1,y2-y1)
 }
 function profile(values,w,h,points){
  const [x1,y1,x2,y2]=points,L=length(points),n=Math.ceil(L)
  return Array.from({length:n+1},(_,i)=>{
   const f=n?i/n:0,x=x1+(x2-x1)*f,y=y1+(y2-y1)*f
   const x0=Math.floor(x),y0=Math.floor(y),nextX=Math.min(w-1,x0+1),nextY=Math.min(h-1,y0+1)
   const top=values[y0*w+x0]*(1-x+x0)+values[y0*w+nextX]*(x-x0)
   const bottom=values[nextY*w+x0]*(1-x+x0)+values[nextY*w+nextX]*(x-x0)
   return [L*f,top*(1-y+y0)+bottom*(y-y0)]
  })
 }
 function region(values,w,points){
  const [l,t,r,b]=bounds(points)
  let sum=0,min=255,max=0
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
   const v=values[y*w+x]
   sum+=v
   if(v<min)min=v
   if(v>max)max=v
  }
  const pixels=(r-l+1)*(b-t+1)
  return {pixels,mean:sum/pixels,min,max}
 }
 function particles(values,w,h,threshold,minArea,dark){
  const states=new Uint8Array(values.length),queue=new Int32Array(values.length)
  const rows=[]
  for(let i=0;i<values.length;i++)if(dark?values[i]<=threshold:values[i]>=threshold)states[i]=1
  for(let i=0;i<states.length;i++){
   if(states[i]!==1)continue
   let size=0,count=1,sx=0,sy=0,total=0
   states[i]=2
   queue[0]=i
   function enqueue(next){
    if(states[next]!==1)return
    states[next]=2
    queue[count++]=next
   }
   while(size<count){
    const j=queue[size++],x=j%w,y=Math.floor(j/w)
    sx+=x;sy+=y;total+=values[j]
    if(x>0)enqueue(j-1)
    if(x+1<w)enqueue(j+1)
    if(y>0)enqueue(j-w)
    if(y+1<h)enqueue(j+w)
   }
   if(size<minArea)continue
   for(let j=0;j<size;j++)states[queue[j]]=3
   rows.push({pixels:size,x:sx/size,y:sy/size,mean:total/size})
  }
  return {mask:states,rows}
 }
 function session(s,w,h,n){
  if(!s||s.version!==1||s.width!==w||s.height!==h||s.slices!==n||!Array.isArray(s.regions)||s.regions.length>500||
   !Number.isInteger(s.slice)||s.slice<0||s.slice>=n||!s.scale||
   typeof s.scale.units!=='string'||!s.scale.units.trim()||s.scale.units.length>20||
   !Number.isFinite(s.scale.factor)||s.scale.factor<=0||s.scale.factor>1e12)throw Error('session')
  for(const roi of s.regions){
   if(!roi||typeof roi.name!=='string'||!roi.name.trim()||roi.name.length>80||!Number.isInteger(roi.z)||roi.z<0||roi.z>=n||
    !Array.isArray(roi.points)||roi.points.length!==4||!roi.points.every((v,i)=>Number.isInteger(v)&&v>=0&&v<(i%2?h:w)))throw Error('session')
  }
  return {scale:{...s.scale},regions:s.regions.map(({name,z,points})=>({name,z,points:points.slice()})),slice:s.slice}
 }
 function csv(rows){
  return rows.map(row=>row.map(v=>{
   if(typeof v!=='string')return String(v)
   const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(v)?"'"+v:v
   return '"'+safe.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')+'\r\n'
 }
 return {gray,bounds,length,profile,region,particles,session,csv}
})()
if(typeof module==='object')module.exports=Measure
