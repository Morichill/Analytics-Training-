const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const SampleProject=require('../project')

const control=path.join(__dirname,'..','docs','acceptance','0.70.0','reference-project.asproj')
const timings={}
async function timed(label,operation){
 const start=performance.now()
 const result=await operation()
 timings[label]=Math.round(performance.now()-start)
 return result
}

async function check(scenario){
 assert(['small','large'].includes(scenario),'Usage: node tools/project-archive-capacity.cjs small|large')
 const baseline=await SampleProject.unpack(new Blob([await fs.readFile(control)]))
 if(scenario==='small'){
  const files=new Map(baseline.files.map(({meta,blob})=>[meta.hash,blob]))
  const archive=await timed('export',()=>SampleProject.pack(baseline.project,hash=>files.get(hash)))
  const restored=await timed('import',()=>SampleProject.unpack(archive))
  assert.deepEqual(restored.project.results,baseline.project.results)
  return {archiveBytes:archive.size,payloadBytes:restored.files.reduce((sum,file)=>sum+file.blob.size,0)}
 }

 const sourceFiles=[]
 for(let i=0;i<4;i++){
  const file=new File([Buffer.alloc(SampleProject.maxFile,i+1)],'control-'+(i+1)+'.bin')
  sourceFiles.push(await SampleProject.prepare(file))
 }
 const bytes=sourceFiles.reduce((sum,file)=>sum+file.meta.size,0)
 const original=baseline.project.results.find(entry=>entry.method==='camera')
 assert(original)
 const entry={...original,files:sourceFiles.map(file=>file.meta)}
 const project={...baseline.project,results:[entry]}
 const largeFiles=new Map(sourceFiles.map(({meta,blob})=>[meta.hash,blob]))
 const large=await timed('export',()=>SampleProject.pack(project,hash=>largeFiles.get(hash)))
 const restored=await timed('import',()=>SampleProject.unpack(large))
 assert.deepEqual(restored.project.results,[entry])
 assert.equal(restored.files.reduce((sum,file)=>sum+file.blob.size,0),bytes)
 assert.equal(restored.files.length,4)
 const [,,,{meta:last}]=sourceFiles
 await assert.rejects(SampleProject.unpack(large.slice(0,-1)),
  error=>error.code==='missing_original'&&error.file.name===last.name&&error.file.size===last.size)
 const extra=await SampleProject.prepare(new File(['x'],'one-byte-over-total-limit.bin'))
 const oversized={...project,results:[SampleProject.addFiles(entry,[extra.meta])]}
 await assert.rejects(SampleProject.pack(oversized,()=>assert.fail('read beyond archive limit')),/size/)
 const tooLarge=new File([sourceFiles[0].blob,'x'],'one-byte-over-file-limit.bin')
 await assert.rejects(SampleProject.prepare(tooLarge),/size/)
 return {payloadBytes:bytes,archiveBytes:large.size}
}

const scenario=process.argv[2]
check(scenario).then(sizes=>{
 console.log(JSON.stringify({scenario,os:os.version(),arch:process.arch,node:process.version,
  timeMs:timings,...sizes,maxRssMiB:Math.round(process.resourceUsage().maxRSS/1024)},null,2))
}).catch(error=>{console.error(error);process.exitCode=1})
