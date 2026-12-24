const assert=require('node:assert/strict')
const Twin=require('../au-twin')
const {phases,wavelength}=require('../physics')

const kv=200,L=500,scale=.08,tolerance=3,lambda=wavelength(kv),[a]=phases.Au
const axis=[0,1,-1],center=[150,150]
function spot([h,k,l],twin=false){
 const sum=twin?2*(h+k+l)/3:0
 const x=(h-sum)/a,y=(k+l-2*sum)/(Math.SQRT2*a),g=Math.hypot(x,y)
 const r=L*Math.tan(2*Math.asin(g*lambda/2))/scale
 return [center[0]+r*x/g,center[1]-r*y/g]
}
const main=[[2,0,0],[-2,0,0],[1,1,1],[-1,-1,-1],[1,-1,-1],[-1,1,1],[4,0,0],[-4,0,0]]
const base=[center,...main.map(hkl=>spot(hkl))]
const fit={name:'Au',count:main.length,axis,fittedScale:scale,rows:main.map((hkl,id)=>({hkl:hkl.join(' '),id}))}
const params={kv,L,tolerance}
const pair=[[1,-1,-1],[-1,1,1]].map(hkl=>spot(hkl,true))
const second=[[2,0,0],[-2,0,0]].map(hkl=>spot(hkl,true))
assert.equal(Twin.index(base,fit,params).status,'insufficient')
assert.equal(Twin.index([...base,pair[0],[184,152]],fit,params).status,'unresolved')
const weak=Twin.index(base.concat(pair),fit,params)
assert.equal(weak.status,'pair')
assert.deepEqual(weak.best.normal,[1,1,1])
assert.equal(weak.best.shared.length,2)
assert.equal(weak.best.directions,1)
const heldOut=Twin.index(base.concat(pair),fit,{...params,weak:[second[0],...pair,base[1]]})
assert.equal(heldOut.status,'indexed')
assert.equal(heldOut.best.directions,2)
assert(heldOut.best.angle>50&&heldOut.best.angle<60)
assert.deepEqual(heldOut.best.rows.filter(r=>r.heldOut).map(r=>r.hkl),['2 0 0'])
assert.equal(Twin.index(base.concat(pair),fit,{...params,weak:[spot([2,-2,-2],true)]}).status,'pair')
assert.equal(Twin.index([...base,pair[0]],fit,{...params,weak:[pair[1],second[0]]}).status,'insufficient')
const strong=Twin.index(base.concat(pair,second,[[184,152]]),fit,params)
assert.equal(strong.status,'indexed')
assert.equal(strong.best.directions,2)
assert.deepEqual(strong.best.rows.map(r=>r.id),[8,9,10,11])
assert.equal(Twin.index(base,fit,{...params,reserve:[pair[0],second[0]]}).status,'unresolved')
assert.equal(Twin.index(base,fit,{...params,reserve:pair}).status,'pair')
assert.equal(Twin.index(base.concat(pair),{...fit,name:'Ag'},params).status,'insufficient')
console.log('TEM Au Σ3: one direction, two directions, common spots, noise, reserve evidence and phase guard OK')
