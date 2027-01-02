const path=require('node:path')
const {createHash,randomUUID}=require('node:crypto')
const {createReadStream}=require('node:fs')
const {lstat,mkdir,mkdtemp,open,realpath,rename,rm}=require('node:fs/promises')
const {withFolderLock}=require('./lab/project-folder-state.cjs')
const {inspectArchiveFolder,verifyArchiveBinding}=require('./lab/project-cli.cjs')
const {limit}=require('./lab/batch-summary')

const magic=Buffer.from('ASQUEUES\x01\n','ascii')
const format='analytics-studio-queue-archive'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const invalid=()=>Object.assign(Error('Invalid or damaged Analytics Studio queue archive.'),{code:'queue-archive'})

function validMember(name){
 if(typeof name!=='string')return false
 const parts=name.split('/')
 if(parts.some(part=>!part||part==='.'||part==='..'||/[\x00-\x1f<>:"|?*\\]|[. ]$/.test(part)||
  /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part)))return false
 return name==='summary.json'||/^batch-state\/(?:plan|desktop-retry)\.json$/.test(name)||
  /^batch-state\/job-[1-9]\d*(?:\.retry-[1-9]\d*)?\/(?:receipt|report)\.json$/.test(name)||
  (parts[0]==='reports'&&parts.length>1&&name.endsWith('.json'))
}

async function writeAll(file,bytes){
 let index=0
 while(index<bytes.length){
  const {bytesWritten}=await file.write(bytes,index,bytes.length-index)
  if(!bytesWritten)throw Error('Could not write the queue archive.')
  index+=bytesWritten
 }
}
async function readAll(file,length,position){
 const buffer=Buffer.alloc(length)
 let index=0
 while(index<length){
  const {bytesRead}=await file.read(buffer,index,length-index,position+index)
  if(!bytesRead)throw invalid()
  index+=bytesRead
 }
 return buffer
}
async function copyChunks(stream,file){
 const sha=createHash('sha256')
 let size=0
 for await(const chunk of stream){
  size+=chunk.length
  sha.update(chunk)
  await writeAll(file,chunk)
 }
 return {size,sha256:sha.digest('hex')}
}

async function copyMember(input,entry,destination){
 const sha=createHash('sha256')
 const buffer=Buffer.allocUnsafe(Math.min(256*1024,entry.size))
 let size=0
 while(size<entry.size){
  const {bytesRead}=await input.read(buffer,0,Math.min(buffer.length,entry.size-size),entry.offset+size)
  if(!bytesRead)throw invalid()
  const bytes=buffer.subarray(0,bytesRead)
  sha.update(bytes)
  await writeAll(destination,bytes)
  size+=bytesRead
 }
 if(sha.digest('hex')!==entry.sha256)throw invalid()
}

async function exportQueues(filename,outputs){
 const temporary=filename+'.'+randomUUID()+'.tmp'
 try{
  const file=await open(temporary,'wx')
  try{
   await writeAll(file,magic)
   const queues=[]
   for(const output of outputs)await withFolderLock(output,{timeout:0},async root=>{
    const verified=await inspectArchiveFolder(root)
    const {summary,continuation}=verified
    const queue={name:path.basename(root)||'Reports',methods:summary.methods,projects:summary.projects.length,
     progress:continuation?{completed:continuation.completed,total:continuation.total}:null,files:[]}
    const names=new Set()
    for(const member of verified.files){
     const key=member.normalize('NFC').toLowerCase()
     if(!validMember(member)||names.has(key))throw Error('Report path is not portable: '+member)
     names.add(key)
     const source=path.join(root,member)
     if(!(await lstat(source)).isFile())throw Error('Not a regular report file: '+member)
     queue.files.push({path:member,...await copyChunks(createReadStream(source),file)})
    }
    queues.push(queue)
   })
   const manifest=Buffer.from(JSON.stringify({format,version:1,queues}))
   if(manifest.length>limit)throw Error('The queue list exceeds the archive manifest limit.')
   const footer=Buffer.alloc(4)
   footer.writeUInt32LE(manifest.length)
   await writeAll(file,manifest)
   await writeAll(file,footer)
  }finally{await file.close()}
  await rename(temporary,filename)
 }finally{await rm(temporary,{force:true})}
 return {exported:outputs.length}
}

async function manifestOf(file){
 const stat=await file.stat()
 if(!stat.isFile()||!Number.isSafeInteger(stat.size)||stat.size<=magic.length+4)throw invalid()
 if(!(await readAll(file,magic.length,0)).equals(magic))throw invalid()
 const length=(await readAll(file,4,stat.size-4)).readUInt32LE()
 const end=stat.size-4-length
 if(!length||length>limit||end<magic.length)throw invalid()
 const bytes=await readAll(file,length,end)
 let manifest
 try{manifest=JSON.parse(bytes.toString('utf8'))}catch{throw invalid()}
 if(manifest?.format!==format||manifest.version!==1||!Array.isArray(manifest.queues)||!manifest.queues.length)throw invalid()
 let offset=magic.length
 for(const queue of manifest.queues){
  if(typeof queue?.name!=='string'||!queue.name||queue.name.length>1024||
     !Array.isArray(queue.methods)||!queue.methods.length||queue.methods.some(method=>typeof method!=='string'||!method)||
     new Set(queue.methods).size!==queue.methods.length||
     !Number.isSafeInteger(queue.projects)||queue.projects<1||!Array.isArray(queue.files))throw invalid()
  if(queue.progress!==null&&(!Number.isSafeInteger(queue.progress?.total)||queue.progress.total<1||
     !Number.isSafeInteger(queue.progress.completed)||queue.progress.completed<0||
     queue.progress.completed>queue.progress.total||queue.progress.total>queue.projects))throw invalid()
  const names=new Set()
  for(const entry of queue.files){
   if(!validMember(entry?.path)||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>end-offset||
      typeof entry.sha256!=='string'||!/^[a-f0-9]{64}$/.test(entry.sha256))throw invalid()
   const key=entry.path.normalize('NFC').toLowerCase()
   if(names.has(key))throw invalid()
   names.add(key)
   entry.offset=offset
   offset+=entry.size
  }
  if(!names.has('summary.json')||!names.has('batch-state/plan.json'))throw invalid()
  for(const name of names){
   const parts=name.split('/')
   while(parts.length>1){
    parts.pop()
    if(names.has(parts.join('/')))throw invalid()
   }
  }
 }
 if(offset!==end)throw invalid()
 return {fingerprint:digest(bytes),queues:manifest.queues}
}

async function previewArchive(filename){
 const file=await open(filename,'r')
 try{
  const {fingerprint,queues}=await manifestOf(file)
  return {fingerprint,queues:queues.map(({name,methods,projects,progress})=>({name,methods,projects,progress}))}
 }finally{await file.close()}
}

async function importQueues(filename,fingerprint,bindings){
 const file=await open(filename,'r')
 const importing=[]
 let success=false
 try{
  const manifest=await manifestOf(file)
  if(manifest.fingerprint!==fingerprint||bindings.length!==manifest.queues.length)throw invalid()
  for(const [index,queue] of manifest.queues.entries()){
   const input=await realpath(bindings[index].input),parent=await realpath(bindings[index].parent)
   if(!(await lstat(input)).isDirectory()||!(await lstat(parent)).isDirectory())
    throw Error('Choose an archive folder and a destination directory.')
   const stage=await mkdtemp(path.join(parent,'queue-'+(index+1)+'-'))
   const item={stage,parent,input,output:stage,label:queue.name}
   importing.push(item)
   for(const member of queue.files){
    const target=path.join(stage,member.path)
    await mkdir(path.dirname(target),{recursive:true})
    const dest=await open(target,'wx')
    try{
     await copyMember(file,member,dest)
    }finally{await dest.close()}
   }
   const verified=await inspectArchiveFolder(stage)
   const members=new Set(queue.files.map(entry=>entry.path))
   if(verified.files.length!==members.size||verified.files.some(name=>!members.has(name)))throw invalid()
   const {summary,continuation}=verified
   if(summary.projects.length!==queue.projects||JSON.stringify(summary.methods)!==JSON.stringify(queue.methods))throw invalid()
   try{await verifyArchiveBinding(input,stage,summary)}
   catch(error){throw Object.assign(Error(error.message),{code:'queue-input'})}
   item.summary=summary
   item.continuation=continuation
  }
  success=true
  return importing.map(({input,output,label,summary,continuation})=>({input,output,label,summary,continuation}))
 }finally{
  await file.close()
  if(!success)for(const item of importing){
   const target=path.resolve(item.stage)
   if(path.dirname(target)!==item.parent)throw Error('Import staging directory changed.')
   await rm(target,{recursive:true,force:true})
  }
 }
}

module.exports={exportQueues,previewArchive,importQueues}
