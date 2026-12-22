const {reflections,rank}=require('./physics.js'),assert=require('node:assert')
const p=[1.5406,200,500],si=reflections('Si',...p)
assert(Math.abs(si[0].angle-28.44)<.02)
assert(Math.abs(si[0].radius-4)<.01)
assert.equal(si[1].hkl,'2 2 0')
assert.equal(reflections('α-Fe',...p)[0].hkl,'1 1 0')
for(let mode of ['angle','radius'])assert.equal(rank(si.slice(0,5).map(x=>x[mode]),mode,p,1)[0].name,'Si')
assert.equal(rank([28.44,28.44],'angle',p,1)[0].count,1)
const fs=require('node:fs'),vm=require('node:vm')
const atlas=vm.runInNewContext(fs.readFileSync('catalog.js','utf8')+';atlas')
assert.equal(Object.keys(atlas).length,8)
for(const rows of Object.values(atlas)){
 assert.equal(rows.length,20)
 assert.equal(new Set(rows.map(r=>r.id)).size,20)
 for(const x of rows){
  assert(x.cap&&x.title&&x.authorString&&x.license.startsWith('creativecommons.org/licenses/by/'))
  assert(fs.statSync(x.path).size>500)
 }
}
const data=vm.runInNewContext(fs.readFileSync('scope/js/XRD_data.js','utf8')+';({x_data,y_data})')
assert.equal(data.y_data.length,20)
for(let series of data.y_data)assert.equal(series.length,data.x_data.length)
for(let m of ['SEM','XRD','EDS','SPM']){
 let html=fs.readFileSync('scope/'+m+'_simulator.html','utf8')
 for(let [,file] of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g))assert(fs.existsSync('scope/'+file),file)
}
console.log('OK: diffraction, 160 atlas entries, 20 profiles, simulator imports')
