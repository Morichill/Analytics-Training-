const assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs/promises')
const SampleProject=require('../project')
const ProjectReplay=require('../project-replay')

const methods=['camera','xrd','rings','powder','pattern','spots','grains','blind','penta','gan','sic','tin','measure','petro','rbs','ion','transport','scan','lab']

function launcher(executable){
 const directory=path.dirname(executable)
 const bundle=path.join(directory,'resources','app','lab','project-cli.cjs')
 const windows=process.platform==='win32'
 const command=windows?executable:path.join(directory,'analytics-replay')
 const env={...process.env}
 if(windows)env.ELECTRON_RUN_AS_NODE='1'
 delete env.DISPLAY
 delete env.WAYLAND_DISPLAY
 return (args,status)=>{
  const invocation=windows?[bundle,...args]:args
  const result=spawnSync(command,invocation,{env,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024})
  assert.equal(result.status,status,result.stderr||String(result.error??''))
  return result.stdout
 }
}

async function checkReport(archive,raw,gui){
 const {project}=await SampleProject.unpack(new Blob([await fs.readFile(archive)]))
 const report=JSON.parse(raw)
 assert.equal(report.format,'analytics-studio-cli-recalculation')
 assert.equal(report.version,1)
 assert.deepEqual(report.methods,methods)
 assert.deepEqual(report.project,{id:project.id,name:project.name})
 assert.equal(report.results.length,project.results.length)
 assert.deepEqual(report.results.map(({files,recipe,computed,...result})=>result),gui.results)
 for(const [index,result] of report.results.entries()){
  const entry=project.results[index]
  assert.deepEqual(result.files,entry.files)
  assert.deepEqual(result.recipe,entry.recipe)
  if(['match','different','shape'].includes(result.state)){
   assert.equal(result.computed.rows.length,result.rows)
   assert(result.computed.columns.length)
  }else assert.equal(result.computed,undefined)
 }
 return report
}

async function checkPackagedReplay(executable,root){
 const run=launcher(executable)
 const archive=path.resolve(root,'sample.asproj'),mixed=path.resolve(root,'mixed.asproj')
 const readGui=async name=>JSON.parse(await fs.readFile(path.join(root,name),'utf8'))
 const raw=run([archive],0)
 const report=await checkReport(archive,raw,await readGui('recalculation.json'))
 assert.equal(report.appVersion,require(path.join(path.dirname(executable),'resources','app','package.json')).version)
 assert.deepEqual(report.results.map(row=>row.method),methods)
 const ion=report.results.find(row=>row.method==='ion')
 const map=ion.computed.map
 assert.equal(map.format,'rbs-f64le')
 assert.equal(map.encoding,'base64')
 const decoded=Uint8Array.from(Buffer.from(map.data,'base64')).buffer
 const shape=ProjectReplay.mapShape(decoded)
 assert(shape)
 assert.equal(shape.bins*shape.angles,ion.cells)
 const saved=await SampleProject.unpack(new Blob([await fs.readFile(archive)]))
 const original=saved.files.find(file=>file.meta.hash===ion.recipe.expectedHash)
 assert.deepEqual(Buffer.from(decoded),Buffer.from(await original.blob.arrayBuffer()))

 const mixedRaw=run([mixed],1)
 await checkReport(mixed,mixedRaw,await readGui('differences.json'))
 const args=[archive,'--method','rings','--method','penta']
 const selected=run(args,0)
 assert.deepEqual(JSON.parse(selected).results.map(row=>row.method),['rings','penta'])
 assert.equal(run([archive,'--method','unknown'],2),'')
 const destination=path.resolve(root,'cli-selected.json')
 assert.equal(run([...args,'--output',destination],0),'')
 assert.equal(await fs.readFile(destination,'utf8'),selected)
 assert.equal(run([...args,'--output',destination],2),'')
 await fs.writeFile(path.join(root,'cli-recalculation.json'),raw)
 await fs.writeFile(path.join(root,'cli-differences.json'),mixedRaw)
 console.log('Packaged CLI matched the GUI for all 19 methods, including image inputs and all RBS map channels.')
}

async function checkTransferredReplay(executable,archive,mixedArchive,destination){
 const run=launcher(executable),sourceDir=path.dirname(archive)
 await fs.mkdir(destination,{recursive:true})
 for(const [file,status,name] of [[archive,0,'cli-recalculation.json'],[mixedArchive,1,'cli-differences.json']]){
  const raw=run([path.resolve(file)],status)
  const expected=JSON.parse(await fs.readFile(path.join(sourceDir,name),'utf8'))
  assert.deepEqual(JSON.parse(raw),expected)
  await fs.writeFile(path.join(destination,name),raw)
 }
 console.log('CLI on Linux ARM64 reproduced both original Windows x64 JSON reports, including every calculated row and RBS map value.')
}

module.exports={checkPackagedReplay,checkTransferredReplay}
