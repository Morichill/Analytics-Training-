const SampleProject=(()=>{
 const key='analytics-studio-projects-v1',format='analytics-studio-sample',version=1
 const limit=1200000
 const methods=['camera','xrd','rings']
 const clean=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
 const id=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(value)
 const time=value=>typeof value==='string'&&value.length===24&&Number.isFinite(Date.parse(value))
 const cell=value=>value===null||typeof value==='boolean'||Number.isFinite(value)||typeof value==='string'&&value.length<=256
 function validResult(row){
  return row&&id(row.id)&&time(row.savedAt)&&clean(row.appVersion,32)&&methods.includes(row.method)&&clean(row.source,256)&&
   Array.isArray(row.columns)&&row.columns.length>0&&row.columns.length<=24&&row.columns.every(col=>clean(col,64))&&
   Array.isArray(row.rows)&&row.rows.length>0&&row.rows.length<=10000&&
   row.rows.every(line=>Array.isArray(line)&&line.length===row.columns.length&&line.every(cell))
 }
 function unique(items){return new Set(items.map(item=>item.id)).size===items.length}
 function valid(project){
  return project&&project.format===format&&project.version===version&&id(project.id)&&clean(project.name,120)&&
   time(project.createdAt)&&Array.isArray(project.results)&&project.results.length<=200&&project.results.every(validResult)&&unique(project.results)
 }
 function parse(text){
  if(typeof text!=='string'||text.length>limit)throw Error('size')
  const value=JSON.parse(text)
  if(!valid(value))throw Error('invalid project')
  // Only keep the fields used by the current format.
  const results=value.results.map(({id,savedAt,appVersion,method,source,columns,rows})=>({id,savedAt,appVersion,method,source,columns,rows}))
  return {format,version,id:value.id,name:value.name,createdAt:value.createdAt,results}
 }
 function read(storage){
  const text=storage.getItem(key)
  if(text===null)return {active:null,projects:[]}
  if(text.length>limit)throw Error('size')
  const value=JSON.parse(text)
  if(!value||!Array.isArray(value.projects)||value.projects.length>40||!value.projects.every(valid)||!unique(value.projects)||
   (value.projects.length?!value.projects.some(project=>project.id===value.active):value.active!==null))throw Error('invalid collection')
  return value
 }
 function write(storage,state){
  const text=JSON.stringify(state)
  if(text.length>limit||state.projects.length>40)throw Error('size')
  storage.setItem(key,text)
 }
 function create(idValue,name,date){
  const project={format,version,id:idValue,name,createdAt:date,results:[]}
  if(!valid(project))throw Error('invalid project name')
  return project
 }
 function append(project,result){
  if(!validResult(result)||project.results.length>=200||project.results.some(row=>row.id===result.id))throw Error('invalid result')
  return {...project,results:[...project.results,result]}
 }
 return {parse,read,write,create,append,limit}
})()
if(typeof module!=='undefined')module.exports=SampleProject
