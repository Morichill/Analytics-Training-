const {retrySelection}=require('./lab/project-cli.cjs')
const port=process.parentPort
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
  port.postMessage({result:await retrySelection(event.data,onProgress)})
 }catch(error){
  port.postMessage({failure:{code:error.code||'batch-error',message:error.message}})
 }
})
