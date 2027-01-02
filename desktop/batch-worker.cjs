const {retrySelection,restoreFolder}=require('./lab/project-cli.cjs')
const Exchange=require('./batch-exchange.cjs')
const port=process.parentPort
let stopped=false
port.on('message',event=>{if(event.data?.stop===true)stopped=true})
port.once('message',async event=>{
 try{
  let phase,lastTime=0
  const onProgress=progress=>{
   const now=performance.now()
   if(progress.phase==='checking'&&phase==='checking'&&progress.completed!==progress.total&&now-lastTime<100)return
   phase=progress.phase
   lastTime=now
   port.postMessage({progress})
  }
  const request=event.data
  let result
  if(request.exchange==='export')result=await Exchange.exportQueues(request.filename,request.outputs)
  else if(request.exchange==='read')result=await Exchange.previewArchive(request.filename)
  else if(request.exchange==='import')result=await Exchange.importQueues(request.filename,request.fingerprint,request.bindings)
  else result=request.restore?await restoreFolder(request):await retrySelection(request,onProgress,()=>stopped)
  port.postMessage({result})
 }catch(error){
  port.postMessage({failure:{code:error.code||'batch-error',message:error.message}})
 }
})
