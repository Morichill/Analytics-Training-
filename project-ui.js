const projectMethods={
 camera:'Калибровка XRD–TEM|XRD–TEM calibration|XRD–TEM 标定',
 xrd:'Фазы TiOₓ · XRD|TiOₓ phases · XRD|TiOₓ 物相 · XRD',
 rings:'Кольца TEM|TEM rings|TEM 衍射环',
 powder:'Расчёт линий XRD и TEM|XRD and TEM line calculation|XRD 和 TEM 衍射线计算',
 pattern:'Поиск фазы по линиям|Phase search by lines|按衍射线检索物相',
 spots:'Монокристалл TEM|Single-crystal TEM|单晶 TEM',
 grains:'Два зерна TEM|Two TEM grains|TEM 双晶粒',
 blind:'Неизвестная фаза TEM|Unknown TEM phase|TEM 未知物相',
 penta:'Пять доменов Au Σ3|Five Au Σ3 domains|Au Σ3 五晶畴',
 gan:'Оси зоны GaN|GaN zone axes|GaN 晶带轴',
 sic:'Политипы SiC|SiC polytypes|SiC 多型',
 tin:'EDS и XRD · TiNₓ|EDS and XRD · TiNₓ|EDS 和 XRD · TiNₓ',
 measure:'Измерения изображений|Image measurements|图像测量',
 petro:'Петрография|Petrography|岩相学',
 rbs:'RBS · Два слоя|RBS · Two layers|RBS · 双层',
 ion:'RBS · Многослойная мишень|RBS · Multilayer target|RBS · 多层靶',
 transport:'RBS · Связанные траектории|RBS · Connected trajectories|RBS · 关联轨迹',
 scan:'Сканирование XRD|XRD scan|XRD 扫描',
 lab:'Учебный расчёт|Teaching calculation|教学计算'
}
function projectId(){return globalThis.crypto.randomUUID()}
function projectReplace(state,project){
 const exists=state.projects.some(item=>item.id===project.id)
 const projects=exists?state.projects.map(item=>item.id===project.id?project:item):[...state.projects,project]
 return {active:project.id,projects}
}
function saveProjectFile(blob,name){
 const url=URL.createObjectURL(blob)
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function projectCapture(container,id,capture,original=()=>null){
 const button=document.createElement('button'),message=document.createElement('span')
 button.type='button';button.id=id;button.disabled=true
 button.textContent=t('В проект образца|Add to sample project|添加至样品项目')
 message.setAttribute('role','status')
 container.append(button,message)
 let saving=false
 button.onclick=async()=>{
  if(saving)return
  saving=true;button.setAttribute('aria-busy','true')
  try{
   const input=original(),capturePending=capture(),statePending=ProjectStore.read()
   const [captured,state]=await Promise.all([capturePending,statePending])
   if(!captured)return
   const {inputFile,evidenceFile,...entry}=captured
   const snapshot=structuredClone(entry)
   const now=new Date().toISOString(),appVersion=$('.version').textContent
   const target=state.active
   const files=input?[await SampleProject.prepare(input)]:[]
   if(inputFile){
    const prepared=inputFile===input?files[0]:await SampleProject.prepare(inputFile)
    if(inputFile!==input)files.push(prepared)
    if(ProjectAnalysis.usesFile(snapshot.method)||['rings','xrd'].includes(snapshot.method))
     snapshot.recipe={...snapshot.recipe,hash:prepared.meta.hash}
   }
   if(evidenceFile){
    const prepared=await SampleProject.prepare(evidenceFile)
    files.push(prepared)
    snapshot.recipe.expectedHash=prepared.meta.hash
   }
   let projectName
   await ProjectStore.change(state=>{
    const project=state.projects.find(item=>item.id===(target||state.active))||
     SampleProject.create(projectId(),t('Образец|Sample|样品'),now)
    projectName=project.name
    const result={...snapshot,id:projectId(),savedAt:now,appVersion,files:files.map(item=>item.meta)}
    return projectReplace(state,{...project,results:[...project.results,result]})
   },files)
   message.textContent=t('Сохранено в проекте|Saved in project|已保存至项目')+' · '+projectName
  }catch(error){
   message.textContent=error.message==='size'?
    t('Файл или проект превышает допустимый размер.|The file or project exceeds the size limit.|文件或项目超过大小限制。'):
    t('Результат не записан. Проверьте свободное место и доступ к хранилищу.|Result could not be saved. Check storage access and available space.|无法保存结果。请检查存储权限和可用空间。')
  }finally{saving=false;button.removeAttribute('aria-busy')}
 }
 return button
}
function appendReplay(container,entry){
 const note=document.createElement('p')
 note.className='project-replay-status'
 note.setAttribute('role','status')
 if(!entry.recipe){
  note.dataset.state='legacy'
  note.textContent=t('Для повторного расчёта сохраните результат из инструмента в этой версии.|To recalculate, save a new result from the analysis tool in this version.|如需重新计算，请使用此版本的分析工具重新保存结果。')
  container.append(note)
  return
 }
 const button=document.createElement('button')
 button.type='button';button.className='project-replay'
 button.textContent=t('Повторить расчёт|Recalculate|重新计算')
 button.onclick=async()=>{
  button.disabled=true
  note.dataset.state='running'
  note.textContent=t('Расчёт…|Calculating…|正在计算…')
  try{
   const computed=await ProjectReplay.run(entry,ProjectStore.file)
   const result=ProjectReplay.compare(entry,computed)
   note.dataset.state=result.state
   note.dataset.rows=result.rows
   note.dataset.delta=result.maxDelta??''
   note.dataset.cells=result.cells??''
   if(result.state==='match')note.textContent=t('Результат совпал. Проверено строк|Result matched. Rows checked|结果一致。核对行数')+' · '+result.rows+
    (result.cells?' · '+t('Каналы карты|Map channels|能量角度图通道')+' '+result.cells:'')+' · Δmax '+result.maxDelta.toExponential(2)
   else if(result.state==='shape')note.textContent=t('Число строк или столбцы изменились.|The row count or columns changed.|行数或列已更改。')+' '+entry.rows.length+' → '+result.rows
   else{
    const {line,column,saved,computed}=result.first
    note.textContent=t('Найдены различия. Первая строка с расхождением|Differences found. First differing row|发现差异。首个不同的行')+
     ' · '+line+' · '+column+' · '+String(saved)+' → '+String(computed)
   }
  }catch{
   note.dataset.state='error'
   note.textContent=t('Пересчёт не выполнен. Проверьте исходник и параметры.|Recalculation failed. Check the original file and settings.|重新计算失败。请检查原始文件和参数。')
  }finally{button.disabled=false}
 }
 container.append(button,note)
}
function projectUI(){
 left.innerHTML='<h2>'+t('Проекты образцов|Sample projects|样品项目')+'</h2>'+
  '<label class="stacked">'+t('Открытый проект|Active project|当前项目')+'<select id="projectSelect"></select></label>'+
  '<label class="stacked">'+t('Название образца|Sample name|样品名称')+'<input id="projectName" maxlength="120"></label>'+
  '<button id="projectRename">'+t('Переименовать|Rename|重命名')+'</button>'+
  '<button id="projectNew">'+t('Создать проект|Create project|新建项目')+'</button>'+
  '<label class="stacked">'+t('Импортировать проект как копию|Import project as copy|将项目导入为副本')+
   '<input id="projectImport" type="file" accept=".asproj,.json,application/json,application/octet-stream"></label>'+
  '<button id="projectExport">'+t('Экспорт проекта|Export project|导出项目')+'</button>'+
  '<p id="projectStatus" role="status"></p>'
 right.innerHTML='<p>'+t('Сохраняйте результаты из инструментов анализа, затем экспортируйте проект вместе с исходниками и параметрами расчёта.|Save results from the analysis tools, then export the project with its inputs and calculation settings.|保存分析工具中的结果，再将项目连同原始数据和计算参数一并导出。')+'</p>'
 view.innerHTML='<h2 id="projectTitle"></h2><div id="projectResults"></div>'
 const select=$('#projectSelect'),name=$('#projectName'),message=$('#projectStatus'),items=$('#projectResults')
 const rename=$('#projectRename'),download=$('#projectExport'),picker=$('#projectImport')
 let active,importId=0,renderId=0
 function status(key){
  message.dataset.state=key
  message.textContent=t({
   working:'Читается архив проекта…|Reading project archive…|正在读取项目归档…',
   saved:'Проект сохранён.|Project saved.|项目已保存。',
   invalid:'Файл проекта недействителен или имеет неподдерживаемую версию.|Invalid project file or unsupported version.|项目文件无效或版本不受支持。',
   storage:'Не удалось сохранить или прочитать локальные проекты.|Local projects could not be saved or read.|无法保存或读取本地项目。',
   size:'Файл или проект превышает допустимый размер.|The file or project exceeds the size limit.|文件或项目超过大小限制。',
   name:'Введите название образца.|Enter a sample name.|请输入样品名称。'
  }[key])
 }
 async function render(){
  const ticket=++renderId,state=await ProjectStore.read()
  if(!items.isConnected||ticket!==renderId)return
  active=state.projects.find(item=>item.id===state.active)
  select.replaceChildren(...state.projects.map(item=>new Option(item.name,item.id)))
  select.value=state.active||''
  select.disabled=rename.disabled=download.disabled=!active
  name.value=active?.name||''
  $('#projectTitle').textContent=active?.name||t('Создайте первый проект|Create your first project|创建第一个项目')
  items.replaceChildren()
  for(const entry of active?.results||[]){
   const detail=document.createElement('details'),summary=document.createElement('summary')
   detail.className='sample-result';detail.dataset.method=entry.method
   summary.textContent=t(projectMethods[entry.method])+' · '+entry.source+' · '+entry.rows.length
   const projectId=active.id
   detail.append(summary)
   detail.addEventListener('toggle',()=>{
    if(!detail.open||detail.childElementCount>1)return
    const timestamp=document.createElement('p'),wrap=document.createElement('div')
    timestamp.textContent=entry.savedAt+' · v'+entry.appVersion
    wrap.className='sample-result-table'
    const table=document.createElement('table')
    const head=table.createTHead().insertRow()
    for(const text of entry.columns){
     const th=document.createElement('th');th.scope='col';th.textContent=text;head.append(th)
    }
    const body=table.createTBody()
    for(const row of entry.rows.slice(0,200)){
     const line=body.insertRow()
     for(const value of row)line.insertCell().textContent=value??'—'
    }
    const files=document.createElement('div'),attachment=document.createElement('label')
    attachment.className='stacked'
    attachment.textContent=t('Прикрепить исходные файлы|Attach original files|附加原始文件')
    const input=document.createElement('input')
    input.type='file';input.multiple=true;input.className='project-attach'
    attachment.append(input)
    const heading=document.createElement('h3')
    heading.textContent=t('Исходные файлы|Original files|原始文件')
    files.append(heading)
    for(const file of entry.files){
     const button=document.createElement('button')
     button.type='button';button.className='project-original';button.title='SHA-256 '+file.hash
     button.textContent=file.name+' · '+file.size+' B'
     button.onclick=async()=>{
      try{
       const blob=await ProjectStore.file(file.hash)
       if(!blob)throw Error('missing original')
       saveProjectFile(blob.slice(0,blob.size,'application/octet-stream'),file.name)
      }catch{status('storage')}
     }
     files.append(button)
    }
    input.onchange=async()=>{
     const selection=[...input.files]
     if(!selection.length)return
     if(selection.length>12){input.value='';return status('size')}
     input.disabled=true
     let prepared
     try{
      prepared=[]
      for(const file of selection)prepared.push(await SampleProject.prepare(file))
     }catch(error){input.disabled=false;input.value='';return status(error.message==='size'?'size':'storage')}
     await change(state=>{
      const project=state.projects.find(item=>item.id===projectId)
      if(!project)throw Error('missing project')
      const results=project.results.map(result=>result.id===entry.id?SampleProject.addFiles(result,prepared.map(item=>item.meta)):result)
      const projects=state.projects.map(item=>item.id===projectId?{...project,results}:item)
      return {...state,projects}
     },prepared)
     input.disabled=false;input.value=''
    }
    wrap.append(table);detail.append(timestamp,files,attachment)
    appendReplay(detail,entry)
    detail.append(wrap)
    if(entry.rows.length>200){
     const note=document.createElement('p')
     note.textContent=t('Первые 200 строк. Экспорт проекта содержит все строки.|First 200 rows. The project export contains every row.|显示前 200 行。项目导出包含全部行。')
     detail.append(note)
    }
   })
   items.append(detail)
  }
  if(active&&!active.results.length)items.textContent=t('В проекте пока нет результатов.|No results in this project yet.|此项目尚无结果。')
 }
 async function change(operation,files=[]){
  try{await ProjectStore.change(operation,files);await render();status('saved')}
  catch(error){status(error.message==='size'?'size':'storage')}
 }
 select.onchange=()=>{
  const selected=select.value
  return change(state=>state.projects.some(item=>item.id===selected)?{...state,active:selected}:state)
 }
 $('#projectNew').onclick=()=>{
  const title=name.value.trim()||t('Образец|Sample|样品')
  return change(state=>projectReplace(state,SampleProject.create(projectId(),title,new Date().toISOString())))
 }
 rename.onclick=()=>{
  const title=name.value.trim(),selected=active?.id
  if(!title)return status('name')
  return change(state=>{
   const project=state.projects.find(item=>item.id===selected)
   return project?projectReplace(state,{...project,name:title}):state
  })
 }
 picker.onchange=async()=>{
  const file=picker.files[0],ticket=++importId
  if(!file)return
  picker.value=''
  status('working')
  let imported
  try{imported=await SampleProject.unpack(file)}catch{
   if(picker.isConnected&&ticket===importId)status('invalid')
   return
  }
  if(!picker.isConnected||ticket!==importId)return
  return change(state=>projectReplace(state,{...imported.project,id:projectId()}),imported.files)
 }
 download.onclick=async()=>{
  if(!active)return
  download.disabled=true
  try{saveProjectFile(await SampleProject.pack(active,ProjectStore.file),'analytics-studio-sample.asproj')}
  catch{status('storage')}
  finally{download.disabled=!active}
 }
 render().catch(()=>{rename.disabled=download.disabled=select.disabled=true;status('storage')})
}
