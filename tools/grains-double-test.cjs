const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const G=require('../grains.js')
const D=require('../grains-data.js')

const image=fs.readFileSync(path.join(__dirname,'../grain-reference/si-film-011.png'))
assert.deepEqual(Buffer.from(D.film011.image.split(',')[1],'base64'),image)
assert.equal(createHash('sha256').update(image).digest('hex'),'8829a66b4c14714f48fa1b3ca57ab97c2fed2a0b9d1fe912abb10a24c5be5ca5')

function verify(points,parameters){
 const before=G.index(points,parameters),after=G.index(points,{...parameters,double:true})
 assert.equal(after.status,before.status)
 assert.equal(after.covered,before.covered)
 for(const row of after.rows||[]){
  const original=before.rows.find(r=>r.id===row.id)
  if(row.group!=='double'){
   assert.deepEqual(row,original)
   continue
  }
  assert.equal(original.group,'unassigned')
  assert.equal(row.a,undefined)
  assert.equal(row.b,undefined)
  for(const key of ['a','b']){
   const parent=after.rows.find(r=>r.id===row.double[key].spot-1)
   assert.equal(parent.group,key)
   assert.equal(parent[key].hkl,row.double[key].hkl)
  }
  assert(row.double.paths>=1)
  assert(Math.max(row.double.measuredError,row.double.fittedError)<=parameters.tolerance/100)
 }
 return after
}
const example=G.example('double')
const sums=verify(example.points.map(p=>p.xy),example)
assert.equal(sums.doubleCount,8)
assert.deepEqual(sums.rows.filter(r=>r.group==='double').map(r=>r.id),
 example.points.slice(1).flatMap((p,i)=>p.group==='double'?[i]:[]))
const control=G.example('same')
assert.equal(verify(control.points.map(p=>p.xy),control).doubleCount,0)

const wire=D.siWire,result=verify([wire.center,...wire.spots.map(([x,y])=>[x,y])],wire.parameters)
assert.equal(result.doubleCount,11)
assert.equal(result.covered,19)
for(const row of result.rows.filter(r=>r.group==='double'))assert.equal(wire.spots[row.id][2],'extra')
const film=D.siFilm,unresolved=verify([film.center,...film.spots.map(([x,y])=>[x,y])],film.parameters)
assert.equal(unresolved.status,'unresolved')
assert.equal(unresolved.rows,undefined)
console.log('Si double diffraction: supported parents, direct priority, 11 published extra spots and unresolved control OK')
