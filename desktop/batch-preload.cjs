const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('studioBatch',{
 choose:(kind,title)=>ipcRenderer.invoke('batch:choose',kind,title),
 restore:()=>ipcRenderer.invoke('batch:restore'),
 openFolder:title=>ipcRenderer.invoke('batch:open-folder',title),
 switchQueue:id=>ipcRenderer.invoke('batch:switch',id),
 detach:()=>ipcRenderer.invoke('batch:detach'),
 forget:()=>ipcRenderer.invoke('batch:forget'),
 exportQueues:(ids,title)=>ipcRenderer.invoke('batch:export',ids,title),
 importPreview:title=>ipcRenderer.invoke('batch:import-preview',title),
 importChoose:(index,kind,title)=>ipcRenderer.invoke('batch:import-choose',index,kind,title),
 importApply:()=>ipcRenderer.invoke('batch:import-apply'),
 preview:request=>ipcRenderer.invoke('batch:preview',request),
 start:()=>ipcRenderer.invoke('batch:start'),
 stop:()=>ipcRenderer.invoke('batch:stop'),
 onProgress:listener=>{
  const receive=(_event,progress)=>listener(progress)
  ipcRenderer.on('batch:progress',receive)
  return ()=>ipcRenderer.removeListener('batch:progress',receive)
 }
})
