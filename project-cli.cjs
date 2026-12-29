const {existsSync,openAsBlob}=require('node:fs')
const path=require('node:path')
const {writeFile}=require('node:fs/promises')
const {parseArgs}=require('node:util')
const SampleProject=require('./project')
const ProjectReplay=require('./project-replay')

const manifest=path.join(__dirname,'desktop','package.json')
const appVersion=require(existsSync(manifest)?manifest:'../package.json').version
const methods=['camera','xrd','rbs']
const usage=`Usage: analytics-replay <project.asproj> [--method camera|xrd|rbs] [--output report.json]
Recalculate saved XRD–TEM calibration, TiOx XRD, and two-layer RBS cards offline.
Repeat --method to select multiple methods. The default runs all supported cards.
JSON is printed to stdout unless --output creates a new file.
Exit codes: 0 matched, 1 differences or incomplete recalculation, 2 invalid input or output error.
`

async function main(){
 const {values,positionals}=parseArgs({allowPositionals:true,options:{
  help:{type:'boolean',short:'h'},method:{type:'string',multiple:true},output:{type:'string'}
 }})
 if(values.help){process.stdout.write(usage);return}
 if(positionals.length!==1)throw Error('Provide exactly one project archive. See --help.')
 const selected=values.method??methods
 if(selected.some(method=>!methods.includes(method)))throw Error('Supported methods: '+methods.join(', '))
 if(values.output==='')throw Error('Provide a report path after --output.')
 const {project,files}=await SampleProject.unpack(await openAsBlob(positionals[0]))
 const entries=project.results.filter(entry=>selected.includes(entry.method))
 if(!entries.length)throw Error('The archive has no saved results for the selected methods.')
 const byHash=new Map(files.map(({meta,blob})=>[meta.hash,blob]))
 const results=[]
 for(const entry of entries){
  let computed
  const result=await ProjectReplay.check(entry,hash=>byHash.get(hash),(_,output)=>{computed=output})
  results.push({...ProjectReplay.entryResult(entry,result),files:entry.files,recipe:entry.recipe,computed})
 }
 const report={format:'analytics-studio-cli-recalculation',version:1,appVersion,
  project:{id:project.id,name:project.name},methods:selected,results}
 const json=JSON.stringify(report)+'\n'
 if(values.output!==undefined)await writeFile(values.output,json,{flag:'wx'})
 else process.stdout.write(json)
 if(results.some(result=>result.state!=='match'))process.exitCode=1
}

main().catch(error=>{
 const file=error.file
 process.stderr.write((file?error.message+' · '+file.name+' · '+file.source+' · '+file.size+' B':error.message)+'\n')
 process.exitCode=2
})
