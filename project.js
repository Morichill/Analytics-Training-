const SampleProject=(()=>{
 const replay=typeof module==='undefined'?ProjectReplay:require('./project-replay')
 const reference=typeof module==='undefined'?ProjectReference:require('./project-reference')
 const history=typeof module==='undefined'?ProjectHistory:require('./project-history')
 const key='analytics-studio-projects-v1',format='analytics-studio-sample',version=4
 const toleranceFormat='analytics-studio-tolerance-template',toleranceVersion=1
 const limit=4_000_000,maxCollection=32_000_000,maxFile=64*1024*1024,maxPayload=256*1024*1024
 const magic=new Uint8Array([65,83,80,82,79,74,52,10]) // ASPROJ4 LF
 const prefix=magic.length+4
 const maximumBundle=prefix+limit*3+maxPayload
 const analysis=typeof module==='undefined'?ProjectAnalysis:require('./project-methods')
 const methods=['camera','xrd','rings',...analysis.methods]
 const clean=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
 const id=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(value)
 const time=value=>typeof value==='string'&&value.length===24&&Number.isFinite(Date.parse(value))
 const cell=value=>value===null||typeof value==='boolean'||Number.isFinite(value)||typeof value==='string'&&value.length<=256
 const unique=items=>new Set(items.map(item=>item.id)).size===items.length
 const safeName=name=>name.replace(/[\\/:*?"<>|\x00-\x1f\x7f]/g,'_').trim().slice(0,240)
 const linkKey=({hash,name})=>hash+':'+name
 function validFile(file){
  return file&&clean(file.name,240)&&safeName(file.name)===file.name&&/^[a-f0-9]{64}$/.test(file.hash)&&
   typeof file.hash==='string'&&Number.isSafeInteger(file.size)&&file.size>=0&&file.size<=maxFile
 }
 function validResult(row){
  return row&&id(row.id)&&time(row.savedAt)&&clean(row.appVersion,32)&&methods.includes(row.method)&&clean(row.source,256)&&
   Array.isArray(row.columns)&&row.columns.length>0&&row.columns.length<=24&&row.columns.every(col=>clean(col,64))&&
   Array.isArray(row.rows)&&row.rows.length>0&&row.rows.length<=10000&&
   row.rows.every(line=>Array.isArray(line)&&line.length===row.columns.length&&line.every(cell))&&
   Array.isArray(row.files)&&row.files.length<=12&&row.files.every(validFile)&&new Set(row.files.map(linkKey)).size===row.files.length&&replay.valid(row)
 }
 const runs=project=>project.runs??[]
 const validRun=run=>validFile(run)&&id(run.id)&&time(run.completedAt)&&clean(run.appVersion,32)&&run.size>0&&
  (run.outputs===undefined||validFile(run.outputs)&&run.outputs.size>0)
 async function readReport(run,blob){
  if(!blob||blob.size!==run.size||blob.size>maxFile)throw Error('missing report')
  const report=JSON.parse(await blob.text())
  if(!history.valid(run,report,methods))throw Error('invalid report')
  return report
 }
 function content(project){
  const files=new Map()
  let total=0
  function add(file,source){
   const {hash,name,size}=file
   if(files.has(hash)){
    if(files.get(hash).size!==size)throw Error('invalid size')
   }else{
    files.set(hash,{hash,name,size,source});total+=size
   }
  }
  for(const entry of project.results)for(const file of entry.files)add(file,entry.source)
  for(const run of runs(project)){
   add(run,project.name)
   if(run.outputs)add(run.outputs,project.name)
  }
  if(total>maxPayload||files.size>240)throw Error('size')
  return files
 }
 function fileError(code,file){
  return Object.assign(Error(code),{code,file})
 }
 function validCsvSettings(settings){
  if(settings===undefined)return true
  if(!settings||typeof settings!=='object'||Array.isArray(settings))return false
  const {method,column,direction,sort,minAbs,maxAbs,minRatio,maxRatio}=settings
  const threshold=value=>value===null||Number.isFinite(value)&&value>=0
  return (method===''||methods.includes(method))&&typeof column==='string'&&column.length<=80&&
   ['','up','down'].includes(direction)&&['','absolute','ratio'].includes(sort)&&
   [minAbs,maxAbs,minRatio,maxRatio].every(threshold)&&
   (maxAbs===null||minAbs===null||minAbs<=maxAbs)&&(maxRatio===null||minRatio===null||minRatio<=maxRatio)
 }
 const csvPresetLimit=50,csvPresetFormat='analytics-studio-csv-presets'
 const csvSettingKeys=['method','column','direction','sort','minAbs','maxAbs','minRatio','maxRatio']
 function portableCsvPresets(items){
  if(!validCsvPresets({active:'',items}))throw Error('invalid reference CSV presets')
  return items.map(({name,settings})=>({name,settings:Object.fromEntries(csvSettingKeys.map(key=>[key,settings[key]]))}))
 }
 function packCsvPresets(items){
  return new Blob([JSON.stringify({format:csvPresetFormat,version:1,items:portableCsvPresets(items)},null,2)+'\n'],
   {type:'application/json'})
 }
 async function unpackCsvPresets(file){
  if(file.size>limit)throw Error('size')
  const value=JSON.parse(await file.text())
  if(value?.format!==csvPresetFormat||value.version!==1)throw Error('invalid reference CSV presets')
  return portableCsvPresets(value.items)
 }
 function validCsvPresets(presets){
  if(presets===undefined)return true
  if(!presets||!Array.isArray(presets.items)||presets.items.length>csvPresetLimit)return false
  if(!presets.items.every(item=>item&&clean(item.name,80)&&item.name===item.name.trim()&&
   item.settings!==undefined&&validCsvSettings(item.settings)))return false
  const names=new Set(presets.items.map(item=>item.name))
  return names.size===presets.items.length&&(presets.active===''||names.has(presets.active))
 }
 function validate(project){
  if(!(project&&project.format===format&&[2,3,version].includes(project.version)&&id(project.id)&&clean(project.name,120)&&
   time(project.createdAt)&&Array.isArray(project.results)&&project.results.length<=200&&project.results.every(validResult)&&unique(project.results)))
   throw Error('invalid project')
  if((project.version===2&&project.runs!==undefined)||(project.runs!==undefined&&
   (!Array.isArray(project.runs)||project.runs.length>240||!project.runs.every(validRun)||!unique(project.runs))))throw Error('invalid history')
  if(!reference.validProfile(project.referenceTolerances,methods))throw Error('invalid reference tolerances')
  if(!validCsvSettings(project.referenceCsvSettings))throw Error('invalid reference CSV settings')
  if(!validCsvPresets(project.referenceCsvPresets))throw Error('invalid reference CSV presets')
  const undo=project.referenceTemplateUndo
  if(undo!==undefined&&(!undo||!id(undo.id)||typeof undo.edited!=='boolean'||undo.profile===undefined||
   !reference.validProfile(undo.profile,methods)))throw Error('invalid template undo')
  if(project.referenceRunId!==undefined&&!runs(project).some(run=>run.id===project.referenceRunId))throw Error('invalid reference run')
  content(project)
  return project
 }
 function parse(text,archiveVersion){
  if(typeof text!=='string'||text.length>limit)throw Error('size')
  const value=JSON.parse(text)
  if(!value||![1,2,3,version].includes(value.version)||(archiveVersion&&archiveVersion!==value.version)||!Array.isArray(value.results))throw Error('invalid project')
  const results=value.results.map(({id,savedAt,appVersion,method,source,columns,rows,files,recipe})=>({
   id,savedAt,appVersion,method,source,columns,rows,recipe,
   files:value.version===1?[]:Array.isArray(files)?files.map(({hash,name,size})=>({hash,name,size})):files
  }))
  return validate({format:value.format,version,id:value.id,name:value.name,createdAt:value.createdAt,results,runs:value.version>=3?value.runs:undefined,
   referenceRunId:value.version>=3?value.referenceRunId:undefined,
   referenceTolerances:value.version===version?value.referenceTolerances:undefined,
   referenceTemplateUndo:value.version===version?value.referenceTemplateUndo:undefined,
   referenceCsvSettings:value.version===version?value.referenceCsvSettings:undefined,
   referenceCsvPresets:value.version===version?value.referenceCsvPresets:undefined})
 }
 function legacy(storage){
  let text=storage.getItem(key)
  if(text===null)return {active:null,projects:[]}
  if(text.length>limit)throw Error('size')
  const value=JSON.parse(text)
  if(!value||!Array.isArray(value.projects))throw Error('invalid collection')
  return validateState({active:value.active,projects:value.projects.map(project=>parse(JSON.stringify(project)))})
 }
 function validateState(state){
  if(!Array.isArray(state.projects)||state.projects.length>40||!unique(state.projects)||
   (state.projects.length?!state.projects.some(project=>project.id===state.active):state.active!==null))throw Error('invalid collection')
  state.projects.forEach(validate)
  return state
 }
 function create(idValue,name,date){
  return validate({format,version,id:idValue,name,createdAt:date,results:[]})
 }
 function addFiles(entry,files){
  const all=new Map(entry.files.map(file=>[linkKey(file),file]))
  for(const file of files)all.set(linkKey(file),file)
  return {...entry,files:[...all.values()]}
 }
 async function digest(file){
  const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer())
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')
 }
 async function prepare(file){
  if(file.size>maxFile)throw Error('size')
  const name=safeName(file.name)||'original'
  const hash=await digest(file)
  return {meta:{hash,name,size:file.size},blob:file}
 }
 function templateProfile(profile){
  if(profile===undefined||!reference.validProfile(profile,methods))throw Error('invalid tolerance template')
  const limits=({absolute,relativePercent})=>({absolute,relativePercent})
  const map=(entries,project)=>Object.fromEntries(Object.entries(entries).map(([key,value])=>[key,project(value)]))
  return map(profile,value=>{
   const result=limits(value)
   if(value.columns)result.columns=map(value.columns,rule=>({...limits(rule),unit:rule.unit}))
   if(value.ranges)result.ranges=map(value.ranges,rules=>rules.map(rule=>({
    min:rule.min,max:rule.max,rangeUnit:rule.rangeUnit,unit:rule.unit,
    ...(rule.up?{up:limits(rule.up),down:limits(rule.down)}:limits(rule))
   })))
   return result
  })
 }
 function packToleranceTemplate(profile={}){
  const payload={format:toleranceFormat,version:toleranceVersion,profile:templateProfile(profile)}
  const file=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'})
  if(file.size>limit)throw Error('size')
  return file
 }
 async function unpackToleranceTemplate(file){
  if(file.size>limit)throw Error('size')
  const value=JSON.parse(await file.text())
  if(value?.format!==toleranceFormat||value.version!==toleranceVersion)throw Error('invalid tolerance template')
  return templateProfile(value.profile)
 }
 async function pack(project,readFile){
  const manifest=JSON.stringify({...validate(project),version})
  if(manifest.length>limit)throw Error('size')
  const body=new TextEncoder().encode(manifest),header=new Uint8Array(prefix)
  header.set(magic)
  new DataView(header.buffer).setUint32(magic.length,body.length,true)
  const blobs=[]
  for(const file of content(project).values()){
   const blob=await readFile(file.hash)
   if(!blob)throw fileError('missing_original',file)
   if(blob.size!==file.size)throw fileError('invalid_original_size',file)
   if(await digest(blob)!==file.hash)throw fileError('invalid_original_digest',file)
   blobs.push(blob)
  }
  return new Blob([header,body,...blobs],{type:'application/octet-stream'})
 }
 async function prepareRun(report,runId,outputFile){
  const saved=await prepare(new File([JSON.stringify(report)],'recalculation-report.json',{type:'application/json'}))
  const outputs=outputFile?await prepare(outputFile):null
  const run={...saved.meta,id:runId,completedAt:report.completedAt,appVersion:report.appVersion,outputs:outputs?.meta}
  await readReport(run,saved.blob)
  return {run,files:outputs?[saved,outputs]:[saved]}
 }
 function reviewResult(project,report,resultId){
  const entry=project.results.find(row=>row.id===resultId)
  const result=report.results.find(row=>row.id===resultId)
  if(!entry?.recipe||!result||!['different','shape'].includes(result.state))return null
  return entry.method===result.method&&entry.source===result.source&&entry.appVersion===result.appVersion&&
   entry.savedAt===result.savedAt&&entry.rows.length===result.savedRows?entry:null
 }
 async function packReview(project,report,resultId,readFile){
  const entry=reviewResult(project,report,resultId)
  if(!entry)throw Error('missing review result')
  const result=report.results.find(row=>row.id===resultId)
  const review={...create(crypto.randomUUID(),report.project.name,new Date().toISOString()),results:[entry]}
  const summary={total:1,match:0,different:0,shape:0,error:0,legacy:0,
   checkedRows:result.checkedRows,mapChannels:result.cells??0,[result.state]:1}
  // The archived report measures the selected result against its saved rows.
  // Reference runs and their tolerance settings belong to the full project.
  const {referenceRunId,referenceTolerances,referenceColumnVersion,...replayReport}=report
  const {run,files:[saved]}=await prepareRun({...replayReport,project:{id:review.id,name:review.name},results:[result],summary},crypto.randomUUID())
  return pack({...review,runs:[run]},hash=>hash===run.hash?saved.blob:readFile(hash))
 }
 async function unpack(file){
  if(file.size>maximumBundle)throw Error('size')
  const start=new Uint8Array(await file.slice(0,prefix).arrayBuffer())
  if(start[0]!==magic[0]){
   if(file.size>limit*3)throw Error('size')
   const project=parse(await file.text())
   if(content(project).size)throw Error('missing originals')
   return {project,files:[]}
  }
  if(start.length!==prefix||![50,51,52].includes(start[6])||!magic.every((byte,i)=>i===6||start[i]===byte))throw Error('invalid header')
  const length=new DataView(start.buffer).getUint32(magic.length,true)
  if(length>limit*3||prefix+length>file.size)throw Error('invalid manifest')
  const project=parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.slice(prefix,prefix+length).arrayBuffer()),start[6]-48)
  let offset=prefix+length
  const files=[]
  for(const entry of content(project).values()){
   const {hash,size}=entry
   if(offset+size>file.size)throw fileError('missing_original',entry)
   const blob=file.slice(offset,offset+size)
   if(await digest(blob)!==hash)throw fileError('invalid_original_digest',entry)
   files.push({meta:{hash},blob});offset+=size
  }
  if(offset!==file.size)throw Error('unexpected bytes')
  const byHash=new Map(files.map(({meta,blob})=>[meta.hash,blob]))
  const previous=new Set()
  for(const run of runs(project)){
   const report=await readReport(run,byHash.get(run.hash))
   if(report.referenceRunId!==undefined&&!previous.has(report.referenceRunId))throw Error('invalid historical reference')
   if(run.outputs){
    const outputs=await reference.read(byHash.get(run.outputs.hash))
    const resultIds=new Set(report.results.map(result=>result.id))
    if([...outputs.keys()].some(id=>!resultIds.has(id)))throw Error('invalid output reference')
   }
   previous.add(run.id)
  }
  return {project,files}
 }
 return {methods:Object.freeze(methods),legacy,validateState,create,addFiles,prepare,pack,unpack,packToleranceTemplate,unpackToleranceTemplate,packCsvPresets,unpackCsvPresets,readReport,prepareRun,reviewResult,packReview,runs,currentVersion:version,maxFile,manifestLimit:limit,maxCollection,csvPresetLimit}
})()
if(typeof module!=='undefined')module.exports=SampleProject
