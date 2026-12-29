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
 function requireNewCsvPreset(items,name){
  if(items.some(preset=>preset.name===name))throw Error('duplicate CSV preset')
  if(items.length>=SampleProject.csvPresetLimit)throw Error('CSV preset limit')
 }
 function setReferenceCsvSettings(projectId,settings,name='',create=false){
  return updateProject(projectId,project=>{
   if(!name)return {...project,version:SampleProject.currentVersion,referenceCsvSettings:settings}
   const previous=project.referenceCsvPresets?.items??[]
   if(create)requireNewCsvPreset(previous,name)
   else if(!previous.some(preset=>preset.name===name))throw Error('missing CSV preset')
   const saved={name,settings}
   const items=create?[...previous,saved]:previous.map(preset=>preset.name===name?saved:preset)
   return {...project,version:SampleProject.currentVersion,referenceCsvPresets:{active:name,items}}
  })
 }
 function manageReferenceCsvPreset(projectId,action,name,newName){
  return updateProject(projectId,project=>{
   const {items,active}=project.referenceCsvPresets??{items:[],active:''}
   const source=items.find(preset=>preset.name===name)
   if(!source)throw Error('missing CSV preset')
   const update=(items,active)=>({...project,referenceCsvPresets:{active,items}})
   if(action==='delete')return update(items.filter(preset=>preset!==source),active===name?'':active)
   const target={name:newName,settings:source.settings}
   if(action==='duplicate'){
    requireNewCsvPreset(items,newName)
    return update([...items,target],newName)
   }
   if(action!=='rename')throw Error('invalid CSV preset action')
   if(items.some(preset=>preset!==source&&preset.name===newName))throw Error('duplicate CSV preset')
   return update(items.map(preset=>preset===source?target:preset),active===name?newName:active)
  })
 }
 function importReferenceCsvPresets(projectId,imported){
  return updateProject(projectId,project=>{
   const {items,active}=project.referenceCsvPresets??{items:[],active:''}
   const names=new Map(items.map(preset=>[preset.name,preset.settings]))
   const incomingNames=new Set(imported.map(preset=>preset.name))
   // Match the source name first, then reuse a matching imported copy on subsequent imports.
   for(const {name,settings} of imported){
    let target=name,index=2
    while((target!==name&&incomingNames.has(target))||
     (names.has(target)&&!Object.keys(settings).every(key=>names.get(target)[key]===settings[key]))){
     const suffix=' ('+index+')'
     index++
     target=name.slice(0,80-suffix.length).trimEnd()+suffix
    }
    if(!names.has(target)&&names.size>=SampleProject.csvPresetLimit)throw Error('CSV preset limit')
    names.set(target,names.get(target)??settings)
   }
   return {...project,version:SampleProject.currentVersion,
    referenceCsvPresets:{active,items:Array.from(names,([name,settings])=>({name,settings}))}}
  })
 }
 function selectReferenceCsvPreset(projectId,name){
  return updateProject(projectId,project=>{
   const items=project.referenceCsvPresets?.items??[]
   if(name&&!items.some(preset=>preset.name===name))throw Error('missing CSV preset')
   return {...project,version:SampleProject.currentVersion,referenceCsvPresets:{active:name,items}}
  })
 }
 function setReference(projectId,runId){
  return updateProject(projectId,project=>{
   if(runId&&!SampleProject.runs(project).some(item=>item.id===runId))throw Error('invalid reference run')
   return {...project,referenceRunId:runId||undefined}
  })
 }
 function updateTolerance(projectId,method,update){
  return updateProject(projectId,project=>{
   const profile={...project.referenceTolerances}
   const defaults=ProjectReference.tolerance(undefined,method)
   const {absolute,relativePercent,columns,ranges}=update(ProjectReference.tolerance(profile,method),defaults)
   const rule={absolute,relativePercent}
   if(columns&&Object.keys(columns).length)rule.columns=columns
   if(ranges&&Object.keys(ranges).length)rule.ranges=ranges
   if(!rule.columns&&!rule.ranges&&absolute===defaults.absolute&&relativePercent===defaults.relativePercent)delete profile[method]
   else profile[method]=rule
   if(!ProjectReference.templateChanges(project.referenceTolerances,profile).length)return project
   const undo=project.referenceTemplateUndo
   return {...project,version:SampleProject.currentVersion,referenceTolerances:Object.keys(profile).length?profile:undefined,
    referenceTemplateUndo:undo?{...undo,edited:true}:undefined}
  })
 }
 function importReferenceTemplate(projectId,expected,proposed,keep){
  return updateProject(projectId,project=>{
   if(ProjectReference.templateChanges(expected,project.referenceTolerances).length)throw Error('stale template preview')
   const changes=ProjectReference.templateChanges(project.referenceTolerances,proposed)
   const profile=ProjectReference.preserveTemplateChanges(proposed,changes,keep)
   if(!ProjectReference.templateChanges(project.referenceTolerances,profile).length)return project
   return {...project,version:SampleProject.currentVersion,
    referenceTolerances:Object.keys(profile).length?profile:undefined,
    referenceTemplateUndo:{id:crypto.randomUUID(),edited:false,profile:project.referenceTolerances??{}}}
  })
 }
 function undoReferenceTemplate(projectId,expected){
  return updateProject(projectId,project=>{
   const undo=project.referenceTemplateUndo
   if(undo?.id!==expected.id||undo.edited!==expected.edited)throw Error('stale template undo')
   return {...project,referenceTolerances:Object.keys(undo.profile).length?undo.profile:undefined,referenceTemplateUndo:undefined}
  })
 }
 function setReferenceTolerance(projectId,method,column,value){
  return updateTolerance(projectId,method,(previous,defaults)=>{
   if(!column)return {...previous,...(value??defaults)}
   const columns={...previous.columns}
   if(value)columns[column]=value
   else delete columns[column]
   return {...previous,columns}
  })
 }
 function setReferenceRanges(projectId,method,column,values){
  return updateTolerance(projectId,method,previous=>{
   const ranges={...previous.ranges}
   if(values.length)ranges[column]=values
   else delete ranges[column]
   return {...previous,ranges}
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
 return {read,change,file,appendRun,setReferenceCsvSettings,selectReferenceCsvPreset,manageReferenceCsvPreset,importReferenceCsvPresets,setReference,importReferenceTemplate,undoReferenceTemplate,setReferenceTolerance,setReferenceRanges}
})()
