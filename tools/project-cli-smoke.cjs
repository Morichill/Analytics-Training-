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
  const timeout=['--batch','--batch-dir'].includes(args[0])?360000:120000
  const result=spawnSync(command,invocation,{env,encoding:'utf8',timeout,maxBuffer:16*1024*1024})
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

function batchArgs(archives,directory,...options){
 return ['--batch','--output-dir',directory,...options,'--',...archives]
}

async function checkBatch(run,root,archive,mixed,raw,mixedRaw){
 const invalid=path.resolve(root,'invalid.asproj'),directory=path.resolve(root,'cli-batch')
 const corrupted=await fs.readFile(archive)
 corrupted[corrupted.length-1]^=1
 await fs.writeFile(invalid,corrupted)
 const args=batchArgs([archive,invalid,mixed],directory)
 const rawSummary=run(args,2)
 const summary=JSON.parse(rawSummary)
 assert.equal(summary.format,'analytics-studio-cli-batch-summary')
 assert.equal(summary.version,1)
 assert.equal(summary.appVersion,JSON.parse(raw).appVersion)
 assert.equal(summary.exitCode,2)
 assert.deepEqual(summary.totals,{total:3,match:1,needs_review:1,error:1})
 assert.deepEqual(summary.methods,methods)
 assert.deepEqual(summary.projects.map(({source,report,status,exitCode})=>[source,report,status,exitCode]),[
  ['sample.asproj','project-001.json','match',0],
  ['invalid.asproj','project-002.json','error',2],
  ['mixed.asproj','project-003.json','needs_review',1]
 ])
 assert.deepEqual(summary.projects[0].project,JSON.parse(raw).project)
 assert.deepEqual(summary.projects[2].project,JSON.parse(mixedRaw).project)
 assert.equal(summary.projects[1].error.code,'invalid_original_digest')
 const read=name=>fs.readFile(path.join(directory,name),'utf8')
 assert.equal(await read('project-001.json'),raw)
 assert.equal(await read('project-003.json'),mixedRaw)
 assert.deepEqual(JSON.parse(await read('project-002.json')),{
  format:'analytics-studio-cli-project-failure',version:1,appVersion:summary.appVersion,source:'invalid.asproj',error:summary.projects[1].error
 })
 assert.equal(await read('summary.json'),rawSummary)
 assert.equal(run(args,2),'')
 assert.equal(await read('summary.json'),rawSummary)

 const duplicate=path.resolve(root,'batch-input','sample.asproj')
 await fs.mkdir(path.dirname(duplicate),{recursive:true})
 await fs.copyFile(mixed,duplicate)
 const filtered=path.resolve(root,'cli-batch-filtered')
 const selection=['--method','camera']
 const filteredSummary=JSON.parse(run(batchArgs([archive,duplicate],filtered,...selection),1))
 assert.deepEqual(filteredSummary.methods,['camera'])
 assert.deepEqual(filteredSummary.projects.map(({source,status})=>[source,status]),[['sample.asproj','match'],['sample.asproj','needs_review']])
 assert.deepEqual(filteredSummary.totals,{total:2,match:1,needs_review:1,error:0})
 for(const {report} of filteredSummary.projects){
  const payload=JSON.parse(await fs.readFile(path.join(filtered,report),'utf8'))
  assert.deepEqual(payload.results.map(result=>result.method),['camera'])
 }
 const clean=path.resolve(root,'cli-batch-match')
 assert.equal(JSON.parse(run(batchArgs([archive],clean,...selection),0)).exitCode,0)
 console.log('Packaged batch CLI wrote a report for each project, preserved duplicate filenames, and continued after archive corruption.')
}

function folderArgs(input,output){
 return ['--batch-dir',input,'--output-dir',output]
}

async function checkFolderBatch(run,root,archive,mixed,raw,mixedRaw){
 const input=path.resolve(root,'folder-input'),output=path.resolve(root,'cli-folder')
 const clean='01 образец.asproj'
 const invalid='01 образец.json/глубже/повреждён.ASPROJ'
 const changed='02 серия/01 образец.asproj'
 for(const [original,relative] of [[archive,clean],[path.resolve(root,'invalid.asproj'),invalid],[mixed,changed]]){
  const destination=path.join(input,relative)
  await fs.mkdir(path.dirname(destination),{recursive:true})
  await fs.copyFile(original,destination)
 }
 await fs.writeFile(path.join(input,'не архив.txt'),'ignored')
 await fs.mkdir(path.join(input,'пустая папка'))

 const args=folderArgs(input,output)
 const rawSummary=run(args,2)
 const summary=JSON.parse(rawSummary)
 const read=relative=>fs.readFile(path.join(output,relative),'utf8')
 assert.equal(summary.exitCode,2)
 assert.deepEqual(summary.totals,{total:3,match:1,needs_review:1,error:1})
 assert.deepEqual(summary.projects.map(({source,report,status})=>[source,report,status]),[
  [clean,'reports/project-1.json','match'],
  [invalid,'reports/01 образец.json/глубже/повреждён.json','error'],
  [changed,'reports/02 серия/01 образец.json','needs_review']
 ])
 const [first,broken,last]=summary.projects
 assert.equal(await read(first.report),raw)
 assert.equal(await read(last.report),mixedRaw)
 const failure=JSON.parse(await read(broken.report))
 assert.equal(failure.source,invalid)
 assert.equal(failure.error.code,'invalid_original_digest')
 assert.deepEqual(failure.error,broken.error)
 assert.equal(await read('summary.json'),rawSummary)
 assert.equal(run(args,2),'')
 assert.equal(await read('summary.json'),rawSummary)
 assert.deepEqual((await fs.readdir(output)).sort(),['reports','summary.json'])
 assert.equal(run(folderArgs(path.join(input,'пустая папка'),path.join(root,'no-reports')),2),'')
 await assert.rejects(fs.stat(path.join(root,'no-reports')),error=>error.code==='ENOENT')
 console.log('Folder batch preserved relative paths, duplicate names, and a conflicting folder name. The damaged archive got a diagnostic report.')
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
 await checkBatch(run,root,archive,mixed,raw,mixedRaw)
 await checkFolderBatch(run,root,archive,mixed,raw,mixedRaw)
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
 const directory=path.resolve(destination,'cli-batch')
 const projects=[archive,path.join(sourceDir,'invalid.asproj'),mixedArchive]
 const args=batchArgs(projects.map(source=>path.resolve(source)),directory)
 const summary=JSON.parse(run(args,2))
 for(const name of ['summary.json',...summary.projects.map(project=>project.report)]){
  assert.deepEqual(await fs.readFile(path.join(directory,name)),await fs.readFile(path.join(sourceDir,'cli-batch',name)),name)
 }
 console.log('Batch transfer reproduced the Windows x64 summary and three reports byte for byte on Linux ARM64.')
 const folderOutput=path.resolve(destination,'cli-folder')
 const tree=path.resolve(sourceDir,'folder-input')
 const windowsReports=path.resolve(sourceDir,'cli-folder')
 const folderSummary=run(folderArgs(tree,folderOutput),2)
 assert.equal(folderSummary,await fs.readFile(path.join(windowsReports,'summary.json'),'utf8'))
 for(const name of ['summary.json',...JSON.parse(folderSummary).projects.map(project=>project.report)]){
  assert.deepEqual(await fs.readFile(path.join(folderOutput,name)),await fs.readFile(path.join(windowsReports,name)),name)
 }
 console.log('Folder transfer reproduced the Windows x64 directory layout, summary, and nested reports byte for byte on Linux ARM64.')
}

module.exports={checkPackagedReplay,checkTransferredReplay}
