const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const B=require('../blind'),D=require('../blind-data')
const {reciprocal,phases,wavelength}=require('../physics')

function check(sample,name,matchCount,axis){
 const measured=B.search(sample.points,sample)
 assert.equal(measured.status,'ambiguous')
 const candidate=measured.plausible.find(hit=>hit.name===name)
 assert(candidate,name+' should be among plausible candidates')
 assert.equal(candidate.count,matchCount)
 assert.deepEqual(candidate.axis.map(x=>Math.abs(x)),axis)
 assert(Math.abs(candidate.offset)<=sample.uncertainty)
 assert(measured.plausible.length>1)
 return candidate
}
check(D.A,'w-GaN',18,[0,0,1])
assert.equal(createHash('sha256').update(readFileSync(join(__dirname,'..',D.B.image))).digest('hex'),
 'addeac2cf459e1042b40d83ae092d6ed9101d4f3e32fc1e32e050afac697042e')
const twin=check(D.B,'Au',5,[1,1,0])
assert.deepEqual(twin.rows.map(row=>row.id).sort(),[0,1,2,3,4])
const cu=check(D.C,'Cu',7,[0,0,1])
const equivalent=check(D.C,'c-BN',7,[0,0,1])
assert.equal(cu.error,equivalent.error)
check(D.D,'Si',10,[0,1,1])

const {kv,L,scale}=D.A
const points=[[200,200]]
// Six off-lattice near-center marks cannot exclude the six true directions from the seed pair search.
for(let i=0;i<6;i++)points.push([200+12*Math.cos(i*.38),200+12*Math.sin(i*.38)])
for(const [h,k] of [[2,0],[0,2],[2,2],[4,2],[2,4],[4,-2]]){
 const [x,y]=reciprocal(phases.Cu,h,k,0),g=Math.hypot(x,y)
 const r=L*Math.tan(2*Math.asin(g*wavelength(kv)/2))/scale
 points.push([200+r*x/g,200-r*y/g],[200-r*x/g,200+r*y/g])
}
const noisy=B.search(points,{kv,L,scale,tolerance:.75})
assert.equal(noisy.status,'ambiguous')
assert.equal(noisy.plausible.find(hit=>hit.name==='Cu').count,12)
assert.equal(noisy.plausible.find(hit=>hit.name==='c-BN').count,12)
assert.equal(B.search([[0,0],[1,1],[2,2],[3,3],[4,4]],D.A).status,'insufficient')
assert.equal(B.search([[0,0],[1,1],[2,1.5],[3,-2],[4,4]],D.A).status,'unresolved')
assert.equal(B.search(D.A.points,{...D.A,scale:NaN}).status,'invalid')
console.log('TEM blind index: four published panels, calibrated alternatives, Au twins, noise and rejection OK')
