const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const M=require('../tiox.js')
const {samples}=require('../tiox-data.js')
const trace=require('../tiox-profile.js')
const expected={
 p25:['mixture',['anatase','rutile'],12],
 p25trace:['mixture',['anatase','rutile'],9],
 s1017:['single',['tio'],3],
 s1018:['single',['tio'],3],
 s1023:['single',['anatase'],2],
 ti2o3:['single',['ti2o3'],7],
 ti4o7:['single',['ti4o7'],3],
 brookite:['single',['brookite'],5],
 shared:['insufficient',[],undefined]
}
for(const [id,d] of Object.entries(samples)){
 const observed=d.profile?M.detect(trace,d.threshold):d.peaks
 const r=M.index(observed,{wavelength:d.wave,tolerance:d.tolerance})
 assert.deepEqual([r.status,r.selected,r.coverage],expected[id],id)
 for(const selected of r.selected){
  const indices=r.assignments.flatMap(row=>row.matches.filter(m=>m.phase===selected).map(m=>m.hkl+'/'+m.angle))
  assert.equal(new Set(indices).size,indices.length)
 }
}
assert.deepEqual(M.index([25.3]).candidates.map(p=>p.id).sort(),['anatase','brookite'])
assert.equal(M.index([7,9,13,16]).status,'unresolved')
const d=samples.s1017,p=M.index(d.peaks.map(x=>x+.31),{wavelength:d.wave,tolerance:.2,zero:.31})
assert.deepEqual(p.selected,['tio'])
assert.equal(M.index([25.30,25.30]).status,'insufficient')
assert.equal(M.index([25.3,NaN]).status,'invalid')
const csv='2theta,intensity\n'+trace.map(p=>p.join(',')).join('\n')+'\n'
assert.equal(trace.length,694)
assert.deepEqual(M.parseProfile(csv),trace)
assert.equal(M.parseProfile(csv+'20,5\n'),null)
const digest=createHash('sha256').update(csv).digest('hex')
assert.equal(digest,'426983d1055382b0a14cb77799dc58abdc1f5e05c2f3e000914f33a70d622f46')
console.log('TiOx: six phase references, published peak lists, digitized P25 profile and guards OK')
