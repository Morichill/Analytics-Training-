const ProjectHistory=(()=>{
 const reference=typeof module==='undefined'?ProjectReference:require('./project-reference')
 const states=['match','different','shape','error','legacy']
 const reasons=['missing_source','missing_map','invalid_map','calculation_failed']
 const metricFields=['state','reason','savedRows','rows','checkedRows','cells','differences','maxDelta','shape','samples']
 const format='analytics-studio-recalculation-report'
 const id=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(value)
 const text=(value,n)=>typeof value==='string'&&value.length<=n
 const time=value=>text(value,24)&&value.length===24&&Number.isFinite(Date.parse(value))
 const count=(value,max=1_000_000_000)=>Number.isSafeInteger(value)&&value>=0&&value<=max
 const nonnegative=value=>Number.isFinite(value)&&value>=0
 const cell=value=>value===null||typeof value==='boolean'||Number.isFinite(value)||text(value,256)
 const list=(value,max,check)=>Array.isArray(value)&&value.length<=max&&value.every(check)
 const shape=value=>value?.area==='table'?[value.saved,value.computed].every(v=>v&&count(v.rows)&&list(v.columns,64,c=>text(c,64))):
  value?.area==='map'&&[value.saved,value.computed].every(v=>v&&count(v.bins,4096)&&count(v.angles,100))
 function validEntry(entry,methods){
  if(!(entry&&id(entry.id)&&methods.includes(entry.method)&&text(entry.source,256)&&text(entry.appVersion,32)&&
   time(entry.savedAt)&&count(entry.savedRows,10000)&&states.includes(entry.state)))return false
  if(entry.state==='legacy'||entry.state==='error'){
   return metricFields.slice(3).every(key=>entry[key]===undefined)&&
    (entry.state==='legacy'?entry.reason===undefined:reasons.includes(entry.reason))
  }
  return count(entry.rows)&&count(entry.checkedRows)&&count(entry.differences)&&nonnegative(entry.maxDelta)&&
   (entry.cells===undefined||count(entry.cells,409600))&&list(entry.shape,2,shape)&&
   list(entry.samples,50,s=>s&&['table','map'].includes(s.area)&&count(s.line)&&text(s.column,64)&&
    cell(s.saved)&&cell(s.computed)&&(s.delta===null||nonnegative(s.delta)))
 }
 function valid(run,report,methods){
  if(!(report&&report.format===format&&report.version===1&&id(report.project?.id)&&text(report.project.name,120)&&
   reference.validProfile(report.referenceTolerances,methods)&&(report.referenceColumnVersion===undefined||[1,2,3].includes(report.referenceColumnVersion))&&
   (report.referenceRunId===undefined||id(report.referenceRunId))&&time(report.startedAt)&&time(report.completedAt)&&report.completedAt===run.completedAt&&text(report.appVersion,32)&&
   report.appVersion===run.appVersion&&report.sampleLimit===50&&nonnegative(report.tolerance?.absolute)&&
   nonnegative(report.tolerance.relative)&&list(report.results,200,entry=>validEntry(entry,methods))))return false
  const entries=report.results,summary=report.summary
  return summary&&new Set(entries.map(r=>r.id)).size===entries.length&&summary.total===entries.length&&
   states.every(state=>summary[state]===entries.filter(r=>r.state===state).length)&&
   summary.checkedRows===entries.reduce((n,r)=>n+(r.checkedRows??0),0)&&
   summary.mapChannels===entries.reduce((n,r)=>n+(r.cells??0),0)
 }
 function equal(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&equal(a[key],b[key]))
 }
 function compareEntry(before,after){
  const fields=before&&after?['method','source','appVersion','savedAt',...metricFields].filter(key=>!equal(before[key],after[key])):[]
  const state=!before?'added':!after?'removed':fields.length?'changed':'same'
  return {id:(before??after).id,state,fields,before:before??null,after:after??null}
 }
 function comparison(earlier,later){
  const before=new Map(earlier.report.results.map(r=>[r.id,r])),after=new Map(later.report.results.map(r=>[r.id,r]))
  const summary={same:0,changed:0,added:0,removed:0},rows=[]
  for(const id of new Set([...before.keys(),...after.keys()])){
   const row=compareEntry(before.get(id),after.get(id))
   summary[row.state]++
   if(row.state!=='same')rows.push(row)
  }
  const header=({id,report})=>({id,project:report.project,completedAt:report.completedAt,appVersion:report.appVersion,
   tolerance:report.tolerance,summary:report.summary})
  return {format:'analytics-studio-history-comparison',version:1,earlier:header(earlier),later:header(later),
   toleranceChanged:!equal(earlier.report.tolerance,later.report.tolerance),summary,rows}
 }
 return {valid,comparison,compareEntry}
})()
if(typeof module!=='undefined')module.exports=ProjectHistory
