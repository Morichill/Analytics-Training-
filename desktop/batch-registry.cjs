const path=require('node:path')
const {randomUUID}=require('node:crypto')
const {mkdir,readFile,rename,rm,writeFile}=require('node:fs/promises')

const empty=()=>({version:2,active:null,queues:[]})
function directories(value){
 const result={}
 for(const kind of ['input','output']){
  const name=value?.[kind]
  if(typeof name==='string'&&path.isAbsolute(name))result[kind]=path.normalize(name)
 }
 return result
}
function progress(value){
 return Number.isSafeInteger(value?.total)&&value.total>0&&Number.isSafeInteger(value.completed)&&
  value.completed>=0&&value.completed<=value.total?{completed:value.completed,total:value.total}:null
}
function sameFolder(first,second){
 if(!first||!second)return false
 return process.platform==='win32'?first.toLowerCase()===second.toLowerCase():first===second
}
function decode(text){
 const raw=JSON.parse(text),state=empty()
 if(raw?.version===1){
  const folders=directories(raw.directories)
  if(folders.output){
   const queue={id:randomUUID(),directories:folders,expectContinuation:raw.expectContinuation===true,progress:null}
   state.queues.push(queue)
   state.active=queue.id
  }
  return state
 }
 if(raw?.version!==2||!Array.isArray(raw.queues))return state
 const seen=new Set()
 for(const entry of raw.queues){
  const folders=directories(entry?.directories)
  if(typeof entry?.id!=='string'||!entry.id||seen.has(entry.id)||!folders.output||
     state.queues.some(queue=>sameFolder(queue.directories.output,folders.output)))continue
  seen.add(entry.id)
  state.queues.push({id:entry.id,directories:folders,expectContinuation:entry.expectContinuation===true,
   progress:progress(entry.progress),label:typeof entry.label==='string'&&entry.label.length<=1024?entry.label:undefined})
 }
 if(seen.has(raw.active))state.active=raw.active
 return state
}
async function load(file){
 try{return decode(await readFile(file,'utf8'))}
 catch{return empty()}
}
async function persist(file,value){
 const temp=file+'.'+randomUUID()+'.tmp'
 await mkdir(path.dirname(file),{recursive:true})
 try{
  await writeFile(temp,JSON.stringify(value)+'\n',{flag:'wx'})
  await rename(temp,file)
 }finally{await rm(temp,{force:true})}
}
module.exports={load,persist,sameFolder,progress}
