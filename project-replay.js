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
  const tiox=typeof module==='undefined'?TiOx:require('./tiox')
  const profile=p.mode==='profile'?tiox.parseProfile(textValue):null
  const text=textValue.trim()
  const peaks=p.mode==='profile'?(profile&&p.threshold>=.5&&p.threshold<=50?tiox.detect(profile,p.threshold):null):
   text?text.split(/[;,\s]+/).map(Number):[]
  const result=peaks?tiox.index(peaks,p):{status:'invalid'}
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
 function replayError(code,message){
  return Object.assign(Error(message),{code})
 }
 async function run(entry,readFile){
  if(!entry.recipe||!valid(entry))throw Error('invalid recipe')
  const {params:p,hash}=entry.recipe
  if(analysis.methods.includes(entry.method)){
   const file=hash?await readFile(hash):null
   if(hash&&!file)throw replayError('missing_source','missing original')
   const result=await analysis.run(entry.method,p,file)
   if(entry.method==='ion'){
    const expected=await readFile(entry.recipe.expectedHash)
    if(!expected)throw replayError('missing_map','missing reference map')
    if(expected.size>8+8*4096+100*(4096+1)*8)throw replayError('invalid_map','oversized reference map')
    const map=await expected.arrayBuffer()
    result.extra=compareMap(map,result.map)
   }
   return result
  }
  if(entry.method==='camera'){
   const geometry=typeof module==='undefined'?crystalGeometry:require('./physics')
   const pairs=p.pairs.map(({line,reference,radius})=>({line,[p.input==='spacing'?'d':'angle']:reference,radius}))
   const result=geometry.calibrateCamera(pairs,p)
   if(result.status!=='calibrated')throw Error('calibration')
   return cameraTable(result,p)
  }
  const file=await readFile(hash)
  if(!file)throw replayError('missing_source','missing original')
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
 const tolerance=Object.freeze({absolute:1e-8,relative:1e-9})
 const sampleLimit=50
 const similar=(a,b)=>Math.abs(a-b)<=tolerance.absolute+tolerance.relative*Math.max(Math.abs(a),Math.abs(b))
 function mapShape(buffer){
  if(buffer.byteLength<8)return null
  const view=new DataView(buffer)
  const bins=view.getUint32(0,true),angles=view.getUint32(4,true)
  if(bins<64||bins>4096||angles<1||angles>100||buffer.byteLength!==8+8*bins+8*angles*(bins+1))return null
  return {bins,angles}
 }
 function mapLocation(offset,bins){
  const index=(offset-8)/8-bins
  return {line:index<0?index+bins+1:Math.floor(index/(bins+1))+1,
   column:index<0?'E (keV)':index%(bins+1)===0?'θ (°)':'counts ['+index%(bins+1)+']'}
 }
 function compareMap(saved,computed){
  const before=mapShape(saved),after=mapShape(computed)
  if(!before||!after)throw replayError('invalid_map','invalid reference map')
  if(before.bins!==after.bins||before.angles!==after.angles)return {shape:{area:'map',saved:before,computed:after}}
  const a=new DataView(saved),b=new DataView(computed),{bins,angles}=after
  let differences=0,maxDelta=0
  const samples=[]
  for(let offset=8;offset<b.byteLength;offset+=8){
   const value=a.getFloat64(offset,true),next=b.getFloat64(offset,true)
   if(!finite(value,next))throw replayError('invalid_map','invalid map value')
   const delta=Math.abs(value-next)
   maxDelta=Math.max(maxDelta,delta)
   if(similar(value,next))continue
   differences++
   if(samples.length>=sampleLimit)continue
   samples.push({area:'map',...mapLocation(offset,bins),saved:value,computed:next,delta})
  }
  return {differences,maxDelta,samples,cells:angles*bins}
 }
 function compare(saved,computed){
  const shape=[],extra=computed.extra
  if(saved.rows.length!==computed.rows.length||saved.columns.length!==computed.columns.length||
   saved.columns.some((col,i)=>col!==computed.columns[i])){
   shape.push({area:'table',saved:{rows:saved.rows.length,columns:saved.columns},
    computed:{rows:computed.rows.length,columns:computed.columns}})
  }
  if(extra?.shape)shape.push(extra.shape)
  let differences=0,maxDelta=0,checkedRows=0
  const samples=[]
  if(!shape.some(issue=>issue.area==='table')){
   checkedRows=computed.rows.length
   for(const [i,row] of saved.rows.entries())for(const [j,value] of row.entries()){
    const next=computed.rows[i][j]
    let delta=null
    if(typeof value==='number'&&typeof next==='number'){
     delta=Math.abs(next-value)
     maxDelta=Math.max(maxDelta,delta)
     if(similar(value,next))continue
    }else if(value===next)continue
    differences++
    if(samples.length<sampleLimit)samples.push({area:'table',line:i+1,column:saved.columns[j],saved:value,computed:next,delta})
   }
  }
  if(extra&&!extra.shape){
   differences+=extra.differences
   maxDelta=Math.max(maxDelta,extra.maxDelta)
   samples.push(...extra.samples.slice(0,sampleLimit-samples.length))
  }
  return {state:shape.length?'shape':differences?'different':'match',rows:computed.rows.length,checkedRows,
   differences,maxDelta,first:samples[0],samples,shape,cells:extra?.cells}
 }
 async function check(entry,readFile,onOutput=()=>{}){
  if(!entry.recipe)return {state:'legacy'}
  try{
   const output=await run(entry,readFile)
   const result=compare(entry,output)
   onOutput(entry,output)
   return result
  }
  catch(error){
   const reason=['missing_source','missing_map','invalid_map'].includes(error?.code)?error.code:'calculation_failed'
   return {state:'error',reason}
  }
 }
 function entryResult(entry,result){
  const {id,method,source,appVersion,savedAt}=entry
  return {id,method,source,appVersion,savedAt,savedRows:entry.rows.length,...result}
 }
 async function audit(project,readFile,{onProgress=()=>{},interrupted=()=>false,onOutput}={}){
  const startedAt=new Date().toISOString(),results=[]
  const summary={total:project.results.length,match:0,different:0,shape:0,error:0,legacy:0,checkedRows:0,mapChannels:0}
  for(const entry of project.results){
   onProgress(results.length,summary.total,entry)
   // Yield between cards for progress updates and navigation.
   await new Promise(resolve=>setTimeout(resolve,0))
   if(interrupted())return null
   const result=await check(entry,readFile,onOutput)
   if(interrupted())return null
   results.push(entryResult(entry,result))
   summary[result.state]++
   summary.checkedRows+=result.checkedRows??0
   summary.mapChannels+=result.cells??0
  }
  return {format:'analytics-studio-recalculation-report',version:1,project:{id:project.id,name:project.name},
   startedAt,completedAt:new Date().toISOString(),tolerance,sampleLimit,summary,results}
 }
 return {valid,cameraTable,xrd,xrdTable,image,raster,rings,ringTable,run,compare,check,audit,entryResult,mapShape,mapLocation}
})()
if(typeof module!=='undefined')module.exports=ProjectReplay
