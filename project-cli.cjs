const {constants,createReadStream,existsSync,openAsBlob}=require('node:fs')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const os=require('node:os')
const path=require('node:path')
const {copyFile,mkdtemp,rm,writeFile}=require('node:fs/promises')
const {pipeline}=require('node:stream/promises')
const {parseArgs}=require('node:util')
const SampleProject=require('./project')
const ProjectReplay=require('./project-replay')

const manifest=path.join(__dirname,'desktop','package.json')
const appVersion=require(existsSync(manifest)?manifest:'../package.json').version
const {methods}=SampleProject
const nodeMethods=new Set(['camera','xrd','rbs'])
const usage=`Usage: analytics-replay <project.asproj> [--method METHOD] [--output report.json]
Recalculate saved analysis cards offline.
Methods: ${methods.join(', ')}
Repeat --method to select multiple methods. The default runs all supported cards.
JSON is printed to stdout unless --output creates a new file.
Exit codes: 0 matched, 1 differences or incomplete recalculation, 2 invalid input or output error.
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

async function main(args,replay){
 const {values,positionals}=parseArgs({args,allowPositionals:true,options:{
  help:{type:'boolean',short:'h'},method:{type:'string',multiple:true},output:{type:'string'}
 }})
 if(values.help){await print(usage);return 0}
 if(positionals.length!==1)throw Error('Provide exactly one project archive. See --help.')
 const selected=values.method?[...new Set(values.method)]:methods
 if(selected.some(method=>!methods.includes(method)))throw Error('Supported methods: '+methods.join(', '))
 if(values.output==='')throw Error('Provide a report path after --output.')
 const {project,files}=await SampleProject.unpack(await openAsBlob(positionals[0]))
 const entries=project.results.filter(entry=>selected.includes(entry.method))
 if(!entries.length)throw Error('The archive has no saved results for the selected methods.')
 if(!replay&&entries.some(entry=>entry.recipe&&!nodeMethods.has(entry.method)))return desktopReplay(positionals[0],selected,values.output)
 const byHash=new Map(files.map(({meta,blob})=>[meta.hash,blob]))
 const results=[]
 for(const entry of entries){
  const {result,computed}=await (replay??nodeReplay)(entry,byHash)
  results.push({...ProjectReplay.entryResult(entry,result),files:entry.files,recipe:entry.recipe,computed})
 }
 const report={format:'analytics-studio-cli-recalculation',version:1,appVersion,
  project:{id:project.id,name:project.name},methods:selected,results}
 const json=JSON.stringify(report)+'\n'
 if(values.output!==undefined)await writeFile(values.output,json,{flag:'wx'})
 else await print(json)
 return results.some(result=>result.state!=='match')?1:0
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
