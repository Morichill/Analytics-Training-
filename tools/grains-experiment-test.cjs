const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const G=require('../grains.js')
const {millerBravais}=require('../crystal.js')
const data=require('../grains-data.js')

const index=({center,spots,parameters})=>G.index([center,...spots.map(([x,y])=>[x,y])],parameters)
const family=axis=>axis.map(Math.abs).sort((a,b)=>a-b)
const image=fs.readFileSync(path.join(__dirname,'../grain-reference/si-nanowire.png'))
assert.deepEqual(Buffer.from(data.image.split(',')[1],'base64'),image)
assert.equal(createHash('sha256').update(image).digest('hex'),'28a1f2a9511ecc3951c37cc0880a0fb907af933ce536cd40e5d756e23f3b05ef')

const si=index(data.siWire)
assert.equal(si.status,'partial')
assert.equal(si.covered,19)
assert.equal(si.single,14)
for(const hit of [si.a,si.b])assert.deepEqual(family(hit.axis),[1,2,3])
for(const row of si.rows){
 const expected=data.siWire.spots[row.id][2]
 if(expected==='extra')assert.equal(row.group,'unassigned')
}
assert.equal(si.rows.filter(row=>row.group==='shared').length,6)
assert.equal(index(data.siFilm).status,'unresolved')

const mg=index(data.mgDistinct)
assert.equal(mg.status,'partial')
assert.equal(mg.covered,14)
assert.equal(mg.single,8)
for(const hit of [mg.a,mg.b])assert.deepEqual(family(millerBravais(hit.axis)),[0,1,1,2])
for(const row of mg.rows.slice(-2))assert.equal(row.group,'unassigned') // Published 0001 spots are kinematically forbidden.
assert.equal(index(data.mgCoincident).status,'unresolved')

const synthetic=G.example('same')
assert.equal(G.index(synthetic.points.map(p=>p.xy),{...synthetic,twin:true}).status,'unresolved')
console.log('Experimental TEM: Si Sigma3 and Mg separated, extra spots excluded, sparse and coincident controls unresolved')
