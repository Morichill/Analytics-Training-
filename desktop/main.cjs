const {app,BrowserWindow,session,shell,protocol,net}=require('electron')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const root=path.join(__dirname,'lab')
const replayIndex=process.argv.indexOf('--studio-project-replay')
const replayMode=replayIndex>=0&&process.argv[replayIndex+1]==='--'
if(replayMode)app.disableHardwareAcceleration()
else{
 const givenProfile=app.commandLine.getSwitchValue('user-data-dir')
 if(givenProfile){
  const profile=path.resolve(givenProfile)
  // Use the explicitly chosen profile for both main-process preferences
  // and Chromium storage, including separate instances used in tests.
  app.setPath('userData',profile)
  app.setPath('sessionData',profile)
 }
}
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
function open(url,studio=false){
 const win=new BrowserWindow({width:1500,height:950,minWidth:780,minHeight:600,autoHideMenuBar:true,backgroundColor:'#edf3fa',
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,
   ...(studio?{preload:path.join(__dirname,'batch-preload.cjs')}: {})}})
 if(studio)require('./batch-main.cjs')(win)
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
  const sourceHosts=['europepmc.org','creativecommons.org','myscope.training','www.doitpoms.ac.uk']
  const cameraSource=u.hostname==='nvlpubs.nist.gov'&&u.pathname==='/nistpubs/SpecialPublications/NIST.SP.260-245.pdf'
  const epidoteSource=(u.hostname==='journals.iucr.org'&&u.pathname==='/m/issues/2026/02/00/vq5008/index.html')||
   (u.hostname==='zenodo.org'&&['/records/10707646','/records/7629237'].includes(u.pathname))
  if(u.protocol==='https:'&&(sourceHosts.includes(u.hostname)||cameraSource||epidoteSource))shell.openExternal(u.href)
 }catch{}
}
app.whenReady().then(async()=>{
 session.defaultSession.setPermissionRequestHandler((web,perm,cb)=>cb(false))
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,cb)=>cb({cancel:true}))
 const loadLocal=request=>{
  const p=local(request.url)
  if(!p)return new Response('Not found',{status:404})
  const range=request.headers.get('range')
  return net.fetch(pathToFileURL(p).href,{headers:range?{range}:{}})
 }
 if(replayMode){
  const replay=require('./replay.cjs')
  app.exit(await replay(process.argv.slice(replayIndex+2),loadLocal))
 }else{
  protocol.handle('studio',loadLocal)
  open('studio://lab/index.html',true)
 }
})
app.on('window-all-closed',()=>{if(!replayMode)app.quit()})
