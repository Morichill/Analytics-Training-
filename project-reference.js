const ProjectReference=(()=>{
 const replay=typeof module==='undefined'?ProjectReplay:require('./project-replay')
 const defaults=Object.freeze({absolute:1e-8,relativePercent:1e-7})
 const snapshotLimit=32*1024*1024
 const sampleLimit=50
 const states=['within','exceeded','structural','categorical','unavailable']
 const bounded=value=>Number.isFinite(value)&&value>=0&&value<=1e12
 function validTolerance(value){
  return value&&bounded(value.absolute)&&bounded(value.relativePercent)
 }
 function validProfile(profile,methods){
  return profile===undefined||profile&&typeof profile==='object'&&!Array.isArray(profile)&&
   Object.entries(profile).every(([method,value])=>methods.includes(method)&&validTolerance(value))
 }
 const tolerance=(profile,method)=>profile?.[method]??defaults

 function encodeMap(buffer){
  const bytes=new Uint8Array(buffer),parts=[]
  for(let offset=0;offset<bytes.length;offset+=32768)parts.push(String.fromCharCode(...bytes.subarray(offset,offset+32768)))
  return btoa(parts.join(''))
 }
 function capture(){
  const parts=[]
  let size=2
  return {
   add(entry,result){
    const map=result.map?encodeMap(result.map):undefined
    const part=JSON.stringify({id:entry.id,columns:result.columns,rows:result.rows,map})
    const bytes=new TextEncoder().encode(part).byteLength+(parts.length?1:0)
    if(size+bytes>snapshotLimit)return
    if(parts.length)parts.push(',')
    parts.push(part);size+=bytes
   },
   async file(){
    const stream=new Blob(['[',...parts,']']).stream().pipeThrough(new CompressionStream('gzip'))
    return new File([await new Response(stream).blob()],'recalculation-outputs.json.gz',{type:'application/gzip'})
   }
  }
 }
 const cell=value=>value===null||typeof value==='boolean'||Number.isFinite(value)||typeof value==='string'&&value.length<=512
 async function read(file){
  if(!file)return new Map()
  const reader=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const parts=[]
  let size=0
  try{
   while(true){
    const {value,done}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>snapshotLimit){await reader.cancel();throw Error('output snapshot too large')}
    parts.push(value)
   }
  }finally{reader.releaseLock()}
  const entries=JSON.parse(await new Blob(parts).text())
  if(!Array.isArray(entries)||entries.length>200)throw Error('invalid output snapshot')
  const result=new Map()
  for(const entry of entries){
   if(!(entry&&typeof entry.id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(entry.id)&&!result.has(entry.id)&&
    Array.isArray(entry.columns)&&entry.columns.length>0&&entry.columns.length<=64&&
    entry.columns.every(col=>typeof col==='string'&&col.length<=64)&&Array.isArray(entry.rows)&&
    entry.rows.every(row=>Array.isArray(row)&&row.length===entry.columns.length&&row.every(cell))))throw Error('invalid output table')
   if(entry.map!==undefined){
    if(typeof entry.map!=='string')throw Error('invalid output map')
    entry.map=Uint8Array.from(atob(entry.map),char=>char.charCodeAt(0)).buffer
    if(!replay.mapShape(entry.map))throw Error('invalid output map')
   }
   result.set(entry.id,entry)
  }
  return result
 }

 function compareOutput(before,after,limit){
  if(!before||!after)return {state:'unavailable',tolerance:limit}
  const issues=[],examples=[]
  let checked=0,exceeded=0,categorical=0
  function visit(a,b,area,line,column){
   const numeric=typeof a==='number'&&typeof b==='number'
   if(!numeric){
    if(a!==b)categorical++
    return
   }
   checked++
   const delta=Math.abs(b-a)
   const allowed=limit.absolute+Math.max(Math.abs(a),Math.abs(b))*(limit.relativePercent/100)
   if(delta<=allowed)return
   exceeded++
   if(examples.length<sampleLimit)examples.push({area,line,column,reference:a,computed:b,delta,allowed})
  }
  if(before.columns.length!==after.columns.length||before.columns.some((col,i)=>col!==after.columns[i])||before.rows.length!==after.rows.length){
   issues.push('table')
  }else{
   for(let i=0;i<before.rows.length;i++)for(let j=0;j<before.columns.length;j++)
    visit(before.rows[i][j],after.rows[i][j],'table',i+1,before.columns[j])
  }
  if(before.map||after.map){
   const a=before.map&&replay.mapShape(before.map),b=after.map&&replay.mapShape(after.map)
   if(!a||!b||a.bins!==b.bins||a.angles!==b.angles)issues.push('map')
   else{
    const previous=new DataView(before.map),current=new DataView(after.map)
    for(let offset=8;offset<current.byteLength;offset+=8){
     const x=previous.getFloat64(offset,true),y=current.getFloat64(offset,true)
     if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('invalid map value')
     // Resolve the coordinates only for entries that will appear in the report.
     const difference=Math.abs(y-x),allowed=limit.absolute+Math.max(Math.abs(x),Math.abs(y))*(limit.relativePercent/100)
     checked++
     if(difference<=allowed)continue
     exceeded++
     if(examples.length<sampleLimit)examples.push({...replay.mapLocation(offset,b.bins),area:'map',reference:x,computed:y,delta:difference,allowed})
    }
   }
  }
  const state=exceeded?'exceeded':issues.length?'structural':categorical?'categorical':'within'
  return {state,tolerance:limit,checked,exceeded,categorical,issues,examples}
 }
 function report(earlier,later){
  const summary=Object.fromEntries(states.map(state=>[state,0]))
  const cards=later.report.results.map(({id,method,source})=>{
   const check=compareOutput(earlier.outputs.get(id),later.outputs.get(id),tolerance(later.report.referenceTolerances,method))
   summary[check.state]++
   return {id,method,source,...check}
  })
  return {summary,cards}
 }
 return {capture,read,validTolerance,validProfile,tolerance,compareOutput,report}
})()
if(typeof module!=='undefined')module.exports=ProjectReference
