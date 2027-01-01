const {retrySelection,restoreFolder}=require('./lab/project-cli.cjs')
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
  const result=request.restore?await restoreFolder(request):await retrySelection(request,onProgress,()=>stopped)
  port.postMessage({result})
 }catch(error){
  port.postMessage({failure:{code:error.code||'batch-error',message:error.message}})
 }
})
