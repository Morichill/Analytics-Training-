const {ipcMain,dialog,utilityProcess}=require('electron')
const path=require('node:path')
const {limit,selection}=require('./lab/batch-summary')

module.exports=function attachFolderReplay(window){
 const contents=window.webContents
 const directories={}
 let prepared,busy=false,child,stopActive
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
  try{return await operation(...args)}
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
 ipcMain.handle('batch:choose',guard(async(kind,title)=>{
  if(!['input','output'].includes(kind))return fail('denied','Select a project or report folder.')
  const {canceled,filePaths}=await dialog.showOpenDialog(window,{
   title:typeof title==='string'?title.slice(0,160):undefined,
   defaultPath:directories[kind],properties:['openDirectory']
  })
  if(canceled||!filePaths[0])return {canceled:true}
  directories[kind]=filePaths[0]
  prepared=undefined
  return {path:directories[kind]}
 }))
 ipcMain.handle('batch:preview',guard(async data=>{
  prepared=undefined
  if(!directories.input||!directories.output)return fail('missing-folders','Choose both folders.')
  if(typeof data?.summaryHash!=='string'||!/^[a-f0-9]{64}$/.test(data.summaryHash))
   return fail('summary-mismatch','Select a folder summary.')
  const resume=data.resume===true
  const request=resume?undefined:selection(data.methods,data.sources)
  if(request&&Buffer.byteLength(JSON.stringify(request))>limit)return fail('batch-error','Retry selection exceeds 32 MiB.')
  const payload={...directories,request,summaryHash:data.summaryHash,resume}
  const response=await run(payload)
  if(response.result){
   const {preview,token}=response.result
   prepared={...payload,token}
   return {preview}
  }
  return response
 }))
 ipcMain.handle('batch:start',guard(async()=>{
  if(!prepared)return fail('preview-changed','Preview the selection before starting.')
  const payload=prepared
  prepared=undefined
  return run(payload)
 }))
 ipcMain.handle('batch:stop',event=>{
  if(!trusted(event))return fail('denied','Project queue window required.')
  if(!stopActive)return {stopping:false}
  stopActive()
  return {stopping:true}
 })
 contents.once('destroyed',()=>{
  child?.kill()
  for(const name of ['batch:choose','batch:preview','batch:start','batch:stop'])ipcMain.removeHandler(name)
 })
}
