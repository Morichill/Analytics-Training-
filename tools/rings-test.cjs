const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const R=require('../rings.js'),D=require('../rings-data.js')
const center=[150,130],angle=.4,c=Math.cos(angle),s=Math.sin(angle)
const pts=Array.from({length:96},(_,i)=>{
 const t=i*Math.PI/48,x=72*Math.cos(t),y=66*Math.sin(t)
 return [center[0]+x*c-y*s,center[1]+x*s+y*c]
})
const fit=R.fit(pts,[152,129])
assert(fit)
for(const [a,b] of [[fit.center[0],150],[fit.center[1],130],[fit.a,72],[fit.b,66],[fit.angle,angle]])assert(Math.abs(a-b)<1e-8)
assert(fit.after<1e-8)
assert(R.fit(pts.slice(0,24),center,true))
assert.equal(R.fit(pts.slice(0,24),center),null)
assert.equal(R.fit(pts.slice(0,8),center,true),null)
const withOutliers=pts.map((p,i)=>i%17===0?[center[0]+1.12*(p[0]-center[0]),center[1]+1.12*(p[1]-center[1])]:p)
assert(Math.abs(R.fit(withOutliers,center).distortion-fit.distortion)<.2)
const hashes={
 'oxide':'1b87f7de5a7e50d6718707308d215d6864619413f22319a518ab2e4a920ec243',
 'gold-before':'d12bd2b983d49e797d76658ee33f99b406efd2e8b4345c0d80b80b048504a3e7',
 'gold-after':'66b6eba2a862cdfa170d6407ab93bacea6e01b184d095eca63a71765a142afe0'
}
for(const [id,d] of Object.entries(D)){
 const image=Buffer.from(d.image.split(',')[1],'base64')
 assert.equal(createHash('sha256').update(image).digest('hex'),hashes[id])
}
console.log('TEM rings: ellipse dimensions, correction, arc rejection, outliers and image digests OK')
