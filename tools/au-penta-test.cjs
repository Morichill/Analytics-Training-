const assert=require('node:assert/strict')
const P=require('../au-penta'),Twin=require('../au-twin')
const {wavelength}=require('../physics')
const kv=200,L=500,scale=.08,tolerance=3,lambda=wavelength(kv),a=4.078
const params={kv,L,scale,tolerance,uncertainty:2}
const center=[170,160],angle=11
function pos(x,y,turn=0){
 const g=Math.hypot(x,y),r=L*Math.tan(2*Math.asin(g*lambda/2))/scale
 const theta=Math.atan2(y,x)+turn*Math.PI/180
 return [center[0]+r*Math.cos(theta),center[1]-r*Math.sin(theta)]
}
function unique(points){
 return points.reduce((selected,p)=>selected.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>2)?[...selected,p]:selected,[])
}
const radial=[],outside=[]
for(let i=0;i<5;i++){
 const turn=angle+72*i
 for(const sign of [-1,1]){
  radial.push(pos(2*sign/a,0,turn))
  outside.push(pos(sign/a,Math.SQRT2/a,turn),pos(sign/a,-Math.SQRT2/a,turn))
 }
}
assert.equal(P.index([center,...radial],params).status,'radial')
const closed=P.index([center,...unique([...radial,...outside]),[121,131]],params)
assert.equal(closed.status,'indexed')
assert.equal(closed.supported,5)
assert.equal(closed.pairs,5)
assert(closed.rows.some(r=>r.assignments.length>1))
assert.equal(new Set(closed.rows.map(r=>r.id)).size,closed.rows.length)
assert.equal(P.index([center,...radial.slice(0,4),...outside.slice(0,8)],params).status,'unresolved')

const matrix=[[2,0,0],[-2,0,0],[1,1,1],[-1,-1,-1],[1,-1,-1],[-1,1,1],[4,0,0],[-4,0,0]]
const screen=([h,k,l])=>pos(h/a,(k+l)/(Math.SQRT2*a))
const base=[center,...matrix.map(screen)]
const fit={name:'Au',count:matrix.length,axis:[0,1,-1],fittedScale:scale,rows:matrix.map((hkl,id)=>({hkl:hkl.join(' '),id}))}
const refs=[[2,0,0],[-2,0,0],[3,1,1],[-3,-1,-1],[1,-1,-1],[-1,1,1],[1,3,3],[-1,-3,-3]]
const normals=[[1,1,1],[-1,1,1]]
const twins=normals.map(n=>refs.map(v=>{
 const f=2*v.reduce((s,x,i)=>s+x*n[i],0)/3
 return screen(v.map((x,i)=>x-f*n[i]))
}))
const single=Twin.index(unique([...base,...twins[0]]),fit,params)
assert.equal(single.status,'indexed')
const joint=Twin.index(unique([...base,...twins.flat()]),fit,params)
assert.equal(joint.status,'multiple')
assert.deepEqual(joint.domains.map(v=>v.normal),normals)
assert.equal(new Set(joint.domains.flatMap(v=>v.own.map(r=>r.id))).size,joint.count)
console.log('TEM Au: two concurrent Sigma3 variants, five sectors, shared observations, and radial-only control OK')
