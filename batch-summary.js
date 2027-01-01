// Shared by the offline viewer and the CLI. All paths in a selection are
// identifiers from the original queue, never paths to open directly.
const BatchSummary=(()=>{
 const statusNames=['match','needs_review','error']
 const limit=32*1024*1024

 function validList(items){
  return Array.isArray(items)&&items.length>0&&items.every(item=>typeof item==='string'&&item.length>0)&&
    new Set(items).size===items.length
 }

 function relative(name){
  return typeof name==='string'&&!/^[A-Za-z]:|[\\\0]/.test(name)&&
   name.split('/').every(part=>part&&part!=='.'&&part!=='..')
 }

 function summary(projects,methods,appVersion){
  const totals={total:projects.length,match:0,needs_review:0,error:0}
  for(const row of projects)totals[row.status]++
  const exitCode=totals.error?2:totals.needs_review?1:0
  return {format:'analytics-studio-cli-batch-summary',version:1,appVersion,methods,totals,exitCode,projects}
 }

 function parse(text){
  const value=JSON.parse(text.replace(/^\uFEFF/,''))
  if(value?.format!=='analytics-studio-cli-batch-summary'||value.version!==1||
    typeof value.appVersion!=='string'||!value.appVersion||!validList(value.methods)||
    !Array.isArray(value.projects)||!value.projects.length)throw Error('invalid')
  const rows=value.projects
  const folder=typeof rows[0]?.report==='string'&&rows[0].report.startsWith('reports/')
  const reports=new Set(),sources=new Set()
  for(const row of rows){
   if(!row||!relative(row.report)||!relative(row.source)||reports.has(row.report)||
      !Number.isInteger(row.exitCode)||!statusNames.includes(row.status)||statusNames[row.exitCode]!==row.status)
    throw Error('invalid')
   if(folder){
    if(!row.report.startsWith('reports/')||!row.report.endsWith('.json')||
       !/\.asproj$/i.test(row.source)||sources.has(row.source))throw Error('invalid')
   }else if(!/^project-\d+\.json$/.test(row.report))throw Error('invalid')
   if(row.status==='error'){
    if(typeof row.error?.message!=='string'||row.project!=null)throw Error('invalid')
   }else if(typeof row.project?.id!=='string'||typeof row.project?.name!=='string'||row.error!=null)
    throw Error('invalid')
   reports.add(row.report)
   sources.add(row.source)
  }
  const expected=summary(rows,value.methods,value.appVersion)
  if(value.exitCode!==expected.exitCode||
    Object.entries(expected.totals).some(([key,total])=>value.totals?.[key]!==total))
   throw Error('invalid')
  return {...expected,folder}
 }

 function compare(before,after){
  if(before.folder!==after.folder||JSON.stringify(before.methods)!==JSON.stringify(after.methods))
   throw Error('incompatible')
  // Positional batches can contain multiple files with the same basename.
  const key=row=>before.folder?row.source:row.report
  const previous=new Map(before.projects.map(row=>[key(row),row]))
  const duplicates=new Set(),names=new Set(),identities=new Set()
  if(!before.folder){
   for(const {source} of before.projects){
    if(names.has(source))duplicates.add(source)
    names.add(source)
   }
  }
  if(previous.size!==after.projects.length)throw Error('incompatible')
  return after.projects.map(row=>{
   const prior=previous.get(key(row))
   if(!prior||prior.source!==row.source)throw Error('incompatible')
   if(duplicates.has(row.source)){
    // A report number alone cannot identify namesakes when their order changes.
    const identity=JSON.stringify([row.source,row.project?.id])
    if(!row.project?.id||row.project.id!==prior.project?.id||identities.has(identity))
     throw Error('ambiguous')
    identities.add(identity)
   }
   let change='same'
   if(row.status!==prior.status){
    if(row.status==='match')change='fixed'
    else if(row.status==='error')change='failed'
    else change='review'
   }
   return {row,prior,change}
  })
 }

 function selection(methods,sources){
  if(!validList(methods)||!validList(sources)||sources.some(source=>!relative(source)||!/\.asproj$/i.test(source)))
   throw Error('Invalid retry selection. Select one or more failed archives from the folder summary.')
  return {format:'analytics-studio-retry-selection',version:1,methods,sources}
 }

 function parseSelection(text){
  const data=JSON.parse(text.replace(/^\uFEFF/,''))
  if(data?.format!=='analytics-studio-retry-selection'||data.version!==1)
   throw Error('Expected an Analytics Studio retry selection (version 1).')
  return selection(data.methods,data.sources)
 }

 function csv(rows){
  const fields=['source','project','status','previous_status','change','report','error']
  function cell(value){
   let text=String(value??'')
   if(/^\s*[=+@-]|^[\t\r\n]/.test(text))text="'"+text
   return '"'+text.replaceAll('"','""')+'"'
  }
  const lines=rows.map(({row,prior,change})=>[
   row.source,row.project?.name,row.status,prior?.status,change,row.report,row.error?.message
  ].map(cell).join(','))
  return '\uFEFF'+[fields.join(','),...lines].join('\r\n')+'\r\n'
 }

 return {limit,summary,parse,compare,selection,parseSelection,csv}
})()
if(typeof module!=='undefined')module.exports=BatchSummary
