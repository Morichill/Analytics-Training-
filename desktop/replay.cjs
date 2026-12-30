const {BrowserWindow,protocol}=require('electron')
const run=require('./lab/project-cli.cjs')

module.exports=async function replay(args,loadLocal){
 let window,inputs=new Map()
 protocol.handle('studio',request=>{
  const match=/^studio:\/\/lab\/__replay_input\/([a-f0-9]{64})$/.exec(request.url)
  if(!match)return loadLocal(request)
  const file=inputs.get(match[1])
  return file?new Response(file.stream()):new Response('Not found',{status:404})
 })

 async function recalculate(entry,files){
  if(!window){
   window=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}})
   window.webContents.setWindowOpenHandler(()=>({action:'deny'}))
   window.webContents.on('will-navigate',event=>event.preventDefault())
   await window.loadURL('studio://lab/index.html')
  }

  inputs=new Map()
  for(const hash of [entry.recipe?.hash,entry.recipe?.expectedHash]){
   if(files.has(hash))inputs.set(hash,files.get(hash))
  }
  try{
   return await window.webContents.executeJavaScript(`(${inRenderer.toString()})(JSON.parse(${JSON.stringify(JSON.stringify(entry))}))`)
  }finally{inputs.clear()}
 }

 try{return await run(args,recalculate)}
 finally{if(window&&!window.isDestroyed())window.destroy()}
}

async function inRenderer(entry){
 const source=async hash=>{
  const response=await fetch('/__replay_input/'+hash)
  return response.ok?response.blob():null
 }
 let computed
 const result=await ProjectReplay.check(entry,source,(_,output)=>{computed=output})
 if(computed?.map){
  computed.map={format:'rbs-f64le',encoding:'base64',data:new Uint8Array(computed.map).toBase64()}
 }
 return {result,computed}
}
