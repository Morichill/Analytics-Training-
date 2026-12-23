const assert=require('node:assert/strict')
const G=require('../grains.js')

function verify(mode){
 const e=G.example(mode)
 const points=e.points.map(({xy:[x,y]},i)=>i?[x+.45*Math.sin(i),y+.45*Math.cos(i)]:[x+.12,y-.14])
 const result=G.index(points,e)
 assert.equal(result.status,'resolved',mode)
 const a=result.rows.filter(row=>row.group==='a')
 const swapped=e.points[a[0].id+1].group==='b'
 for(const row of result.rows){
  const expected=e.points[row.id+1].group
  assert.equal(row.group,swapped&&['a','b'].includes(expected)?(expected==='a'?'b':'a'):expected,mode+' spot '+row.id)
 }
 assert(result.covered>=result.single+4)
 assert(result.error<.01)
 assert(result.rows.every(row=>row.group!=='shared'||row.a?.hkl&&row.b?.hkl))
 return result
}
for(const mode of ['same','mixed','gan','shared'])verify(mode)
const one=G.example('single'),xy=one.points.map(p=>p.xy)
assert.equal(G.index(xy,one).status,'unresolved')
assert.equal(G.index(xy.slice(0,8),one).status,'insufficient')
assert.equal(G.index(xy,{...one,tolerance:4.1}).status,'invalid')
const mixed=G.example('mixed'),mp=mixed.points.map(p=>p.xy)
assert.equal(G.index(mp,{...mixed,scale:mixed.scale*1.29}).status,'unresolved')
assert.equal(G.index(mp.map(([x,y])=>[x/2,y/2]),{...mixed,scale:mixed.scale*2}).covered,mp.length-3)
console.log('TEM grains: noisy same and mixed phases, shared spots, single grain, calibration and resampling OK')
