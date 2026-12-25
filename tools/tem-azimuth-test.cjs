const assert=require('node:assert/strict')
const A=require('../tem-azimuth')
const R=require('../rings')

function pattern(radii,ratio,angle,invert=false){
 const width=330,height=285,center=[178,134],data=new Uint8ClampedArray(width*height*4)
 const c=Math.cos(angle),s=Math.sin(angle)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x-center[0],v=y-center[1]
  const r=Math.hypot((c*u+s*v)*Math.sqrt(ratio),(-s*u+c*v)/Math.sqrt(ratio))
  const contrast=radii.reduce((value,radius)=>value+130*Math.exp(-.5*((r-radius)/1.3)**2),0)
  const intensity=invert?245-contrast:10+contrast
  const i=4*(y*width+x)
  data.set([intensity,intensity,intensity,255],i)
 }
 return {width,height,data}
}
for(const inverted of [false,true]){
 const raster=pattern([38,63,90],.948,.48,inverted)
 const result=A.assess(raster)
 assert.equal(result.status,'corrected')
 assert(Math.abs(result.fit.distortion-5.2)<.5)
 assert(Math.hypot(result.fit.center[0]-178,result.fit.center[1]-134)<.8)
 assert(result.independent.every(test=>test.after<.3*test.before))
 const profile=A.profile(result.fit,raster.width,raster.height)
 const decoded=A.readProfile(profile,raster.width,raster.height)
 assert(decoded)
 assert.equal(A.readProfile(profile,raster.height,raster.width),null)
 assert.equal(A.readProfile({...profile,ratio:.5},raster.width,raster.height),null)
 const center=decoded.center,corrected=R.correct([center[0]+5,center[1]-1],decoded)
 assert(Math.hypot(corrected[0]-center[0]-5,corrected[1]-center[1]+1)>.05)
}
assert.equal(A.assess(pattern([60],.95,.4)).status,'insufficient')
assert.equal(A.assess(pattern([35,62,90],1,.4)).status,'insufficient')
assert.equal(A.assess(pattern([],1,0)).status,'insufficient')
console.log('TEM azimuth: known stretch, reversed contrast, profile guard, round and single-ring rejection OK')
