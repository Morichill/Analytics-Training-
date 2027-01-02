const {constants,createReadStream,existsSync,openAsBlob}=require('node:fs')
const {spawn}=require('node:child_process')
const {createHash,randomUUID}=require('node:crypto')
const {once}=require('node:events')
const os=require('node:os')
const path=require('node:path')
const {copyFile,mkdir,mkdtemp,readFile,readdir,realpath,rename,rm,stat,writeFile}=require('node:fs/promises')
const {pipeline}=require('node:stream/promises')
const {parseArgs}=require('node:util')
const SampleProject=require('./project')
const ProjectReplay=require('./project-replay')
const {folderRun,withFolderLock,inspectContinuation,inspectFolderReports}=require('./project-folder-state.cjs')
const {summary:batchSummary,parse:parseSummary,selection:validateSelection,parseSelection,limit}=require('./batch-summary')

const manifest=path.join(__dirname,'desktop','package.json')
const appVersion=require(existsSync(manifest)?manifest:'../package.json').version
const {methods}=SampleProject
const nodeMethods=new Set(['camera','xrd','rbs'])
const usage=`Usage: analytics-replay <project.asproj> [--method METHOD] [--output report.json]
       analytics-replay --batch <project.asproj>... --output-dir DIRECTORY [--method METHOD]
       analytics-replay --batch-dir INPUT_DIRECTORY --output-dir DIRECTORY [--method METHOD] [--lock-timeout SECONDS]
                        [--resume | --retry-errors [--only SOURCE | --selection FILE] [--dry-run]]
Recalculate saved analysis cards offline.
Methods: ${methods.join(', ')}
Repeat --method to select multiple methods. The default runs all supported cards.
Single project: JSON is printed to stdout unless --output creates a new file.
Batch: each report and summary.json are written to a new directory. The summary is also printed to stdout.
Folder batch: archives in subdirectories are included. Their relative paths are mirrored under reports/.
Use --resume to finish an interrupted folder batch or --retry-errors to recalculate its failed archives.
Repeat --only with exact relative source paths from summary.json to select failures.
Alternatively, use --selection FILE with a JSON list exported by the Batch reports view.
Concurrent operations on one folder wait up to 600 seconds. Use --lock-timeout 0 to fail immediately.
Use --retry-errors --dry-run to preview retry/keep decisions as JSON without writing files (exit 0).
Exit codes: 0 all matched, 1 differences or incomplete recalculation, 2 invalid input or output error.
`

async function desktopReplay(source,selected,output){
 const executable=process.versions.electron?process.execPath:process.env.STUDIO_ELECTRON
 if(!executable)throw Error('Use the packaged analytics-replay launcher or set STUDIO_ELECTRON to a built Analytics Studio executable.')
 const profile=await mkdtemp(path.join(os.tmpdir(),'analytics-replay-'))
 try{
  const report=path.join(profile,'report.json')
  const args=['--output',report,...selected.flatMap(method=>['--method',method]),'--',path.resolve(source)]
  const env={...process.env}
  delete env.ELECTRON_RUN_AS_NODE
  const switches=process.platform==='linux'?['--ozone-platform=headless','--disable-gpu']:[]
  const child=spawn(executable,[...switches,'--user-data-dir='+profile,'--studio-project-replay','--',...args],
   {env,stdio:['ignore','ignore','pipe'],windowsHide:true})
  let diagnosis=''
  child.stderr.setEncoding('utf8').on('data',chunk=>{diagnosis=(diagnosis+chunk).slice(-4096)})
  const [code]=await once(child,'close')
  if((code!==0&&code!==1)||!existsSync(report))throw Error(diagnosis.trim()||'The offline analysis process did not produce a report.')
  if(output===undefined)await pipeline(createReadStream(report),process.stdout,{end:false})
  else await copyFile(report,output,constants.COPYFILE_EXCL)
  return code
 }finally{await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{})}
}

async function nodeReplay(entry,files){
 let computed
 const result=await ProjectReplay.check(entry,hash=>files.get(hash),(_,output)=>{computed=output})
 return {result,computed}
}

async function recalculate(source,selected,output,replay){
 const {project,files}=await SampleProject.unpack(await openAsBlob(source))
 const entries=project.results.filter(entry=>selected.includes(entry.method))
 if(!entries.length)throw Error('The archive has no saved results for the selected methods.')
 const identity={id:project.id,name:project.name}
 if(!replay&&entries.some(entry=>entry.recipe&&!nodeMethods.has(entry.method))){
  return {project:identity,exitCode:await desktopReplay(source,selected,output)}
 }
 const byHash=new Map(files.map(({meta,blob})=>[meta.hash,blob]))
 const results=[]
 for(const entry of entries){
  const {result,computed}=await (replay??nodeReplay)(entry,byHash)
  results.push({...ProjectReplay.entryResult(entry,result),files:entry.files,recipe:entry.recipe,computed})
 }
 const report={format:'analytics-studio-cli-recalculation',version:1,appVersion,
  project:identity,methods:selected,results}
 const json=jsonLine(report)
 if(output!==undefined)await writeFile(output,json,{flag:'wx'})
 else await print(json)
 return {project:identity,exitCode:results.some(result=>result.state!=='match')?1:0}
}

const jsonLine=value=>JSON.stringify(value)+'\n'
const batchStates=['match','needs_review','error']

function archiveJobs(archives){
 const width=Math.max(3,String(archives.length).length)
 return archives.map((input,index)=>({
  input,source:path.basename(input),report:'project-'+String(index+1).padStart(width,'0')+'.json'
 }))
}

async function folderJobs(root,output){
 const jobs=[],directories=new Map()
 async function visit(relative){
  const entries=await readdir(path.join(root,relative),{withFileTypes:true})
  entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
  const names=new Set()
  let found=false
  for(const entry of entries){
   const source=relative+entry.name,input=path.join(root,source)
   if(entry.isDirectory()&&path.relative(output,input)!==''){
    if(await visit(source+'/')){
     names.add(entry.name.toLowerCase())
     found=true
    }
   }else if(entry.isFile()&&entry.name.toLowerCase().endsWith('.asproj')){
    jobs.push({input,source,relative,name:entry.name})
    found=true
   }
  }
  if(found)directories.set(relative,{names,fallback:1})
  return found
 }
 await visit('')
 return jobs.map(({input,source,relative,name})=>{
  const directory=directories.get(relative)
  let reportName=name.slice(0,-'.asproj'.length)+'.json'
  while(directory.names.has(reportName.toLowerCase())){
   reportName='project-'+directory.fallback+'.json'
   directory.fallback++
  }
  directory.names.add(reportName.toLowerCase())
  return {input,source,report:'reports/'+relative+reportName}
 })
}

async function processJob({input,source,report},selected,output,replay){
 let project,exitCode,error
 try{
  ({project,exitCode}=await recalculate(input,selected,output,replay))
 }catch(failure){
  exitCode=2
  error={message:failure.message,code:failure.code,file:failure.file}
  const failureReport={format:'analytics-studio-cli-project-failure',version:1,appVersion,source,error}
  await writeFile(output,jsonLine(failureReport),{flag:'wx'})
 }
 return {source,report,status:batchStates[exitCode],exitCode,project,error}
}

async function batch(jobs,selected,directory,replay){
 await mkdir(directory)
 const projects=[]
 for(const job of jobs)projects.push(await processJob(job,selected,path.join(directory,job.report),replay))
 return finishBatch(projects,selected,directory)
}

async function saveBatch(projects,selected,directory,refresh=false){
 const summary=batchSummary(projects,selected,appVersion)
 const json=jsonLine(summary)
 const target=path.join(directory,'summary.json')
 const previous=await readFile(target,'utf8').catch(error=>{if(error.code!=='ENOENT')throw error})
 if(previous!==undefined&&previous!==json&&!refresh)throw Error('Existing batch summary differs from its checkpoints.')
 if(previous!==json){
  const pending=path.join(directory,'.summary-'+randomUUID()+'.tmp')
  try{
   await writeFile(pending,json,{flag:'wx'})
   await rename(pending,target)
  }finally{await rm(pending,{force:true})}
 }
 return summary
}

async function finishBatch(projects,selected,directory,refresh=false){
 const summary=await saveBatch(projects,selected,directory,refresh)
 await print(jsonLine(summary))
 return summary.exitCode
}

async function withFolder(inputDir,outputDir,lock,operation){
 const input=await realpath(inputDir)
 return withFolderLock(outputDir,lock,async directory=>{
  if(path.relative(input,directory)==='')throw Error('The output directory must be separate from the input directory.')
  const jobs=await folderJobs(input,directory)
  if(!jobs.length)throw Error('The input directory contains no .asproj archives.')
  return operation(directory,jobs)
 })
}

async function readFolderSummary(directory){
 const filename=path.join(directory,'summary.json')
 try{
  const info=await stat(filename)
  if(!info.isFile()||info.size>limit)throw Error('Invalid summary')
  return parseSummary(await readFile(filename,'utf8'))
 }catch{
  throw Object.assign(Error('Choose the output folder containing the open summary.json.'),{code:'summary-mismatch'})
 }
}

async function restoreFolder({output,open}){
 return withFolderLock(output,{timeout:0},async directory=>{
  const summary=await readFolderSummary(directory)
  const continuation=await inspectContinuation(directory,summary,appVersion)
  return (open||continuation)?{summary,continuation}:null
 })
}

// Desktop uses identical checkpoints, calculations and atomic summary writes.
async function retrySelection({input,output,request,summaryHash,token,resume},onProgress,shouldStop){
 const selected=resume?undefined:validateSelection(request.methods,request.sources)
 return withFolder(input,output,{
  timeout:600,onWait:()=>onProgress({phase:'waiting'}),shouldStop:token?shouldStop:undefined
 },async(directory,jobs)=>{
  const summary=await readFolderSummary(directory)
  const normalized=batchSummary(summary.projects,summary.methods,summary.appVersion)
  const actualHash=createHash('sha256').update(JSON.stringify(normalized)).digest('hex')
  if(!summary.folder||actualHash!==summaryHash)
   throw Object.assign(Error('The report folder differs from the open summary.'),{code:'summary-mismatch'})
  const result=await folderRun(directory,jobs,{
   appVersion,selected:selected?.methods??summary.methods,methods,resume:false,retryErrors:true,
   only:selected?.sources,dryRun:!token,explicitMethods:true,approval:{token,resume},onProgress,shouldStop
  },processJob)
  if(!token)return {preview:result.preview,token:result.token}
  onProgress({phase:'saving'})
  const updated=await saveBatch(result.projects,result.selected,directory,result.refreshSummary)
 if(!result.paused)await rm(result.continuationFile,{force:true})
 return {summary:updated,paused:result.paused,completed:result.completed,total:result.total}
 })
}

async function runFolder(values,selected,replay){
 const {resume,selection}=values
 const retryErrors=values['retry-errors'],dryRun=values['dry-run']
 const timeout=values['lock-timeout']??'600'
 if(!/^\d+$/.test(timeout)||!Number.isSafeInteger(Number(timeout)*1000))
  throw Error('--lock-timeout must be a non-negative whole number of seconds.')
 const onWait=()=>print('Waiting for another folder batch to finish.\n',process.stderr)
 return withFolder(values['batch-dir'],values['output-dir'],{timeout:Number(timeout),onWait},async(directory,jobs)=>{
  let only=values.only
  if(selection!==undefined){
   const file=await stat(selection)
   if(!file.isFile()||file.size>limit)throw Error('Expected a retry selection file up to 32 MiB.')
   const request=parseSelection(await readFile(selection,'utf8'))
   if(values.method&&JSON.stringify(selected)!==JSON.stringify(request.methods))
    throw Error('Method flags differ from the retry selection.')
   selected=request.methods
   only=request.sources
  }
  const options={appVersion,selected,methods,resume,retryErrors,only,dryRun,
   explicitMethods:values.method!==undefined||selection!==undefined}
  const result=await folderRun(directory,jobs,options,
   (job,chosen,output)=>processJob(job,chosen,output,replay))
  if(dryRun){
   await print(jsonLine(result.preview))
   return 0
  }
  if(resume)await print('Reused '+result.reused+' verified project report(s).\n',process.stderr)
  if(retryErrors)await print('Retried '+result.retried+' failed project(s).\n',process.stderr)
  return finishBatch(result.projects,result.selected,directory,result.refreshSummary)
 })
}

async function main(args,replay){
 const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
  help:{type:'boolean',short:'h'},method:{type:'string',multiple:true},output:{type:'string'},
  batch:{type:'boolean'},'batch-dir':{type:'string'},'output-dir':{type:'string'},resume:{type:'boolean'},'retry-errors':{type:'boolean'},
  only:{type:'string',multiple:true},selection:{type:'string'},'dry-run':{type:'boolean'},
  'lock-timeout':{type:'string'}
 }})
 if(values.help){await print(usage);return 0}
 const selected=values.method?[...new Set(values.method)]:methods
 if(selected.some(method=>!methods.includes(method)))throw Error('Supported methods: '+methods.join(', '))
 const retryErrors=values['retry-errors']
 const dryRun=values['dry-run']
 if((values.only||values.selection!==undefined||dryRun)&&!retryErrors)
  throw Error('--only, --selection and --dry-run require --retry-errors.')
 if(values.selection!==undefined&&values.only)throw Error('Use either --only or --selection.')
 if(values['lock-timeout']!==undefined&&values['batch-dir']===undefined)
  throw Error('--lock-timeout requires --batch-dir.')
 if(values.resume&&retryErrors)throw Error('Use either --resume or --retry-errors.')
 if(values['batch-dir']!==undefined){
  if(!values['batch-dir']||!values['output-dir']||values.batch||positionals.length||values.output!==undefined)
   throw Error('Provide --batch-dir and --output-dir for folder batch mode. See --help.')
  return runFolder(values,selected,replay)
 }
 if(values.resume||retryErrors)throw Error('--resume and --retry-errors are only available with --batch-dir.')
 if(values.batch){
  if(!positionals.length||!values['output-dir']||values.output!==undefined)
   throw Error('Provide at least one project archive and --output-dir for batch mode. See --help.')
  return batch(archiveJobs(positionals),selected,values['output-dir'],replay)
 }
 if(positionals.length!==1||values['output-dir']!==undefined)
  throw Error('Provide exactly one project archive or use --batch. See --help.')
 if(values.output==='')throw Error('Provide a report path after --output.')
 const {exitCode}=await recalculate(positionals[0],selected,values.output,replay)
 return exitCode
}

function print(text,stream=process.stdout){
 return new Promise((resolve,reject)=>stream.write(text,error=>error?reject(error):resolve()))
}
async function run(args,replay){
 try{return await main(args,replay)}
 catch(error){
  const file=error.file
  await print((file?error.message+' · '+file.name+' · '+file.source+' · '+file.size+' B':error.message)+'\n',process.stderr)
  return 2
 }
}
if(require.main===module)run(process.argv.slice(2)).then(code=>{process.exitCode=code})
module.exports=run
module.exports.retrySelection=retrySelection
module.exports.restoreFolder=restoreFolder
module.exports.inspectArchiveFolder=async directory=>{
 const summary=await readFolderSummary(directory)
 return {summary,...await inspectFolderReports(directory,summary,appVersion)}
}
module.exports.verifyArchiveBinding=async(input,output,summary)=>{
 const directory=await realpath(input)
 const jobs=await folderJobs(directory,output)
 await folderRun(output,jobs,{
  appVersion,selected:summary.methods,methods,retryErrors:true,dryRun:true,explicitMethods:true
 },()=>{throw Error('Queue inspection must be read-only.')})
}
