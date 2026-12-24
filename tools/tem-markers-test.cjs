const assert=require('node:assert/strict')
const {detect}=require('../tem-markers')

function image(center,inverted){
 const width=210,height=178,data=new Uint8ClampedArray(width*height*4)
 const [cx,cy]=center
 const points=[[cx,cy,230]]
 for(const [u,v] of [[1,0],[0,1],[1,-1],[1,1],[2,0],[0,2]]){
  for(const sign of [-1,1])points.push([cx+sign*(25*u+11*v),cy+sign*(3*u+24*v),108+12*(u+v)])
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let signal=10
  for(const [a,b,peak] of points)signal+=peak*Math.exp(-((x+.5-a)**2+(y+.5-b)**2)/5.8)
  if(x>15&&x<55&&y>153&&y<156)signal=235
  if(x>12&&x<15&&y>22&&y<70)signal=190
  const i=(y*width+x)*4
  data[i]=data[i+1]=data[i+2]=inverted?255-signal:signal
  data[i+3]=255
 }
 return {raster:{width,height,data},expected:points}
}
for(const [center,inverted] of [[[102.2,81.4],false],[[92.4,94.7],true]]){
 const {raster,expected}=image(center,inverted),result=detect(raster)
 assert.equal(result.status,'marked')
 assert.equal(result.points.length,expected.length)
 assert(Math.hypot(result.points[0][0]-center[0],result.points[0][1]-center[1])<.4)
 assert(expected.every(([x,y])=>result.points.some(([a,b])=>Math.hypot(a-x,b-y)<.5)))
}
assert.deepEqual(detect({width:64,height:64,data:new Uint8ClampedArray(64*64*4)}),{points:[],status:'insufficient'})
console.log('TEM auto markers: translated net, inverted image, line rejection and empty raster OK')
