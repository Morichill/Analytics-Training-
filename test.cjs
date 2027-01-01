require('./tools/batch-summary-test.cjs')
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
const detect=require('./detect.js')
for(let xrd of [true,false]){
 const width=512,height=460,data=new Uint8ClampedArray(width*height*4)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const v=xrd?(Math.abs(y-405+[118,232,296].reduce((s,c)=>s+310*Math.exp(-((x-c)**2)/20),0))<2?0:255):
   [56,103,156].some(r=>Math.abs(Math.hypot(x-241,y-250)-r)<2)?220:15
  data.set([v,v,v,255],(y*width+x)*4)
 }
 let points=detect({width,height,data},xrd)
 if(!xrd){
  let [x,y]=points.shift()
  assert(Math.hypot(x-241,y-250)<2)
  points=points.map(([u,v])=>[Math.hypot(u-x,v-y)])
 }
 assert.equal(points.length,3)
 points.forEach(([u],i)=>assert(Math.abs(u-(xrd?[118,232,296]:[56,103,156])[i])<2))
}
console.log('OK: trace peaks, off-center diffraction rings')
const crypto=require('node:crypto')
for(let lang of ['ru','zh']){
 let state={}
 vm.runInNewContext(fs.readFileSync('scope/locale-'+lang+'.js','utf8'),{window:state})
 const table=state[lang+'Text']
 for(const value of Object.values(table))assert(!value.includes('▁'))
 for(const key of ['TEM','FFT','HOPG','FIB','EDS','BSE','STEM'])assert.equal(table[key],key)
 for(let item of Object.values(atlas).flat())for(let field of ['title','cap'])assert(table[item[field].trim().replace(/\s+/g,' ')])
}
for(let m of ['TEM','FIB','APT','LFM']){
 let html=fs.readFileSync('scope/'+m+'_simulator.html','utf8')
 for(let [,file] of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g))assert(fs.existsSync('scope/'+file),file)
}
if(fs.existsSync('scope/js/apt/08/08_xydetector_30.js')){
 const lines=fs.readFileSync('data.sha256','utf8').trim().split(/\r?\n/)
 assert.equal(lines.length,2701)
 for(let row of lines){
  const [hash,file]=row.split('  ')
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file)
 }
 console.log('OK: 2701 dataset digests')
}
const crystal=require('./crystal.js'),{phases,allowed}=require('./physics.js')
assert.equal(Object.keys(phases).length,72)
assert(!allowed('H',0,0,1))
assert(Math.abs(reflections('w-GaN',...p)[0].angle-32.39)<.03)
assert.deepEqual(crystal.index([[0,0],[1,1],[2,2]],200,500,.04,2),[])
for(const bg of [0,255]){
 const data=new Uint8ClampedArray(100*100*4).fill(bg)
 for(let i=3;i<data.length;i+=4)data[i]=255
 for(const x of [25,75])for(const y of [25,75])
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const n=((y+i)*100+x+j)*4
  data.fill(255-bg,n,n+3)
 }
 const pts=crystal.spots({width:100,height:100,data},.5)
 assert.deepEqual(pts[0],[50.5,50.5])
 assert.equal(pts.length,5)
}
const spots110=[[400,400]]
for(const [h,k,l] of [[1,-1,1],[1,-1,-1],[2,-2,0],[0,0,4]])for(const sign of [-1,1]){
 const u=(h-k)/Math.SQRT2/5.431,v=l/5.431,g=Math.hypot(u,v)
 const scale=sign*500*Math.tan(2*Math.asin(g*.025079/2))/.04/g
 spots110.push([400+scale*u,400-scale*v])
}
const fit=crystal.index(spots110,200,500,.04,1,'Si')[0]
assert.equal(fit.count,8)
assert.deepEqual(fit.axis.map(Math.abs).sort(),[0,1,1])
assert.equal(new Set(fit.rows.map(x=>x.hkl)).size,8)
for(const row of fit.rows)assert.equal(row.hkl.split(' ').reduce((s,h,i)=>s+h*fit.axis[i],0),0)

const {published,referenceScale}=require('./published.js')
for(const [i,sample] of published.entries()){
 const r=crystal.index(sample.points,200,500,referenceScale(sample),6,sample.phase)[0]
 assert.deepEqual(r.axis.map(Math.abs).sort(),i===1?[0,1,1]:[0,0,1])
 if(i===2)assert.equal(r.axis[2],0)
 assert.equal(r.count,[8,11,10][i])
 const held=crystal.index(sample.points.filter((_,n)=>n!==1),200,500,referenceScale(sample),6,sample.phase)[0]
 assert.equal(held.count,r.count-1)
 assert.deepEqual(held.axis.map(Math.abs).sort(),r.axis.map(Math.abs).sort())
 if(i===2)assert.equal(held.axis[2],0)
 assert(r.error<3)
 console.log('SAED',sample.phase,r.axis,r.count,r.error)
}

for(const m of ['LFM','TEM'])for(const lang of ['ru','zh']){
 const c={location:{search:'?lang='+lang,pathname:m+'_simulator'},URLSearchParams}
 c.window=c
 vm.runInNewContext(fs.readFileSync('scope/js/'+m+'_instruction_steps.js','utf8'),c)
 const before={...c}
 vm.runInNewContext(fs.readFileSync('scope/guidance.js','utf8'),c)
 for(const [k,v] of Object.entries(before))if(k.startsWith('instruction_step_')&&v){
  assert.notEqual(c[k],v,m+' '+lang+' '+k)
  assert.equal(c[k].split('onclick=').length,v.split('onclick=').length)
 }
}

const rbs=require('./rbs.js')
assert(Math.abs(rbs.factor(4,12,180)-.25)<1e-12)
assert(rbs.factor(4,197,170)>rbs.factor(4,28,170))
const beam={beam:4,E:2000,angle:170,fwhm:15}
const film={name:'GaN',depth:80,stop:.35},sub={name:'Si',depth:300,stop:.2}
const spec=layers=>rbs.spectrum({...beam,layers})
assert(spec([film,sub]).edges[2].high<spec([sub]).edges[0].high)
assert.equal(spec([film,sub]).edges[0].high,spec([{...film,depth:160}]).edges[0].high)
assert.equal(spec([{...film,depth:5000}]),null)
for(const name of Object.keys(rbs.samples)){
 const result=spec([{...film,name,x:1}])
 assert(result.points.every(p=>Number.isFinite(p[1])&&p[1]>=0&&p[1]<=100.00001))
}
console.log('OK: RBS factors, layer order, edges and finite spectra')

const ion=require('./ion.js')
const params={...beam,tilt:0,span:0,angles:1,low:0,high:2000,bins:800,dose:1e12,omega:1,res:15,flight:1,tail:0,bohr:true,method:'Σ',detector:'SSD',samples:200,seed:42,layers:[{...film,density:88},{...sub,density:50}]}
const base=ion.simulate(params)
assert.equal(base.edges.length,3)
assert.equal(base.edges[2].high,spec([film,sub]).edges[2].high)
assert(ion.cross(2,14,4,28,2000,180)>0)
const integral=r=>r.map[0].counts.reduce((s,x)=>s+x)
assert(Math.abs(integral(ion.simulate({...params,dose:2e12}))/integral(base)-2)<1e-8)
const mc={...params,method:'MC',samples:5000,tail:2,detector:'TOF'}
assert.deepEqual(ion.simulate(mc),ion.simulate(mc))
assert(Math.abs(integral(ion.simulate(mc))/integral(base)-1)<.01)
assert.equal(ion.compare(base,base.energies.map((e,i)=>[e,base.map[0].counts[i]])).relative,0)
assert.throws(()=>ion.simulate({...params,tilt:-85}))
assert.throws(()=>ion.parse('10,2\n9,5'))
const tab=ion.simulate({...params,layers:[{...params.layers[0],name:'custom',mix:'Ga:1 N:1',table:'0,0.35\n2200,0.35'}]})
assert(Math.abs(tab.edges[0].low-base.edges[0].low)<1e-8)
console.log('OK: multilayer RBS, custom stopping, Monte Carlo, TOF, spectrum comparison')

const observed=base.energies.map((e,i)=>[e,base.map[0].counts[i]])
assert.equal(ion.fitDepth(params,observed,60,100,5).depth,80)
assert(integral(ion.simulate({...params,screen:true}))<integral(base))

assert.deepEqual(crystal.millerBravais([0,1,0]),[-1,2,-1,0])
assert.deepEqual(crystal.millerBravais([0,0,1]),[0,0,0,1])
const interval=crystal.bounds(3.135,200,1)
assert(interval[0]<3.135&&interval[1]>3.135)
assert.equal(crystal.bounds(3,200,100),null)

{
 const T=require('./transport.js'),p={...T.defaults,count:200}
 const flat={...p,shape:4,height:50},g=T.grid(flat)
 assert.deepEqual(T.trace(g,[12,12,0],[0,0,1]),[{a:0,t:0,b:12},{a:1,t:12,b:22},{a:2,t:22,b:32}])
 assert.deepEqual(T.trace(g,[12,12,32],[0,0,-1]).map(q=>q.a),[2,1,0])
 assert.equal(T.trace(g,[0,0,0],[1,1,1]).at(-1).b,32)
 for(const shape of [0,1,2,3,4])assert(T.grid({...p,shape}).cells.includes(1))
 const a=T.run(p)
 assert.deepEqual(T.run(p),a)
 assert(a.spectra.every(row=>row.some(v=>v>0)))
 for(const {energies,points,order} of a.tracks){
  assert.equal(points.length,order+2)
  assert(energies.every((e,i)=>e>20&&(!i||e<=energies[i-1])))
  assert(points.flat().every(x=>x>=-1e-10&&x<=32+1e-10))
 }
 const mono={...flat,theta:180,order:1,layers:p.layers.map(x=>({...x,S:0,name:'Si'}))}
 const elastic=T.run(mono)
 assert.equal(elastic.spectra.length,1)
 for(const r of elastic.tracks)assert(Math.abs(r.energies.at(-1)-p.E*(24/32)**2)<1e-8)
 assert.equal(elastic.spectra[0].filter(x=>x>0).length,1)
 assert.equal(T.run({...p,layers:p.layers.map(x=>({...x,density:0}))}).tracks.length,0)
 assert.throws(()=>T.run({...p,cut:0}))
 console.log('3D geometry, elastic limit, energy, vacuum, reproducibility OK')
}

{
 const vm=require('node:vm'),ctx={window:{}}
 for(const code of ['ru','zh'])vm.runInNewContext(require('node:fs').readFileSync('scope/locale-'+code+'.js','utf8'),ctx)
 const {ruText,zhText}=ctx.window
 assert.deepEqual(Object.keys(ruText).sort(),Object.keys(zhText).sort())
 assert(Object.values(zhText).every(s=>s.trim()&&!s.includes('⁇')))
 assert.equal(zhText['Sample Stage'],'样品台')
 assert.equal(ruText['Milling'],'Ионное травление')
 const calls=[],canvas={canvas:{width:510,height:510},save(){},restore(){},setTransform(){},fillRect(){},fillText(s){calls.push(s)}}
 vm.runInNewContext(require('node:fs').readFileSync('scope/video.js','utf8'),ctx)
 for(const [id,n] of [['smlm_10_1',469],['smlm_10_5',1875]])for(let i=0;i<n;i++){
  for(const [lang,unit] of [['ru','с'],['zh','秒']]){
   ctx.acquisitionLabel(canvas,id,i,lang)
   assert.equal(calls.pop(),Math.floor(i/3.75)+' '+unit)
  }
  ctx.acquisitionLabel(canvas,id,i,'en')
  assert.equal(calls.length,0)
 }
 console.log('Trilingual SMLM timers and dictionary keys OK')
}

{
 const ion=require('./ion.js'),screened=require('./screened.js'),stopping=require('./stopping.js')
 const e2=.00143996455,energy=1500
 assert(Math.abs(ion.cross(2,79,4,1e15,energy,180)/(2*79*e2/(4*energy))**2-1)<1e-12)
 const goldScreen=screened.cross(2,79,4,197,energy,150,1)/ion.cross(2,79,4,197,energy,150)
 assert(goldScreen>.97&&goldScreen<.99)
 const loss=stopping.range([[0,.1],[1000,1.1]])
 const part=loss(500,85)
 assert(Math.abs(loss(part,100)-loss(500,185))<1e-9)
 assert(Math.abs(loss(500,185)-(600*Math.exp(-.185)-100))<1e-9)
 const p=require('./ion-benchmarks.js').niAu1500
 const spectrum=ion.simulate(p)
 const edge=(symbol,number)=>spectrum.edges.find(r=>r.symbol===symbol&&r.number===number).high
 assert(edge('Ni',58)>1157&&edge('Ni',58)<1161)
 assert(edge('Au')>1388)
 assert(edge('Si',28)>874&&edge('Si',28)<877)
 assert(edge('Si',30)>edge('Si',28))
 assert(spectrum.map[0].counts.every(v=>Number.isFinite(v)&&v>=0))
 console.log('Rutherford normalization, Molière, tabulated stopping, and 1.5 MeV preset OK')
}

{
 const Measure=require('./measure.js')
 const image=Uint8Array.from([0,5,10,15,20,25,30,35,40])
 assert.deepEqual(Measure.profile(image,3,3,[0,1,2,1]),[[0,15],[1,20],[2,25]])
 const diagonal=Measure.profile(image,3,3,[0,0,2,2])
 assert(Math.abs(diagonal[1][1]-40/3)<1e-10)
 assert.deepEqual(Measure.region(image,3,[2,1,1,0]),{pixels:4,mean:15,min:5,max:25})
 assert.equal(Measure.length([0,0,3,4]),5)
 const pattern=Uint8Array.from([200,0,0,200,0,200,0,200,200])
 const particles=Measure.particles(pattern,3,3,160,1,false)
 assert.deepEqual(particles.rows.map(p=>p.pixels),[2,3])
 assert.deepEqual(Measure.particles(pattern,3,3,160,3,false).rows.map(p=>p.pixels),[3])
 assert.deepEqual(Measure.particles(Uint8Array.from([0,255,255,0]),2,2,0,1,true).rows.map(p=>p.pixels),[1,1])
 const metadata={version:1,width:3,height:3,slices:2,slice:1,regions:[{name:'round trip',z:1,points:[0,0,2,2]}],scale:{units:'nm',factor:.5}}
 assert.deepEqual(Measure.session(metadata,3,3,2),{regions:metadata.regions,slice:1,scale:metadata.scale})
 assert.throws(()=>Measure.session(metadata,4,3,2))
 assert.throws(()=>Measure.session({...metadata,regions:[{name:'b',z:1,points:[0,0,3,2]}]},3,3,2))
 const output=Measure.csv([['=2+2','a,b "c"',6]])
 assert(output.startsWith(String.fromCharCode(34,39)+'=2+2'))
 assert(output.includes('"a,b ""c""",6'))
 console.log('Image calibration, line interpolation, particle connectivity, ROI validation and CSV OK')
}

{
 const P=require('./petro.js')
 const camera={x:2130,y:2700,zoom:4}
 const point=[2350,2900]
 assert.deepEqual(P.sample(camera,P.screen(camera,point)),point)
 assert.deepEqual(P.screen({...camera,zoom:2},[camera.x,camera.y]),[320,320])
 assert.deepEqual(P.screen({...camera,zoom:8},[camera.x,camera.y]),[320,320])
 assert.equal(P.frameIndex(360),0)
 assert.equal(P.frameIndex(-10),35)
 assert.equal(P.scaleBar(1),1000)
 assert.equal(P.scaleBar(4),200)
 assert.equal(P.distance([2000,2500],[3000,2500]),1000)
 assert.equal(P.readMarks([{name:'Olivine',frame:9,point},{name:'invalid',frame:999,point}]).length,1)
 const fs=require('node:fs'),crypto=require('node:crypto')
 const manifest=JSON.parse(fs.readFileSync('petro-data/manifest.json'))
 const names=new Set(manifest.items.map(x=>x.file))
 assert.equal(names.size,76)
 for(const mode of ['ppl','xpl'])for(let i=0;i<36;i++)assert(names.has(mode+String(i).padStart(2,'0')+'.jpg'))
 for(const {file,sha256} of manifest.items)assert.equal(crypto.createHash('sha256').update(fs.readFileSync('petro-data/'+file)).digest('hex'),sha256,file)
 console.log('Petrography geometry, calibration and 76 image digests OK')
}

{
 const S=require('./sic.js')
 const lines=n=>S.powder(n,1.5406).filter(r=>r.relative>=.3)
 const short=(n,hkl)=>1/S.reciprocalLength(S.cells[n],hkl)
 for(const [name,hkl,reference] of [['3C',[1,1,1],2.517],['4H',[0,0,4],2.51],['4H',[0,1,3],2.08],['6H',[0,0,6],2.51],['6H',[0,1,5],1.99]]){
  assert(Math.abs(short(name,hkl)-reference)<.02)
 }
 assert(S.intensity(S.cells['3C'],[1,0,0])<1e-8)
 assert(S.intensity(S.cells['4H'],[0,0,1])<1e-8)
 assert(S.intensity(S.cells['6H'],[0,0,3])<1e-8)
 for(const name of Object.keys(S.cells))assert.equal(S.match([35.65],lines(name),.18).count,1)
 for(const [phase,x,other] of [['4H',[34.85,35.70,38.24],'6H'],['6H',[34.18,35.74,38.21],'4H']]){
  assert.equal(S.match(x,lines(phase),.18).count,3)
  assert(S.match(x,lines(other),.18).count<3)
 }
 assert.equal(S.match([35.62,35.66],[{angle:35.64}],.18).count,1)
 const edge=S.pattern('4H','edge'),axis=S.pattern('4H','axis')
 assert(edge.every(p=>p.hkl[1]===0))
 assert(axis.every(p=>p.hkl[2]===0))
 for(const name of Object.keys(S.cells))for(const direction of ['edge','axis']){
  const points=S.pattern(name,direction)
  assert(points.every(p=>Math.abs(Math.hypot(p.x,p.y)-p.g)<1e-10))
 }
 console.log('SiC reflection conditions, d-spacings, zone geometry and diagnostic examples OK')
}

require('./tools/grains-test.cjs')
require('./tools/grains-experiment-test.cjs')
require('./tools/grains-double-test.cjs')
require('./tools/tin-test.cjs')
require('./tools/tiox-test.cjs')
require('./tools/gan-test.cjs')
require('./tools/rings-test.cjs')
require('./tools/tem-azimuth-test.cjs')
require('./tools/tem-spot-azimuth-test.cjs').check()
require('./tools/blind-test.cjs')
require('./tools/tem-markers-test.cjs')
require('./tools/au-twin-test.cjs')
require('./tools/au-penta-test.cjs')

const epidoteExperiment=require('./tools/camera-epidote-test.cjs')()
const {result:epidoteCamera,heldOut:epidoteHoldout}=epidoteExperiment
const audit=require('./tools/camera-epidote-audit.cjs')(epidoteExperiment)
assert(Math.abs(audit.processingReference-352)<.005)
assert(Math.abs(audit.fit.average-344.987)<.001)
assert(Math.abs(audit.fit.axis-audit.held.axis)<.4)
assert(audit.scalarRms>1.44&&audit.directionalRms<.43)
assert.equal(audit.directionalAccepted,13)
const natrolite=require('./tools/camera-natrolite-test.cjs')()
const {checkSeries,summary:seriesSummary}=require('./tools/camera-series-test.cjs')
const cameraSeriesReport=checkSeries(epidoteExperiment,natrolite,audit)
assert.deepEqual(seriesSummary(cameraSeriesReport),require('./camera-series.js'))
console.log('Experimental XRD–TEM calibration: natrolite '+natrolite.result.length.toFixed(2)+' mm; '+natrolite.heldOut.length+' held-out radii within 2%.')
console.log('Experimental XRD–TEM calibration: epidote '+epidoteCamera.length.toFixed(2)+' mm; '+epidoteHoldout.filter(row=>Math.abs(row.delta)<=2).length+'/'+epidoteHoldout.length+' held-out radii within 2%.')
