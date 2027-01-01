const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('studioBatch',{
 choose:(kind,title)=>ipcRenderer.invoke('batch:choose',kind,title),
 preview:request=>ipcRenderer.invoke('batch:preview',request),
 start:()=>ipcRenderer.invoke('batch:start'),
 onProgress:listener=>{
  const receive=(_event,progress)=>listener(progress)
  ipcRenderer.on('batch:progress',receive)
  return ()=>ipcRenderer.removeListener('batch:progress',receive)
 }
})
