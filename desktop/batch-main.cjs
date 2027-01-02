const {app,ipcMain,dialog,utilityProcess}=require('electron')
const path=require('node:path')
const {randomUUID}=require('node:crypto')
const {realpath,stat}=require('node:fs/promises')
const {limit,selection}=require('./lab/batch-summary')
const Registry=require('./batch-registry.cjs')

module.exports=function attachFolderReplay(window){
 const contents=window.webContents
 const profile=path.join(app.getPath('userData'),'batch-session.json')
 let state,workingId,draft={},prepared,importPlan,busy=false,child,stopActive
 const ready=Registry.load(profile).then(saved=>{state=saved;workingId=saved.active})
 const persist=()=>Registry.persist(profile,state)
 const current=()=>state.queues.find(queue=>queue.id===workingId)
 const folders=()=>current()?.directories??draft
 const metadata=()=>({active:workingId,queues:state.queues.map(queue=>({
  id:queue.id,name:queue.label||path.basename(queue.directories.output)||queue.directories.output,
  output:queue.directories.output,progress:queue.progress,pending:queue.expectContinuation
 }))})
 const available=directory=>directory?stat(directory).then(info=>info.isDirectory(),()=>false):false
 const fail=(code,message)=>({failure:{code,message}})
 const trusted=event=>{
  const frame=event.senderFrame
  return event.sender===contents&&frame&&frame===contents.mainFrame&&
   frame.url.split(/[?#]/,1)[0]==='studio://lab/index.html'
 }
 const guard=operation=>async(event,...args)=>{
  if(!trusted(event))return fail('denied','Project queue window required.')
  if(busy)return fail('busy','A folder operation is still active.')
  busy=true
  try{await ready;return await operation(...args)}
  catch(error){return fail(error.code||'batch-error',error.message)}
  finally{busy=false}
 }
 function run(request){
  return new Promise(resolve=>{
   const worker=utilityProcess.fork(path.join(__dirname,'batch-worker.cjs'),[],{
    serviceName:'Analytics Studio batch replay',stdio:'ignore'
   })
   child=worker
   let spawned=false,stopped=false
   stopActive=request.token?()=>{
    if(!stopped){
     stopped=true
     if(spawned)worker.postMessage({stop:true})
    }
   }:undefined
   const complete=result=>{
    if(child===worker){child=undefined;stopActive=undefined}
    resolve(result)
   }
   worker.on('message',message=>{
    if(message.progress){
     if(!contents.isDestroyed())contents.send('batch:progress',message.progress)
    }else{
     complete(message)
     worker.kill()
    }
   })
   worker.once('exit',()=>complete(fail('worker-exited','The batch process stopped. Reopen the summary and preview the remaining archives.')))
   worker.once('spawn',()=>{
    spawned=true
    worker.postMessage(request)
    if(stopped)worker.postMessage({stop:true})
   })
  })
 }
 function activate(queue){
  state.active=workingId=queue.id
  draft={}
  prepared=undefined
 }
 function register(paths){
  let queue=state.queues.find(item=>Registry.sameFolder(item.directories.output,paths.output))
  if(!queue){
   queue={id:randomUUID(),directories:{output:paths.output},expectContinuation:false,progress:null}
   state.queues.unshift(queue)
  }
  if(paths.input)queue.directories.input=paths.input
  activate(queue)
  return queue
 }
 async function pick(kind,title){
  const {canceled,filePaths}=await dialog.showOpenDialog(window,{
   title:typeof title==='string'?title.slice(0,160):undefined,
   defaultPath:folders()[kind],properties:['openDirectory']
  })
  if(canceled||!filePaths[0])return
  return realpath(filePaths[0])
 }
 async function restore(queue,response){
  const paths={...folders()}
  const inputMissing=!!paths.input&&!await available(paths.input)
  const expected=!!queue?.expectContinuation
  const result=()=>({paths,inputMissing,expected,registry:metadata()})
  if(!paths.output)return result()
  if(!response&&!await available(paths.output))return {...result(),outputMissing:true}
  response??=await run({restore:true,output:paths.output,open:true})
  if(response.failure)return {...result(),failure:response.failure}
  const continuation=response.result?.continuation
  if(queue){
   const pending=!!continuation
   const checked=Registry.progress(continuation)
   if(queue.expectContinuation!==pending||(checked&&
     (queue.progress?.completed!==checked.completed||queue.progress?.total!==checked.total))){
    queue.expectContinuation=pending
    if(checked)queue.progress=checked
    await persist()
   }
  }
  return {...result(),restored:response.result}
 }
 const handlers={
  'batch:choose':guard(async(kind,title)=>{
   if(!['input','output'].includes(kind))return fail('denied','Select a project or report folder.')
   const folder=await pick(kind,title)
   if(!folder)return {canceled:true}
   const bound=current()
   if(kind==='output'&&bound&&!Registry.sameFolder(folder,bound.directories.output)){
    workingId=null
    draft={}
   }
   folders()[kind]=folder
   prepared=undefined
   if(current())await persist()
   return {path:folder,paths:{...folders()},registry:metadata()}
  }),
  'batch:restore':guard(async()=>restore(current())),
  'batch:open-folder':guard(async title=>{
   const output=await pick('output',title)
   if(!output)return {canceled:true}
   const response=await run({restore:true,output,open:true})
   if(response.failure)return response
   const queue=register({output})
   await persist()
   return restore(queue,response)
  }),
  'batch:switch':guard(async id=>{
   const queue=state.queues.find(item=>item.id===id)
   if(!queue)return fail('queue-missing','This queue is not in the saved list.')
   activate(queue)
   await persist()
   return restore(queue)
  }),
  'batch:detach':guard(async()=>{
   workingId=null
   draft={}
   prepared=undefined
   return {paths:{},registry:metadata()}
  }),
  'batch:forget':guard(async()=>{
   const saved=current()
   if(!saved)return fail('queue-missing','This queue is not in the saved list.')
   state.queues=state.queues.filter(item=>item.id!==saved.id)
   if(state.active===saved.id)state.active=state.queues[0]?.id??null
   workingId=null
   draft={}
   prepared=undefined
   await persist()
   return {paths:{},registry:metadata()}
  }),
  'batch:export':guard(async(ids,title)=>{
   if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)return fail('queue-missing','Choose saved queues to export.')
   const queues=ids.map(id=>state.queues.find(item=>item.id===id))
   if(queues.some(queue=>!queue))return fail('queue-missing','A selected queue is no longer saved.')
   const {canceled,filePath}=await dialog.showSaveDialog(window,{
    title:typeof title==='string'?title.slice(0,160):undefined,defaultPath:'analytics-queues.asqueues',
    filters:[{name:'Analytics Studio queues',extensions:['asqueues']}]
   })
   if(canceled||!filePath)return {canceled:true}
   const filename=filePath.toLowerCase().endsWith('.asqueues')?filePath:filePath+'.asqueues'
   return run({exchange:'export',filename,outputs:queues.map(queue=>queue.directories.output)})
  }),
  'batch:import-preview':guard(async title=>{
   importPlan=undefined
   const {canceled,filePaths}=await dialog.showOpenDialog(window,{
    title:typeof title==='string'?title.slice(0,160):undefined,properties:['openFile'],
    filters:[{name:'Analytics Studio queues',extensions:['asqueues']}]
   })
   if(canceled||!filePaths[0])return {canceled:true}
   const filename=filePaths[0]
   const response=await run({exchange:'read',filename})
   if(!response.result)return response
   const {fingerprint,queues}=response.result
   importPlan={filename,fingerprint,bindings:queues.map(()=>({}))}
   return {queues}
  }),
  'batch:import-choose':guard(async(index,kind,title)=>{
   const binding=Number.isSafeInteger(index)&&importPlan?.bindings[index]
   if(!binding||!['input','parent'].includes(kind))return fail('queue-archive','Reopen the queue archive.')
   const {canceled,filePaths}=await dialog.showOpenDialog(window,{
    title:typeof title==='string'?title.slice(0,160):undefined,
    defaultPath:binding[kind],properties:['openDirectory']
   })
   if(canceled||!filePaths[0])return {canceled:true}
   binding[kind]=await realpath(filePaths[0])
   return {path:binding[kind]}
  }),
  'batch:import-apply':guard(async()=>{
   if(!importPlan||importPlan.bindings.some(binding=>!binding.input||!binding.parent))
    return fail('queue-input','Choose both folders for every imported queue.')
   const response=await run({exchange:'import',...importPlan})
   if(!response.result)return response
   importPlan=undefined
   for(const item of response.result){
    const queue=register({input:item.input,output:item.output})
    queue.label=item.label
    queue.expectContinuation=!!item.continuation
    queue.progress=Registry.progress(item.continuation)
   }
   await persist()
   const {summary,continuation}=response.result.at(-1)
   return {...await restore(current(),{result:{summary,continuation}}),imported:response.result.length}
  }),
  'batch:preview':guard(async data=>{
   prepared=undefined
   const directories=folders()
   if(!directories.input||!directories.output)return fail('missing-folders','Choose both folders.')
   if(typeof data?.summaryHash!=='string'||!/^[a-f0-9]{64}$/.test(data.summaryHash))
    return fail('summary-mismatch','Select a folder summary.')
   const resume=data.resume===true
   const request=resume?undefined:selection(data.methods,data.sources)
   if(request&&Buffer.byteLength(JSON.stringify(request))>limit)return fail('batch-error','Retry selection exceeds 32 MiB.')
   const payload={...directories,request,summaryHash:data.summaryHash,resume}
   const response=await run(payload)
   if(!response.result)return response
   const {preview,token}=response.result
   const queue=register(directories)
   if(preview.continuation){
    queue.expectContinuation=true
    queue.progress=Registry.progress({completed:preview.continuation.completed,total:preview.continuation.sources.length})
   }
   await persist()
   prepared={payload:{...payload,token},queueId:queue.id}
   return {preview,registry:metadata()}
  }),
  'batch:start':guard(async()=>{
   if(!prepared)return fail('preview-changed','Preview the selection before starting.')
   const {payload,queueId}=prepared
   prepared=undefined
   const queue=current()
   if(queue?.id!==queueId)return fail('preview-changed','Choose and preview the queue again.')
   if(!queue.expectContinuation){
    queue.expectContinuation=true
    await persist()
   }
   const response=await run(payload)
   if(response.result){
    queue.expectContinuation=response.result.paused
    queue.progress=Registry.progress(response.result)
    await persist()
   }
   return {...response,registry:metadata()}
  }),
  'batch:stop':event=>{
   if(!trusted(event))return fail('denied','Project queue window required.')
   if(!stopActive)return {stopping:false}
   stopActive()
   return {stopping:true}
  }
 }
 for(const [name,handler] of Object.entries(handlers))ipcMain.handle(name,handler)
 contents.once('destroyed',()=>{
  child?.kill()
  for(const name of Object.keys(handlers))ipcMain.removeHandler(name)
 })
}
