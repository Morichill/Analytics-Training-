const ProjectReplay=(()=>{
 const analysis=typeof module==='undefined'?ProjectAnalysis:require('./project-methods')
 const finite=(...values)=>values.every(Number.isFinite)
 const text=(value,n)=>typeof value==='string'&&value.length<=n
 const cameraColumns='line,angle_deg,tem_radius,radius_unit,radius_mm,d_A,pair_length_mm,delta_pct,agrees,voltage_kV,xrd_wavelength_A,mm_per_input_unit,nominal_length_mm,tolerance_pct,estimated_length_mm,xrd_input,hkl'.split(',')
 const xrdColumns='two_theta_deg,status,phase,hkl,reference_deg,residual_deg,wavelength_angstrom,allowance_deg,zero_offset_deg,source'.split(',')
 const ringColumns='ring,x_px,y_px,corrected_x_px,corrected_y_px,cx_px,cy_px,a_px,b_px,angle_deg,ellipticity_percent'.split(',')
 function valid(entry){
  const recipe=entry.recipe
  if(recipe===undefined)return true
  if(recipe?.version!==1||!recipe.params||typeof recipe.params!=='object')return false
  const p=recipe.params
  if(analysis.methods.includes(entry.method)){
   const linked=analysis.usesFile(entry.method)?entry.files.some(file=>file.hash===recipe.hash):recipe.hash===undefined
   const expected=entry.method==='ion'?entry.files.some(file=>file.hash===recipe.expectedHash):recipe.expectedHash===undefined
   return linked&&expected&&analysis.valid(entry.method,p)
  }
  if(entry.method==='camera'){
   return recipe.hash===undefined&&['spacing','angle'].includes(p.input)&&['mm','px'].includes(p.unit)&&
    finite(p.kv,p.scale,p.nominal,p.tolerance)&&(p.input==='spacing'?p.lambda===null:Number.isFinite(p.lambda))&&
    Array.isArray(p.pairs)&&p.pairs.length>0&&p.pairs.length<=10000&&p.pairs.every(row=>
     row&&Number.isSafeInteger(row.line)&&row.line>0&&finite(row.reference,row.radius)&&text(row.hkl,64))
  }
  if(typeof recipe.hash!=='string'||!entry.files.some(file=>file.hash===recipe.hash))return false
  if(entry.method==='xrd'){
   return ['profile','peaks'].includes(p.mode)&&finite(p.wavelength,p.tolerance,p.zero,p.threshold)&&text(p.source,256)
  }
  return p.mode==='auto'||p.mode==='manual'&&Array.isArray(p.center)&&p.center.length===2&&
   finite(...p.center,p.radius,p.band)&&(p.check===null||Number.isFinite(p.check))&&
   typeof p.dark==='boolean'&&typeof p.fixed==='boolean'
 }
 function cameraTable(result,p){
  const families=new Map(p.pairs.map(row=>[row.line,row.hkl]))
  const rows=result.rows.map(row=>[row.line,row.angle??null,row.radius,p.unit,row.converted,row.d,row.length,row.delta,row.agrees,
   p.kv,p.lambda,p.scale,p.nominal,p.tolerance,result.length,p.input,families.get(row.line)??''])
  return {columns:cameraColumns,rows}
 }
 function xrd(textValue,p){
  const profile=p.mode==='profile'?TiOx.parseProfile(textValue):null
  const text=textValue.trim()
  const peaks=p.mode==='profile'?(profile&&p.threshold>=.5&&p.threshold<=50?TiOx.detect(profile,p.threshold):null):
   text?text.split(/[;,\s]+/).map(Number):[]
  const result=peaks?TiOx.index(peaks,p):{status:'invalid'}
  if(peaks?.length===0&&result.status!=='invalid')result.status='empty'
  return {result,profile}
 }
 function xrdTable(result,p){
  const rows=result.observed.flatMap((angle,i)=>{
   const matches=result.assignments?.[i]?.matches,common=[p.wavelength,p.tolerance,p.zero,p.source]
   return matches?.length?matches.map(m=>[angle,result.status,m.phase,m.hkl,m.angle,m.error,...common]):
    [[angle,result.status,'','','','',...common]]
  })
  return {columns:xrdColumns,rows}
 }
 async function image(url){
  const original=new Image()
  original.src=url
  await original.decode()
  return original
 }
 function raster(original,canvas){
  const scale=Math.min(1,1024/Math.max(original.naturalWidth,original.naturalHeight))
  canvas.width=Math.round(original.naturalWidth*scale)||1;canvas.height=Math.round(original.naturalHeight*scale)||1
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(original,0,0,original.naturalWidth*scale,original.naturalHeight*scale)
  return {data:ctx.getImageData(0,0,canvas.width,canvas.height),scale}
 }
 function rings(data,p){
  if(p.mode==='auto'){
   const automatic=TEMAzimuth.assess(data)
   return {automatic,fit:automatic.fit||null,holdout:automatic.independent?.[0]?.points||[]}
  }
  const {center,band,radius,dark,fixed,check}=p
  const points=center.every(Number.isFinite)&&band<=200?Rings.trace(data,center,radius,band,dark):[]
  const fit=Rings.fit(points,center,fixed)
  const holdout=fit&&check!==null&&Math.abs(check-radius)>2*band?Rings.trace(data,fit.center,check,band,dark):[]
  return {automatic:null,fit,holdout}
 }
 function ringTable({fit,holdout,automatic},scale){
  const checked=automatic?.independent?.flatMap((ring,i)=>ring.points.map(p=>['check'+(i+1),p]))||holdout.map(p=>['check',p])
  const rows=[...fit.used.map(p=>['fit',p]),...checked].map(([label,p])=>
   [label,...p,...Rings.correct(p,fit),...fit.center,fit.a,fit.b,fit.angle*180/Math.PI,fit.distortion])
  if(scale===undefined)return {columns:ringColumns,rows}
  return {columns:[...ringColumns,'working_px_per_original_px'],rows:rows.map(row=>[...row,scale])}
 }
 async function run(entry,readFile){
  if(!entry.recipe||!valid(entry))throw Error('invalid recipe')
  const {params:p,hash}=entry.recipe
  if(analysis.methods.includes(entry.method)){
   const file=hash?await readFile(hash):null
   if(hash&&!file)throw Error('missing original')
   const result=await analysis.run(entry.method,p,file)
   if(entry.method==='ion'){
    const expected=await readFile(entry.recipe.expectedHash)
    if(!expected||expected.size>8+8*4096+100*(4096+1)*8)throw Error('missing reference map')
    const map=await expected.arrayBuffer()
    result.extra=compareMap(map,result.map)
   }
   return result
  }
  if(entry.method==='camera'){
   const pairs=p.pairs.map(({line,reference,radius})=>({line,[p.input==='spacing'?'d':'angle']:reference,radius}))
   const result=crystalGeometry.calibrateCamera(pairs,p)
   if(result.status!=='calibrated')throw Error('calibration')
   return cameraTable(result,p)
  }
  const file=await readFile(hash)
  if(!file)throw Error('missing original')
  if(entry.method==='xrd'){
   const {result}=xrd(await file.text(),p)
   if(!result.observed?.length)throw Error('no peaks')
   return xrdTable(result,p)
  }
  const url=URL.createObjectURL(file)
  try{
   const {data,scale}=raster(await image(url),document.createElement('canvas'))
   const result=rings(data,p)
   if(!result.fit)throw Error('no fit')
   return ringTable(result,scale)
  }finally{URL.revokeObjectURL(url)}
 }
 const similar=(a,b)=>Math.abs(a-b)<=1e-8+1e-9*Math.max(Math.abs(a),Math.abs(b))
 function compareMap(saved,computed){
  if(saved.byteLength!==computed.byteLength||saved.byteLength<8)return {shape:true}
  const a=new DataView(saved),b=new DataView(computed),bins=b.getUint32(0,true),angles=b.getUint32(4,true)
  if(a.getUint32(0,true)!==bins||a.getUint32(4,true)!==angles)return {shape:true}
  let differences=0,maxDelta=0,first
  for(let offset=8;offset<b.byteLength;offset+=8){
   const value=a.getFloat64(offset,true),next=b.getFloat64(offset,true)
   if(!finite(value,next))throw Error('invalid map value')
   maxDelta=Math.max(maxDelta,Math.abs(value-next))
   if(similar(value,next))continue
   differences++
   const index=(offset-8)/8-bins
   first??={line:index<0?index+bins+1:Math.floor(index/(bins+1))+1,
    column:index<0?'E (keV)':index%(bins+1)===0?'θ (°)':'counts ['+index%(bins+1)+']',saved:value,computed:next}
  }
  return {differences,maxDelta,first,cells:angles*bins}
 }
 function compare(saved,computed){
  if(computed.extra?.shape||saved.rows.length!==computed.rows.length||saved.columns.length!==computed.columns.length||
   saved.columns.some((col,i)=>col!==computed.columns[i]))return {state:'shape',rows:computed.rows.length}
  let differences=0,maxDelta=0,first
  for(const [i,row] of saved.rows.entries())for(const [j,value] of row.entries()){
   const next=computed.rows[i][j]
   if(typeof value==='number'&&typeof next==='number'){
    const delta=Math.abs(next-value)
    maxDelta=Math.max(maxDelta,delta)
    if(similar(value,next))continue
   }else if(value===next)continue
   differences++
   first??={line:i+1,column:saved.columns[j],saved:value,computed:next}
  }
  const extra=computed.extra
  if(extra){
   differences+=extra.differences
   maxDelta=Math.max(maxDelta,extra.maxDelta)
   first??=extra.first
  }
  return {state:differences?'different':'match',rows:computed.rows.length,differences,maxDelta,first,cells:extra?.cells}
 }
 return {valid,cameraTable,xrd,xrdTable,image,raster,rings,ringTable,run,compare}
})()
if(typeof module!=='undefined')module.exports=ProjectReplay
