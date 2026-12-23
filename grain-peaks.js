/* Local contrast for low-resolution SAED panels with a bright or dark beam. */
const GrainPeaks=(()=>{
 function detect({width,height,data},fraction,fixedCenter=null){
  if(Math.min(width,height)<17||!(fraction>0&&fraction<1))return []
  const stride=width+1,integral=new Float64Array(stride*(height+1)),histogram=new Uint32Array(256)
  for(let y=0;y<height;y++){
   let sum=0
   for(let x=0;x<width;x++){
    const i=4*(y*width+x)
    const value=Math.round((data[i]+data[i+1]+data[i+2])*data[i+3]/765)
    histogram[value]++;sum+=value
    integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+sum
   }
  }
  let median=0,past=histogram[0]
  while(past<width*height/2)past+=histogram[++median]
  const sign=median>128?-1:1
  const radius=Math.max(1,Math.round(Math.min(width,height)/260)),outer=4*radius
  function average(x,y,r){
   const lo=(y-r)*stride,hi=(y+r+1)*stride,w=2*r+1
   return (integral[hi+x+r+1]-integral[hi+x-r]-integral[lo+x+r+1]+integral[lo+x-r])/(w*w)
  }
  const scores=new Float32Array(width*height)
  let centerGuess=[width/2,height/2],beam=-Infinity
  for(let y=outer;y<height-outer;y++)for(let x=outer;x<width-outer;x++){
   scores[y*width+x]=sign*(average(x,y,radius)-average(x,y,outer))
   if(Math.abs(x-width/2)<width*.3&&Math.abs(y-height/2)<height*.3){
    const value=sign*average(x,y,2*radius)-.08*Math.hypot(x-width/2,y-height/2)
    if(value>beam){centerGuess=[x+.5,y+.5];beam=value}
   }
  }

  const peaks=[],offsets=[-width-1,-width,-width+1,-1,1,width-1,width,width+1]
  function subpixel(i,step){
   return .5*(scores[i-step]-scores[i+step])/(scores[i-step]+scores[i+step]-2*scores[i])
  }
  for(let y=outer+1;y<height-outer-1;y++)for(let x=outer+1;x<width-outer-1;x++){
   const i=y*width+x,value=scores[i]
   if(value<255*fraction||offsets.some(d=>scores[i+d]>=value))continue
   peaks.push([x+.5+subpixel(i,1),y+.5+subpixel(i,width),value])
  }
  peaks.sort((a,b)=>b[2]-a[2])
  const distance=([x,y],[u,v])=>Math.hypot(x-u,y-v)
  const list=peaks.filter(p=>distance(p,fixedCenter||centerGuess)>outer*1.5).slice(0,100)
  if(list.length<2)return []
  if(fixedCenter)return [fixedCenter,...list.map(p=>p.slice(0,2))]

  // Limit midpoint voting to the neighbourhood of the estimated direct beam.
  const mids=[]
  const n=Math.min(55,list.length)
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const mid=[(list[i][0]+list[j][0])/2,(list[i][1]+list[j][1])/2]
   if(distance(mid,centerGuess)<=5*radius)mids.push(mid)
  }
  let best=0,center=centerGuess
  for(const mid of mids){
   let count=0,x=0,y=0
   for(const p of mids){
    if(distance(mid,p)>1.1*radius)continue
    count++;x+=p[0];y+=p[1]
   }
   if(count>best&&count>=4){best=count;center=[x/count,y/count]}
  }
  return [center,...list.filter(p=>distance(p,center)>outer).map(p=>p.slice(0,2))]
 }
 return {detect}
})()
if(typeof module!=='undefined')module.exports=GrainPeaks
