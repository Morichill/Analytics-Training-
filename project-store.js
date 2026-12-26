const ProjectStore=(()=>{
 let pending
 function open(){
  if(!pending)pending=new Promise((resolve,reject)=>{
   const request=indexedDB.open('analytics-studio-samples',1)
   request.onupgradeneeded=()=>{
    request.result.createObjectStore('state')
    request.result.createObjectStore('files')
   }
   request.onsuccess=()=>{
    const db=request.result
    db.onversionchange=()=>{db.close();pending=null}
    resolve(db)
   }
   request.onerror=()=>{pending=null;reject(request.error)}
  })
  return pending
 }
 async function read(){
  const db=await open()
  return new Promise((resolve,reject)=>{
   const request=db.transaction('state').objectStore('state').get('collection')
   request.onsuccess=()=>{
    try{resolve(request.result?SampleProject.validateState(request.result):SampleProject.legacy(localStorage))}
    catch(error){reject(error)}
   }
   request.onerror=()=>reject(request.error)
  })
 }
 async function change(operation,files=[]){
  const db=await open()
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['state','files'],'readwrite')
   const state=tx.objectStore('state'),storage=tx.objectStore('files')
   let failure
   tx.oncomplete=()=>resolve()
   tx.onabort=()=>reject(failure||tx.error||Error('transaction aborted'))
   const request=state.get('collection')
   request.onsuccess=()=>{
    try{
     const current=request.result||SampleProject.legacy(localStorage)
     const updated=SampleProject.validateState(operation(current))
     let total=0
     for(const project of updated.projects){
      const size=JSON.stringify(project).length
      if(size>SampleProject.manifestLimit)throw Error('size')
      total+=size
     }
     if(total>SampleProject.maxCollection)throw Error('size')
     for(const {meta,blob} of files)storage.put(blob,meta.hash)
     state.put(updated,'collection')
    }catch(error){failure=error;tx.abort()}
   }
  })
 }
 async function file(hash){
  const db=await open()
  return new Promise((resolve,reject)=>{
   const request=db.transaction('files').objectStore('files').get(hash)
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
  })
 }
 async function updateProject(projectId,update,files=[]){
  let updated
  await change(state=>{
   const project=state.projects.find(item=>item.id===projectId)
   if(!project)throw Error('missing project')
   updated=update(project)
   return {...state,projects:state.projects.map(item=>item.id===projectId?updated:item)}
  },files)
  return updated
 }
 function setReference(projectId,runId){
  return updateProject(projectId,project=>{
   if(runId&&!SampleProject.runs(project).some(item=>item.id===runId))throw Error('invalid reference run')
   return {...project,referenceRunId:runId||undefined}
  })
 }
 function setReferenceTolerance(projectId,method,column,value){
  return updateProject(projectId,project=>{
   const profile={...project.referenceTolerances}
   const previous=ProjectReference.tolerance(profile,method)
   const columns={...previous.columns}
   if(column){
    if(value)columns[column]=value
    else delete columns[column]
   }
   const base=column?previous:value??ProjectReference.tolerance(undefined,method)
   profile[method]={absolute:base.absolute,relativePercent:base.relativePercent,
    ...(Object.keys(columns).length?{columns}:{})}
   const defaults=ProjectReference.tolerance(undefined,method)
   if(!profile[method].columns&&base.absolute===defaults.absolute&&base.relativePercent===defaults.relativePercent)delete profile[method]
   return {...project,version:SampleProject.currentVersion,referenceTolerances:Object.keys(profile).length?profile:undefined}
  })
 }
 async function appendRun(projectId,report,runId,outputFile){
  const input=new File([JSON.stringify(report)],'recalculation-report.json',{type:'application/json'})
  const saved=await SampleProject.prepare(input)
  const outputs=outputFile?await SampleProject.prepare(outputFile):null
  const run={...saved.meta,id:runId,completedAt:report.completedAt,appVersion:report.appVersion,outputs:outputs?.meta}
  await SampleProject.readReport(run,saved.blob)
  return updateProject(projectId,project=>{
   const runs=SampleProject.runs(project)
   if(report.referenceRunId!==undefined&&!runs.some(item=>item.id===report.referenceRunId))throw Error('invalid historical reference')
   return {...project,version:SampleProject.currentVersion,runs:[...runs,run]}
  },outputs?[saved,outputs]:[saved])
 }
 return {read,change,file,appendRun,setReference,setReferenceTolerance}
})()
