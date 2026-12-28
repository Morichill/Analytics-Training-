const ProjectReference=(()=>{
 const replay=typeof module==='undefined'?ProjectReplay:require('./project-replay')
 const units=typeof module==='undefined'?ProjectUnits:require('./project-units')
 const measure=typeof module==='undefined'?Measure:require('./measure')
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
   Object.entries(profile).every(([method,value])=>methods.includes(method)&&validTolerance(value)&&validColumns(method,value.columns)&&validRanges(method,value.ranges))
 }
 function validColumns(method,columns){
  if(columns===undefined)return true
  return columns&&typeof columns==='object'&&!Array.isArray(columns)&&Object.entries(columns).every(([key,rule])=>{
   const column=units.descriptor(method,key)
   return column&&validTolerance(rule)&&typeof rule.unit==='string'&&units.options(column.unit).includes(rule.unit)
  })
 }
 function compareBounds(a,b){
  if(a===b)return 0
  // Treat equivalent endpoints entered in different units as the same floating-point boundary.
  if(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=4*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b)))return 0
  return a<b?-1:1
 }
 function bounds(rule,column){
  const factor=units.scale(rule.rangeUnit,column.unit)
  return [rule.min===null?-Infinity:rule.min*factor,rule.max===null?Infinity:rule.max*factor]
 }
 function validRanges(method,ranges){
  return ranges===undefined||ranges&&typeof ranges==='object'&&!Array.isArray(ranges)&&
   Object.entries(ranges).every(([key,rules])=>validColumnRanges(method,key,rules))
 }
 function validRangeTolerance(rule){
  if(!rule)return false
  if(rule.up===undefined&&rule.down===undefined)return validTolerance(rule)
  return rule.absolute===undefined&&rule.relativePercent===undefined&&validTolerance(rule.up)&&validTolerance(rule.down)
 }
 function validColumnRanges(method,key,rules){
  const column=units.descriptor(method,key)
  if(!column||!Array.isArray(rules))return false
  const allowed=units.options(column.unit)
  if(!rules.every(rule=>validRangeTolerance(rule)&&allowed.includes(rule.unit)&&allowed.includes(rule.rangeUnit)&&
   (rule.min===null||Number.isFinite(rule.min))&&(rule.max===null||Number.isFinite(rule.max))))return false
  const spans=rules.map(rule=>bounds(rule,column))
  if(spans.some(([min,max],i)=>(rules[i].min!==null&&!Number.isFinite(min))||(rules[i].max!==null&&!Number.isFinite(max))))return false
  spans.sort((a,b)=>a[0]-b[0])
  return spans.every(([min,max],i)=>compareBounds(min,max)<0&&(i===0||compareBounds(spans[i-1][1],min)<=0))
 }
 const tolerance=(profile,method)=>profile?.[method]??defaults
 function mergeProfile(current,source,selection){
  const merged={...current}
  for(const [method,keys] of selection){
   if(!keys.size||!Object.hasOwn(source,method))continue
   const incoming=source[method],updated={...tolerance(current,method)}
   if(keys.has('')){
    updated.absolute=incoming.absolute
    updated.relativePercent=incoming.relativePercent
   }
   for(const kind of ['columns','ranges']){
    const entries=Object.entries(incoming[kind]??{}).filter(([id])=>keys.has(id))
    if(entries.length)updated[kind]={...updated[kind],...Object.fromEntries(entries)}
   }
   merged[method]=updated
  }
  return merged
 }
 const canonical=value=>JSON.stringify(value,(_,item)=>item&&typeof item==='object'&&!Array.isArray(item)?
  Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item)
 function templateChanges(current={},proposed={}){
  const changes=[]
  const record=(method,kind,key,before,after)=>{
   if(canonical(before)!==canonical(after))changes.push({method,kind,key,before,after,id:[method,kind,key].join(':')})
  }
  for(const method of new Set([...Object.keys(current),...Object.keys(proposed)])){
   const before=current[method],after=proposed[method]
   const base=rule=>rule&&{absolute:rule.absolute,relativePercent:rule.relativePercent}
   record(method,'base','',base(before),base(after))
   for(const kind of ['columns','ranges']){
    const oldRules=before?.[kind]??{},newRules=after?.[kind]??{}
    for(const key of new Set([...Object.keys(oldRules),...Object.keys(newRules)]))
     record(method,kind,key,oldRules[key],newRules[key])
   }
  }
  return changes
 }
 function orderedRanges(rules,column){
  return rules.map(rule=>({rule,span:bounds(rule,column)})).sort((a,b)=>a.span[0]-b.span[0])
 }
 function rangeFragment(rule,column,min,max){
  return {...rule,rangeUnit:column.unit,min:Number.isFinite(min)?min:null,max:Number.isFinite(max)?max:null}
 }
 function rangeImportChanges(change){
  const {before,after,id,method,key}=change
  if(after===undefined)return before.map((rule,i)=>({...change,id:id+':reset:'+i,before:[rule]}))
  const column=units.descriptor(method,key)
  const existing=orderedRanges(before??[],column)
  const incoming=orderedRanges(after,column)
  const rows=[]
  let first=0
  for(const [i,{rule,span:[min,max]}] of incoming.entries()){
   while(first<existing.length&&compareBounds(existing[first].span[1],min)<=0)first++
   const overlap=[]
   for(let j=first;j<existing.length&&compareBounds(existing[j].span[0],max)<0;j++)
    overlap.push(existing[j])
   if(overlap.length===1&&canonical(overlap[0].rule)===canonical(rule))continue
   const intersections=overlap.map(({rule,span:[start,end]})=>
    compareBounds(start,min)>=0&&compareBounds(end,max)<=0?rule:rangeFragment(rule,column,Math.max(start,min),Math.min(end,max)))
   rows.push({...change,id:id+':import:'+i,before:intersections.length?intersections:undefined,after:[rule],
    overlaps:overlap.map(entry=>entry.rule)})
  }
  return rows
 }
 function templateImportChanges(changes){
  return changes.flatMap(change=>change.kind==='ranges'?rangeImportChanges(change):[change])
 }
 function applyRangeImport(change,accepted,column){
  const before=change.before??[]
  if(change.after===undefined){
   const removed=new Set(accepted.flatMap(row=>row.before))
   return before.filter(rule=>!removed.has(rule))
  }
  const cuts=new Map()
  for(const row of accepted){
   const span=bounds(row.after[0],column)
   for(const rule of row.overlaps){
    if(!cuts.has(rule))cuts.set(rule,[])
    cuts.get(rule).push(span)
   }
  }
  const remaining=before.flatMap(rule=>{
   const spans=cuts.get(rule)
   if(!spans)return [rule]
   const fragments=[]
   let [start,end]=bounds(rule,column)
   for(const [min,max] of spans){
    if(compareBounds(start,min)<0)fragments.push(rangeFragment(rule,column,start,min))
    start=max
   }
   if(compareBounds(start,end)<0)fragments.push(rangeFragment(rule,column,start,end))
   return fragments
  })
  return remaining.concat(accepted.flatMap(row=>row.after))
 }
 function equivalentRangeLimits(left,right,column){
  const leftScale=units.scale(left.unit,column.unit),rightScale=units.scale(right.unit,column.unit)
  return ['up','down'].every(direction=>{
   const a=left[direction]??left,b=right[direction]??right
   return a.relativePercent===b.relativePercent&&compareBounds(a.absolute*leftScale,b.absolute*rightScale)===0
  })
 }
 function combineAdjacentRanges(rules,column){
  const combined=[]
  for(const entry of orderedRanges(rules,column)){
   const previous=combined.at(-1)
   if(previous&&compareBounds(previous.span[1],entry.span[0])===0&&equivalentRangeLimits(previous.rule,entry.rule,column)){
    const span=[previous.span[0],entry.span[1]]
    // Retain explicit directional limits when one of the source ranges has them.
    const rule=previous.rule.up?previous.rule:entry.rule.up?entry.rule:previous.rule
    combined[combined.length-1]={span,rule:rangeFragment(rule,column,...span)}
   }else combined.push(entry)
  }
  return combined.map(entry=>entry.rule)
 }
 function preserveTemplateChanges(proposed,changes,keep){
  const result={...proposed}
  for(const change of changes){
   const {method,kind,key,before,id}=change
   if(kind==='ranges'){
    const accepted=rangeImportChanges(change).filter(row=>!keep.has(row.id))
    const column=units.descriptor(method,key)
    const rules=applyRangeImport(change,accepted,column)
    const rule=tolerance(result,method),ranges={...rule.ranges}
    if(rules.length)ranges[key]=accepted.length?combineAdjacentRanges(rules,column):rules
    else delete ranges[key]
    if(Object.hasOwn(result,method)||rules.length){
     const updated={...rule}
     if(Object.keys(ranges).length)updated.ranges=ranges
     else delete updated.ranges
     result[method]=updated
    }
    continue
   }
   if(before===undefined||!keep.has(id))continue
   const rule=tolerance(result,method)
   result[method]=kind==='base'?{...rule,...before}:{...rule,[kind]:{...rule[kind],[key]:before}}
  }
  return result
 }
 function columnRule(limit,entry){
  const override=limit.columns?.[entry.id]
  if(override)return {unit:entry.unit,absolute:override.absolute*units.scale(override.unit,entry.unit),
   relativePercent:override.relativePercent,configured:override}
  return {unit:entry.unit,absolute:limit.absolute,relativePercent:limit.relativePercent}
 }

 function rangesFor(limit,entry){
  return (limit.ranges?.[entry.id]??[]).map(configured=>{
   const [min,max]=bounds(configured,entry)
   const factor=units.scale(configured.unit,entry.unit)
   const range={min:Number.isFinite(min)?min:null,max:Number.isFinite(max)?max:null,unit:entry.unit,
    configured,checked:0,exceeded:0}
   const normalized=limit=>({absolute:limit.absolute*factor,relativePercent:limit.relativePercent})
   if(!configured.up)return {...range,...normalized(configured)}
   return {...range,up:{...normalized(configured.up),checked:0,exceeded:0},
    down:{...normalized(configured.down),checked:0,exceeded:0}}
  }).sort((a,b)=>(a.min??-Infinity)-(b.min??-Infinity))
 }
 function appliedRange(value,ranges){
  let low=0,high=ranges.length
  while(low<high){
   const middle=(low+high)>>>1
   if(compareBounds(value,ranges[middle].min??-Infinity)<0)high=middle
   else low=middle+1
  }
  const candidate=ranges[low-1]
  return candidate&&compareBounds(value,candidate.max??Infinity)<0?candidate:undefined
 }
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

 function compareOutput(before,after,limit,method,useRanges=true,onExceedance){
  if(!before||!after)return {state:'unavailable',tolerance:limit}
  const issues=new Set(),examples=[],byColumn=new Map()
  let checked=0,exceeded=0,categorical=0
  function aggregate(entry){
   let stats=byColumn.get(entry.id)
   if(!stats){
    stats={id:entry.id,column:entry.column,...columnRule(limit,entry),checked:0,exceeded:0}
    const ranges=useRanges?rangesFor(limit,entry):[]
    if(ranges.length)stats.ranges=ranges
    byColumn.set(entry.id,stats)
   }
   return stats
  }
  function visit(a,b,columnStats,locate){
   const range=columnStats?.ranges&&appliedRange(a,columnStats.ranges)
   const rule=range??columnStats??limit
   const signedDelta=b-a
   const direction=signedDelta>0?'up':signedDelta<0?'down':null
   const directional=direction?range?.[direction]:undefined
   const applied=directional??rule
   checked++
   if(columnStats)columnStats.checked++
   if(range)range.checked++
   if(directional)directional.checked++
   if(signedDelta===0)return
   const delta=Math.abs(signedDelta)
   const allowed=applied.absolute+Math.max(Math.abs(a),Math.abs(b))*(applied.relativePercent/100)
   if(delta<=allowed)return
   exceeded++
   if(columnStats)columnStats.exceeded++
   if(range)range.exceeded++
   if(directional)directional.exceeded++
   if(examples.length>=sampleLimit&&!onExceedance)return
   const example={...locate(),reference:a,computed:b,delta,allowed,
    ...(columnStats?{unit:rule.unit,columnId:columnStats.id,configured:rule.configured}:{}),
    ...(range?{range:{min:range.min,max:range.max,unit:range.unit}}:{}),
    ...(directional?{direction,signedDelta}:{})}
   if(examples.length<sampleLimit)examples.push(example)
   onExceedance?.(example)
  }
  if(before.columns.length!==after.columns.length||before.columns.some((col,i)=>col!==after.columns[i])||before.rows.length!==after.rows.length){
   issues.add('table')
  }else{
   const resolvers=before.columns.map(column=>method?units.resolver(method,before.columns,column):null)
   for(let i=0;i<before.rows.length;i++)for(let j=0;j<before.columns.length;j++){
    const a=before.rows[i][j],b=after.rows[i][j],column=before.columns[j]
    if(typeof a!=='number'||typeof b!=='number'){
     if(a!==b&&!units.equivalentUnitLabel(method,column,a,b))categorical++
     continue
    }
    const resolve=resolvers[j]
    let stats,left=a,right=b
    if(resolve){
     const x=resolve(before.rows[i]),y=resolve(after.rows[i])
     if(!x||!y||x.entry.id!==y.entry.id){issues.add('units');continue}
     stats=aggregate(x.entry);left*=x.factor;right*=y.factor
    }else if(method)stats=aggregate({id:column,column,unit:'1'})
    visit(left,right,stats,()=>({area:'table',line:i+1,column}))
   }
  }
  if(before.map||after.map){
   const a=before.map&&replay.mapShape(before.map),b=after.map&&replay.mapShape(after.map)
   if(!a||!b||a.bins!==b.bins||a.angles!==b.angles)issues.add('map')
   else{
    const previous=new DataView(before.map),current=new DataView(after.map)
    const mapStats=method?['energy','angle','counts'].map(kind=>{
     const id='map:'+kind,entry=units.descriptor(method,id)
     return entry?aggregate(entry):undefined
    }):[]
    for(let offset=8;offset<current.byteLength;offset+=8){
     const x=previous.getFloat64(offset,true),y=current.getFloat64(offset,true)
     if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('invalid map value')
     const index=(offset-8)/8-b.bins,kind=index<0?0:index%(b.bins+1)===0?1:2
     visit(x,y,mapStats[kind],()=>({...replay.mapLocation(offset,b.bins),area:'map'}))
    }
   }
  }
  const state=exceeded?'exceeded':issues.size?'structural':categorical?'categorical':'within'
  return {state,tolerance:limit,checked,exceeded,categorical,issues:[...issues],examples,
   ...(method?{byColumn:[...byColumn.values()]}:{})}
 }
 function compareArchived(earlier,later,{id,method},onExceedance){
  const version=later.report.referenceColumnVersion
  return compareOutput(earlier.outputs.get(id),later.outputs.get(id),tolerance(later.report.referenceTolerances,method),
   version?method:undefined,version>=2,onExceedance)
 }
 function report(earlier,later){
  const summary=Object.fromEntries(states.map(state=>[state,0]))
  const cards=later.report.results.map(({id,method,source})=>{
   const check=compareArchived(earlier,later,{id,method})
   summary[check.state]++
   return {id,method,source,...check}
  })
  return {summary,cards}
 }
 const mapColumns=['map:energy','map:angle','map:counts']
 function csvColumns(card,output){
  if(card.byColumn)return card.byColumn.map(({id,unit})=>({id,unit}))
  if(!output||card.state==='unavailable')return []
  const columns=output.map?[...output.columns,...mapColumns]:output.columns
  return columns.filter(id=>id).map(id=>({id}))
 }
 function csvColumn(sample){
  if(sample.columnId)return sample.columnId
  if(sample.area!=='map')return sample.column
  return sample.column.startsWith('counts [')?mapColumns[2]:sample.column.startsWith('E ')?mapColumns[0]:mapColumns[1]
 }
 const toleranceRatio=(delta,allowed)=>allowed===0?Infinity:Math.abs(delta)/allowed
 function visitFilteredExceedances(earlier,later,card,filters,visit){
  const {column='',direction='',minAbs=0,maxAbs=Infinity,minRatio=0,maxRatio=Infinity}=filters
  if(!card.exceeded)return
  const result=compareArchived(earlier,later,card,sample=>{
   const signed=sample.signedDelta??sample.computed-sample.reference
   const sign=sample.direction??(signed>0?'up':'down')
   const magnitude=Math.abs(signed)
   if((column&&csvColumn(sample)!==column)||(direction&&sign!==direction)||magnitude<minAbs||magnitude>maxAbs)return
   if(minRatio>0||maxRatio<Infinity){
    const ratio=toleranceRatio(signed,sample.allowed)
    if(ratio<minRatio||ratio>maxRatio)return
   }
   visit(sample,signed,sign)
  })
  if(result.exceeded!==card.exceeded)throw Error('comparison snapshots changed')
 }
 function rankExceedances(earlier,later,comparison,filters){
  if(!filters.sort)return undefined
  const rows=[]
  for(const card of comparison.numeric.cards){
   if(filters.method&&card.method!==filters.method)continue
   visitFilteredExceedances(earlier,later,card,filters,(sample,signed,direction)=>{
    const score=filters.sort==='ratio'?toleranceRatio(signed,sample.allowed):Math.abs(signed)
    rows.push({card,sample,signed,direction,score})
   })
  }
  return rows.sort((a,b)=>a.score===b.score?0:a.score>b.score?-1:1)
 }
 function previewExample(card,sample,signedDelta,direction){
  return {...sample,signedDelta,direction,method:card.method,source:card.source,
   ratio:toleranceRatio(signedDelta,sample.allowed)}
 }
 function filteredPreview(earlier,later,comparison,filters,page=1,ranked=rankExceedances(earlier,later,comparison,filters)){
  const offset=(page-1)*sampleLimit
  if(ranked){
   const examples=ranked.slice(offset,offset+sampleLimit).map(({card,sample,signed,direction})=>previewExample(card,sample,signed,direction))
   return {total:ranked.length,examples,offset,pages:Math.ceil(ranked.length/sampleLimit)}
  }
  let total=0
  const examples=[]
  for(const card of comparison.numeric.cards){
   if(filters.method&&card.method!==filters.method)continue
   visitFilteredExceedances(earlier,later,card,filters,(sample,signedDelta,direction)=>{
    total++
    if(total>offset&&examples.length<sampleLimit)examples.push(previewExample(card,sample,signedDelta,direction))
   })
  }
  return {total,examples,offset,pages:Math.ceil(total/sampleLimit)}
 }
 function comparisonCsv(earlier,later,comparison,filters={},ranked=rankExceedances(earlier,later,comparison,filters)){
  const exampleFields=['area','line','column','column_id','unit','reference','computed','signed_delta','direction','allowed',
   'range_min','range_max','range_unit','abs_delta','tolerance_ratio']
  const rows=[['schema_version','row_type','reference_run_id','run_id','result_id','method','status','checked','exceeded',
   'examples','categorical','issues',...exampleFields]]
  const parts=['\uFEFF']
  const flush=()=>{if(rows.length){parts.push(measure.csv(rows));rows.length=0}}
  const context=card=>[comparison.earlier.id,comparison.later.id,card.id,card.method]
  const emit=(card,sample,signed,sign)=>{
   rows.push([2,'exceedance',...context(card),'','','','','','',sample.area,sample.line,sample.column,sample.columnId??'',
    sample.unit??'',sample.reference,sample.computed,signed,sign,sample.allowed,
    sample.range?.min??'',sample.range?.max??'',sample.range?.unit??'',Math.abs(signed),toleranceRatio(signed,sample.allowed)])
   if(rows.length>=512)flush()
  }
  for(const card of comparison.numeric.cards){
   if(filters.method&&card.method!==filters.method)continue
   const examples=card.examples??[]
   rows.push([2,'result',...context(card),card.state,card.checked??'',card.exceeded??'',examples.length,card.categorical??'',
    card.issues?.join('|')??'',...exampleFields.map(()=>'')])
   if(!ranked)visitFilteredExceedances(earlier,later,card,filters,(sample,signed,sign)=>emit(card,sample,signed,sign))
  }
  if(ranked)for(const {card,sample,signed,direction} of ranked)emit(card,sample,signed,direction)
  flush()
  return new Blob(parts,{type:'text/csv;charset=utf-8'})
 }
 return {capture,read,validTolerance,validProfile,validColumnRanges,tolerance,mergeProfile,templateChanges,templateImportChanges,preserveTemplateChanges,compareOutput,report,csvColumns,rankExceedances,filteredPreview,comparisonCsv}
})()
if(typeof module!=='undefined')module.exports=ProjectReference
