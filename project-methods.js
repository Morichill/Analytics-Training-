
const ProjectAnalysis=(()=>{
 const finite=(...values)=>values.every(Number.isFinite)
 const text=(value,n=240)=>typeof value==='string'&&value.length<=n
 const array=(list,max,check)=>Array.isArray(list)&&list.length<=max&&list.every(check)
 const point=(p,n=2)=>array(p,n,Number.isFinite)&&p.length===n
 const count=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 const nullable=v=>v===null||Number.isFinite(v)
 const validPhase=p=>p===''||text(p,64)&&Object.hasOwn(typeof module==='undefined'?crystalGeometry.phases:require('./physics.js').phases,p)
 // Bound the shape of stored model inputs before dispatching to an analysis engine.
 function model(p,keys,maxLayers){
  return keys.every(k=>Number.isFinite(p[k]))&&array(p.layers,maxLayers,l=>l&&text(l.name,64)&&
   finite(l.x)&&Object.keys(l).every(k=>typeof l[k]==='string'?text(l[k],2000000):Number.isFinite(l[k])))
 }
 const rangeKeys='E tilt angle span angles low high bins dose omega res flight tail samples seed beam'.split(' ')
 const transportKeys='shape size radius height shell beam E theta omega cut order count seed'.split(' ')
 const usesFile=method=>['measure','penta'].includes(method)
 const methods=['powder','pattern','spots','grains','blind','penta','gan','sic','tin','measure','petro','rbs','ion','transport','scan','lab']
 function valid(method,p){
  switch(method){
   case 'scan':
    return finite(p.low,p.high,p.strain)&&p.high>=p.low&&typeof p.fault==='boolean'&&
     (p.material===null?count(p.sample,19):!!p.material&&validPhase(p.material))
   case 'lab':
    return ['TEM','LM','FIB','APT'].includes(p.method)&&finite(p.u,p.l)&&p.u>0&&p.l>0
   case 'powder':
   case 'pattern':
    return ['angle','radius'].includes(p.mode)&&finite(p.lambda,p.kv,p.L)&&p.lambda>0&&p.kv>0&&p.L>0&&
     (method==='powder'?validPhase(p.material)&&p.material!=='':
      array(p.observed,10000,n=>Number.isFinite(n)&&n>0)&&finite(p.tolerance))
   case 'spots':
    return array(p.points,1000,point2)&&finite(p.kv,p.L,p.scale,p.tolerance,p.uncertainty)&&validPhase(p.phase)&&
     typeof p.uploaded==='boolean'&&typeof p.robust==='boolean'&&count(p.selected,9)
   case 'grains':
    return array(p.points,101,point2)&&finite(p.options?.kv,p.options?.camera,p.options?.scale,p.options?.tolerance)&&
     ['phaseA','phaseB'].every(k=>p.options[k]&&validPhase(p.options[k]))&&
     ['twin','double'].every(k=>typeof p.options[k]==='boolean')
   case 'blind':
   case 'penta':
    return array(p.points,1000,point2)&&finite(p.kv,p.L,p.scale,p.tolerance,p.uncertainty)&&
     text(p.marker,24)&&typeof p.automatic==='boolean'&&array(p.reserve,2048,point2)&&array(p.weak,2048,point2)&&
     (method==='blind'?validPhase(p.phase):typeof p.verifyWeak==='boolean'&&
      (p.diskRadius===null||finite(p.diskRadius))&&typeof p.reference==='boolean')
   case 'gan':
    return ['kim','beo'].includes(p.example)&&array(p.fields,4,s=>text(s,256))&&p.fields.length===4
   case 'sic':
    return ['tem','xrd'].includes(p.mode)&&text(p.direction,32)&&finite(p.wave,p.tolerance)&&
     array(p.observed,30,Number.isFinite)
   case 'tin':
    return p.input&&['ti','n','o','u'].every(k=>nullable(p.input[k]))&&nullable(p.wave)&&nullable(p.tol)&&
     p.peaks&&Object.keys(p.peaks).length<=16&&Object.values(p.peaks).every(nullable)&&text(p.origin,64)
   case 'measure':
    return count(p.w,8e6)&&count(p.h,8e6)&&p.w*p.h>0&&p.w*p.h<=8e6&&
     count(p.slice,127)&&text(p.name)&&point(p.coords,4)&&p.scale&&p.scale.factor>0&&p.scale.factor<=1e12&&
     ['px','nm','µm','mm'].includes(p.scale.units)&&array(p.frames,128,z=>count(z,127))&&
     new Set(p.frames).size===p.frames.length&&p.frames.includes(p.slice)&&p.frames.length*p.w*p.h<=32e6&&
     array(p.rois,500,r=>r&&text(r.name,80)&&p.frames.includes(r.z)&&point(r.points,4))&&
     [p.coords,...p.rois.map(r=>r.points)].every(coords=>coords.every((v,i)=>count(v,(i%2?p.h:p.w)-1)))&&
     (p.particles===null||count(p.particles?.threshold,255)&&Number.isSafeInteger(p.particles.min)&&p.particles.min>=1&&typeof p.particles.dark==='boolean')
   case 'petro':
    return point2(p.a)&&point2(p.b)&&count(p.frame,35)&&array(p.marks,200,m=>m&&text(m.name,80)&&count(m.frame,35)&&point2(m.point))
   case 'rbs':
    return model(p,['E','angle','fwhm','beam'],2)&&p.layers.length===2
   case 'ion':
    return p.config&&model(p.config,rangeKeys,12)&&count(p.selected,99)&&
     (p.fit===null||p.fit&&finite(p.fit.before,p.fit.min,p.fit.max)&&text(p.experimental,2000000))&&
     (p.experimental===null||text(p.experimental,2000000))
   case 'transport':
    return p.config&&model(p.config,transportKeys,3)&&(p.experimental===null||text(p.experimental,2000000))
  }
  return false
 }
 const point2=p=>point(p)
 function table(columns,rows){
  return {columns:columns.split(','),rows:rows.map(row=>row.map(value=>value??null))}
 }
 function scanLines(p){
  return reflections(p.material,1.5406,200,500).map(r=>{
   const d=r.d*(1+p.strain/100)
   return {...r,d,angle:360/Math.PI*Math.asin(1.5406/(2*d)),radius:500*Math.tan(2*Math.asin(wavelength(200)/(2*d)))}
  }).filter(r=>r.angle>=p.low&&r.angle<=p.high)
 }
 function scan(p){
  if(p.material)return table('hkl,d_A,two_theta_deg,radius_mm',
   scanLines(p).map(r=>[r.hkl,r.d,r.angle,r.radius*(p.fault?1.05:1)]))
  return table('two_theta_deg,intensity',x_data.map((x,i)=>[x,y_data[p.sample][i]?.[0]])
   .filter(([x,y])=>x>=p.low&&x<=p.high&&finite(y)))
 }
 function lab({method,u,l}){
  let rows
  if(method==='TEM')rows=reflections('Si',1.5406,u,l).map(r=>[r.hkl,r.radius,'mm'])
  else if(method==='APT')rows=[12,16,27,28,56].map(m=>[String(m),l*1e6*Math.sqrt(m*1.66054e-27/(2*1.60218e-19*u*1000)),'ns'])
  else if(method==='FIB'){
   const ions=u*l*1e-12/1.60218e-19
   rows=[['depth',ions*2/5e10,'µm']]
  }else rows=[['Rayleigh',.61*l/u,'nm']]
  return table('quantity,value,unit',rows)
 }
 function powder(p,rows=reflections(p.material,p.lambda,p.kv,p.L).filter(r=>finite(r[p.mode]))){
  return table(p.mode==='angle'?'hkl,d_A,two_theta_deg':'hkl,d_A,radius_mm',rows.map(r=>[r.hkl,r.d,r[p.mode]]))
 }
 function pattern(p,hits=rank(p.observed,p.mode,[p.lambda,p.kv,p.L],p.tolerance)){
  return table('phase,matches,observations,mean_error_percent',hits.map(r=>[r.name,r.count,p.observed.length,r.error]))
 }
 function solveSpots(p){
  const {points,kv,L,scale,tolerance,phase,robust,uploaded,uncertainty}=p
  return uploaded&&!phase?BlindTEM.search(points,{kv,L,scale,tolerance,uncertainty,automatic:true}).candidates:
   Crystal.index(points,kv,L,scale,tolerance,phase,robust)
 }
 function spots(p,hit=solveSpots(p)[p.selected]){
  return table('phase,zone,zone4,U_kV,L_mm,mm_per_pixel,x_px,y_px,hkl,d_A,error_pct,d_min_A,d_max_A,scale_error_pct',p.points.map(([x,y],i)=>{
   const row=hit?.rows.find(r=>r.id===i-1),range=row&&Crystal.bounds(row.d,p.kv,p.uncertainty)
   return [hit?.name,hit?.axis.join(' '),hit&&crystalGeometry.phases[hit.name][1]==='H'?Crystal.millerBravais(hit.axis).join(' '):'',
    p.kv,p.L,p.scale,x,y,i?row?.hkl:'0 0 0',row?.d,row?100*row.err:null,range?.[0],range?.[1],p.uncertainty]
  }))
 }
 function grains(p,result=Grains.index(p.points,p.options)){
  const {points,options:{phaseA,phaseB}}=p
  const rows=result.rows.map(row=>[row.id+1,...points[row.id+1],row.double?null:row.d,row.group,
   phaseA,row.a?.hkl,row.a?row.a.err*100:null,phaseB,row.b?.hkl,row.b?row.b.err*100:null,
   row.double?.a.spot,row.double?.a.hkl,row.double?.b.spot,row.double?.b.hkl,
   row.double?row.double.fittedError*100:null,row.double?row.double.measuredError*100:null,row.double?.paths])
  return table('spot,x_display_px,y_display_px,d_angstrom,assignment,phase_a,hkl_a,error_a_percent,phase_b,hkl_b,error_b_percent,sum_parent_a,sum_hkl_a,sum_parent_b,sum_hkl_b,sum_fit_error_percent,sum_measured_error_percent,sum_paths',
   [[0,...points[0],null,'direct_beam',...Array(13).fill(null)],...rows])
 }

 function blind(p,result=BlindTEM.search(p.points,p)){
  const rows=result.candidates.flatMap(hit=>{
   const main=new Map(hit.rows.map(row=>[row.id,row]))
   const twin=hit.twin
   const domains=twin?.status==='multiple'?twin.domains:twin?.best?[twin.best]:[]
   return [
    ['candidate',hit.name,hit.axis.join(' '),null,null,null,null,null,hit.error,hit.fittedScale,result.status,
     result.plausible.includes(hit),hit.count,result.observed,hit.directions,twin?.status],
    ...p.points.map(([x,y],i)=>{
     const r=main.get(i-1)
     return [i===0?'center':r?'main':'unassigned',hit.name,hit.axis.join(' '),i,x,y,r?.hkl,r?.d,r?r.err*100:null,
      hit.fittedScale,null,null,null,null,null,null]
    }),
    ...domains.flatMap((domain,i)=>domain.rows.concat(domain.shared).map(r=>[
     'twin',hit.name,domain.axis.join(' '),r.id+1,...(r.point??p.points[r.id+1]),r.hkl,r.d,r.err*100,hit.fittedScale,
     null,null,null,null,domain.directions,twin.status,i+1,domain.normal.join(' '),domain.angle,!!r.heldOut
    ]))
   ].map(row=>[...row,...Array(20-row.length).fill(null)])
  })
  return table('kind,phase,zone,spot,x_px,y_px,hkl,d_A,error_pct,mm_per_pixel,status,plausible,matches,total,directions,twin_status,domain,twin_plane,twin_angle_deg,twin_held_out',rows)
 }
 function penta(p,result,match){
  const summary=[match?'reference_match':result.status,match?.domains??result.supported,result.verification,result.detector,
   match?.inner,match?.outer,result.outerMargin,result.innerMargin,result.controls?.join('|'),result.controlAngles?.join('|'),result.outerAngleOffset]
  const rows=match?[]:result.rows||[]
  return table('status,supported,verification,detector,reference_inner,reference_outer,outer_margin,inner_margin,rotated_controls,control_angles_deg,outer_offset_deg,spot,x_px,y_px,domains,hkl,error_pct,evidence,snr,cx_px,cy_px,mm_per_px',
   [[...summary,...Array(11).fill(null)],...rows.map((r,i)=>[...summary,i+1,...r.point,r.assignments.map(a=>a.domain+1).join('|'),
    r.assignments.map(a=>a.hkl).join('|'),100*r.error,r.evidence,r.snr,...result.origin,result.fittedScale])])
 }
 async function replayPenta(p,file){
  const url=URL.createObjectURL(file)
  try{
   const source=await ProjectReplay.image(url)
   const {cyclic}=p.automatic?TEMMarkers.fromImage(source,undefined,p.diskRadius??undefined):{}
   const result=AuPenta.index(p.points,{...p,cyclic})
   const reference=p.reference&&result.status==='unresolved'?await AuStarReference.load():null
   return penta(p,result,reference&&AuStarReference.compare(source,reference,p))
  }finally{URL.revokeObjectURL(url)}
 }
 function gan(p,fit=GaNZones.measure(GaNZones.examples[p.example])){
  const G=GaNZones,{points}=G.examples[p.example]
  const [a,b,c,d]=p.fields.map((value,i)=>G.parse(value,i>=2))
  const comparison=a.error||b.error?null:G.compare(a.three,b.three)
  const rows=fit.rows.map(r=>['spot',r.id+1,...points[r.id+1],fit.axis.join(' '),Crystal.millerBravais(fit.axis).join(' '),
   r.hkl,G.parse(r.hkl,true).four.join(' '),r.d,r.err*100,null,null,null,null])
  rows.push(['compare',null,null,null,a.three?.join(' '),a.four?.join(' '),b.three?.join(' '),b.four?.join(' '),null,null,
   comparison?.status??a.error??b.error,comparison?.angle,null,null])
  for(const [i,plane] of [c,d].entries()){
   const check=a.error||plane.error?null:G.check(a,plane)
   rows.push(['plane',i+1,null,null,a.three?.join(' '),a.four?.join(' '),plane.three?.join(' '),plane.four?.join(' '),plane.d,null,
    plane.error??(plane.allowed?'allowed':'extinct'),null,check?.three,check?.four])
  }
  return table('kind,spot,x_px,y_px,zone_3,zone_4,hkl,hkil,d_angstrom,residual_percent,status,direction_angle_deg,zone_law_3,zone_law_4',rows)
 }
 function sicData(p,names=Object.keys(SiC.cells)){
  return Object.fromEntries(names.map(name=>[name,p.mode==='xrd'?SiC.powder(name,p.wave,20,90):SiC.pattern(name,p.direction)]))
 }
 function sicScores(p,data){
  if(p.mode!=='xrd'||!p.observed.length)return []
  return Object.entries(data).map(([name,rows])=>({name,...SiC.match(p.observed,rows.filter(r=>r.relative>=.3),p.tolerance)}))
   .sort((a,b)=>b.count-a.count||(a.rms??Infinity)-(b.rms??Infinity))
 }
 function sic(p,data=sicData(p)){
  if(p.mode==='tem')return table('polytype,view,h,k,l,gx_inv_A,gy_inv_A,d_A',
   Object.entries(data).flatMap(([name,rows])=>rows.map(r=>[name,p.direction,...r.hkl,r.x,r.y,1/r.g])))
  const rows=Object.entries(data).flatMap(([name,rows])=>rows.map(r=>['line',name,r.angle,r.d,r.indices.map(h=>'('+h.join(' ')+')').join(' '),
   r.multiplicity,r.relative,null,null,null]))
  for(const score of sicScores(p,data))rows.push(['match',score.name,null,null,null,null,null,score.count,p.observed.length,score.rms])
  return table('kind,polytype,two_theta_deg,d_A,hkl,multiplicity,relative_percent,matched,observed,rms_deg',rows)
 }
 function tin(p,e=TiNLab.eds(p.input),x=TiNLab.xrd(p.peaks,p.wave,p.tol),r=TiNLab.compare(e,x)){
  return table('status,ti_at_percent,n_at_percent,o_at_percent,eds_allowance_points,eds_ratio,eds_min,eds_max,wavelength_angstrom,angle_allowance_deg,hkl,angle_deg,a_angstrom,a_min,a_max,xrd_x_min,xrd_x_max,overlap_min,overlap_max,origin',
   x.rows.map(peak=>[r.status,p.input.ti,p.input.n,p.input.o,p.input.u,e?.x,...(e?.range||[null,null]),p.wave,p.tol,peak.hkl,
    peak.measured,peak.a,...peak.range,...(x.range||[null,null]),...(r.range||[null,null]),p.origin]))
 }
 function measure(p,grays,result){
  const M=Measure,{w,h,slice,name,coords,scale:{factor,units},particles,rois}=p,gray=grays.get(slice)
  const rows=M.profile(gray,w,h,coords).map(([distance,intensity])=>['profile',slice+1,name,...coords,distance*factor,null,intensity,units])
  if(particles&&result===undefined)result=M.particles(gray,w,h,particles.threshold,particles.min,particles.dark)
  for(const r of result?.rows??[])rows.push(['particle',slice+1,name,r.x,r.y,null,null,null,r.pixels*factor**2,r.mean,units])
  const stats=M.region(gray,w,coords)
  rows.push(['region',slice+1,name,...coords,M.length(coords)*factor,stats.pixels*factor**2,stats.mean,units])
  for(const r of rois){
   const s=M.region(grays.get(r.z),w,r.points)
   rows.push(['roi',r.z+1,r.name,...r.points,null,s.pixels*factor**2,s.mean,units])
  }
  return table('kind,slice,name,x1_px,y1_px,x2_px,y2_px,distance,area,value,units',rows)
 }
 async function replayMeasure(p,file){
  const size=p.w*p.h
  if(file.size!==size*p.frames.length)throw Error('wrong input size')
  const bytes=new Uint8Array(await file.arrayBuffer())
  const grays=new Map(p.frames.map((z,i)=>[z,bytes.subarray(i*size,(i+1)*size)]))
  return measure(p,grays)
 }
 function petro(p){
  const rows=[['distance',p.frame*10,null,...p.a,...p.b,Math.hypot(p.a[0]-p.b[0],p.a[1]-p.b[1])],
   ...p.marks.map(m=>['marker',m.frame*10,m.name,...m.point,null,null,null])]
  return table('kind,angle_deg,name,x_um,y_um,end_x_um,end_y_um,distance_um',rows)
 }
 function rbs(p,result=(typeof module==='undefined'?RBS:require('./rbs')).spectrum(p)){
  return table('kind,energy_keV,relative_yield_percent,layer,element,K,min_keV,max_keV',[
   ...result.points.map(([e,y])=>['spectrum',e,y,null,null,null,null,null]),
   ...result.edges.map(r=>['edge',null,null,r.layer,r.symbol,r.K,r.low,r.high])
  ])
 }
 function ionMapBuffer(result){
  const n=result.energies.length,m=result.map.length,stride=(n+1)*8
  const buffer=new ArrayBuffer(8+8*n+m*stride),out=new DataView(buffer)
  out.setUint32(0,n,true);out.setUint32(4,m,true)
  result.energies.forEach((value,i)=>out.setFloat64(8+8*i,value,true))
  result.map.forEach(({theta,counts},i)=>{
   const start=8+8*n+i*stride
   out.setFloat64(start,theta,true)
   counts.forEach((count,j)=>out.setFloat64(start+8+8*j,count,true))
  })
  return buffer
 }
 function ion(p,result,fit){
  const experimental=p.experimental?Ion.parse(p.experimental):null
  if(!result){
   let config=p.config
   if(p.fit){
    config={...config,layers:config.layers.map((l,i)=>i===0?{...l,depth:p.fit.before}:l)}
    fit=Ion.fitDepth(config,experimental,p.fit.min,p.fit.max)
    config.layers[0].depth=fit.depth
   }
   result=Ion.simulate(config)
  }
  const row=result.map[p.selected]
  const rows=result.energies.map((e,i)=>['spectrum',row.theta,e,row.counts[i],null,null,null,null,null,null])
  for(const r of result.map)rows.push(['angle',r.theta,null,r.counts.reduce((sum,n)=>sum+n,0),null,null,null,null,null,Math.max(...r.counts)])
  for(const r of row.limits)rows.push(['edge',row.theta,null,null,r.layer,r.symbol,r.K,r.low,r.high,r.number])
  if(experimental){
   try{
    const c=Ion.compare({energies:result.energies,map:[row]},experimental)
    if(finite(c.scale,c.relative))rows.push(['reference',row.theta,null,null,null,null,null,null,c.scale,c.relative])
   }catch{/* No overlapping experimental signal. */}
  }
  if(fit)rows.push(['fit',p.config.angle,null,null,1,null,null,null,fit.depth,fit.relative])
  return {...table('kind,angle_deg,energy_keV,counts,layer,element,K,min_keV,max_keV,metric',rows),map:ionMapBuffer(result)}
 }
 function transport(p,result=Transport.run(p.config)){
  const {spectra,tracks}=result,E=p.config.E
  const rows=Array.from(spectra[0],(_,i)=>['spectrum',(i+.5)*E/spectra[0].length,
   ...Array.from({length:6},(_,order)=>spectra[order]?.[i]),null,null,null,null,null,null,null,null,null])
  for(const [i,track] of tracks.entries())for(const [j,point] of track.points.entries())
   rows.push(['track',track.energies[j-1],...Array(6).fill(null),i+1,track.order,j,...point,track.score,null,null])
  if(p.experimental){
   const energies=Array.from(spectra[0],(_,i)=>(i+.5)*E/spectra[0].length)
   const counts=spectra[0].map((_,i)=>spectra.reduce((n,r)=>n+r[i],0))
   try{
    const c=Ion.compare({energies,map:[{counts}]},Ion.parse(p.experimental))
    if(c.scale>0&&finite(c.relative))rows.push(['reference',...Array(14).fill(null),c.scale,c.relative])
   }catch{/* No overlapping experimental signal. */}
  }
  return table('kind,energy_keV,order_1,order_2,order_3,order_4,order_5,order_6,track,track_order,vertex,x_voxel,y_voxel,z_voxel,weight,reference_scale,reference_rms',rows)
 }
 const calculators={scan,lab,powder,pattern,spots,grains,blind,penta:replayPenta,gan,sic,tin,measure:replayMeasure,petro,rbs,ion,transport}
 function run(method,p,file){return calculators[method](p,file??undefined)}
 function capture(method,source,params,result,inputFile){
  return result.rows.length?{method,source:source.slice(0,256),...result,recipe:{version:1,params},inputFile}:null
 }
 function csv(result){return Measure.csv([result.columns,...result.rows])}
 return {methods,usesFile,valid,run,capture,csv,scan,scanLines,lab,powder,pattern,solveSpots,spots,grains,blind,penta,gan,sicData,sicScores,sic,tin,measure,petro,rbs,ion,transport}
})()

if(typeof module!=='undefined')module.exports=ProjectAnalysis
