const {app,BrowserWindow,session,shell,protocol,net}=require('electron')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const root=path.join(__dirname,'lab')
protocol.registerSchemesAsPrivileged([{scheme:'studio',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
function local(url){
 try{
  const u=new URL(url)
  if(u.protocol!=='studio:'||u.host!=='lab')return
  const p=path.resolve(root,'.'+decodeURIComponent(u.pathname))
  const rel=path.relative(root,p)
  if(rel&&!rel.startsWith('..')&&!path.isAbsolute(rel))return p
 }catch{}
}
function open(url){
 const win=new BrowserWindow({width:1500,height:950,minWidth:780,minHeight:600,autoHideMenuBar:true,backgroundColor:'#edf3fa',
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}})
 win.webContents.setWindowOpenHandler(({url})=>{
  if(local(url))open(url)
  else external(url)
  return {action:'deny'}
 })
 win.webContents.on('will-navigate',(e,url)=>{
  if(!local(url)){e.preventDefault();external(url)}
 })
 win.loadURL(url)
}
function external(url){
 try{
  const u=new URL(url)
  if(u.protocol==='https:'&&['europepmc.org','creativecommons.org','myscope.training','www.doitpoms.ac.uk'].includes(u.hostname))shell.openExternal(u.href)
 }catch{}
}
app.whenReady().then(()=>{
 session.defaultSession.setPermissionRequestHandler((web,perm,cb)=>cb(false))
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,cb)=>cb({cancel:true}))
 protocol.handle('studio',request=>{
  const p=local(request.url)
  if(!p)return new Response('Not found',{status:404})
  const range=request.headers.get('range')
  return net.fetch(pathToFileURL(p).href,{headers:range?{range}:{}})
 })
 open('studio://lab/index.html')
})
app.on('window-all-closed',()=>app.quit())
