const projectMethods={
 camera:'Калибровка XRD–TEM|XRD–TEM calibration|XRD–TEM 标定',
 xrd:'Фазы TiOₓ · XRD|TiOₓ phases · XRD|TiOₓ 物相 · XRD',
 rings:'Кольца TEM|TEM rings|TEM 衍射环'
}
function projectId(){return globalThis.crypto.randomUUID()}
function updateProject(project){
 const state=SampleProject.read(localStorage)
 const found=state.projects.some(item=>item.id===project.id)
 const projects=found?state.projects.map(item=>item.id===project.id?project:item):[...state.projects,project]
 SampleProject.write(localStorage,{active:project.id,projects})
}
function projectCapture(container,id,capture){
 const button=document.createElement('button'),message=document.createElement('span')
 button.type='button';button.id=id;button.disabled=true
 button.textContent=t('В проект образца|Add to sample project|添加至样品项目')
 message.setAttribute('role','status')
 container.append(button,message)
 button.onclick=()=>{
  try{
   const snapshot=capture()
   if(!snapshot)return
   const state=SampleProject.read(localStorage)
   const now=new Date().toISOString()
   const project=state.projects.find(item=>item.id===state.active)||
    SampleProject.create(projectId(),t('Образец|Sample|样品'),now)
   const result={...snapshot,id:projectId(),savedAt:now,appVersion:$('.version').textContent}
   updateProject(SampleProject.append(project,result))
   message.textContent=t('Сохранено в проекте|Saved in project|已保存至项目')+' · '+project.name
  }catch{
   message.textContent=t('Результат не записан. Проверьте свободное место и доступ к хранилищу.|Result could not be saved. Check storage access and available space.|无法保存结果。请检查存储权限和可用空间。')
  }
 }
 return button
}
function projectUI(){
 left.innerHTML='<h2>'+t('Проекты образцов|Sample projects|样品项目')+'</h2>'+
  '<label class="stacked">'+t('Открытый проект|Active project|当前项目')+'<select id="projectSelect"></select></label>'+
  '<label class="stacked">'+t('Название образца|Sample name|样品名称')+'<input id="projectName" maxlength="120"></label>'+
  '<button id="projectRename">'+t('Переименовать|Rename|重命名')+'</button>'+
  '<button id="projectNew">'+t('Создать проект|Create project|新建项目')+'</button>'+
  '<label class="stacked">'+t('Импортировать проект как копию|Import project as copy|将项目导入为副本')+
   '<input id="projectImport" type="file" accept=".json,application/json"></label>'+
  '<button id="projectExport">'+t('Экспорт проекта JSON|Export project JSON|导出项目 JSON')+'</button>'+
  '<p id="projectStatus" role="status"></p>'
 right.innerHTML='<p>'+t('Добавляйте измерения из калибровки XRD–TEM, фаз TiOₓ и колец TEM. Файл проекта переносит сохранённые результаты и параметры расчёта.|Add measurements from XRD–TEM calibration, TiOₓ phases and TEM rings. The project file transfers saved results and calculation settings.|可从 XRD–TEM 标定、TiOₓ 物相和 TEM 衍射环添加测量。项目文件可传输已保存的结果和计算参数。')+'</p>'
 view.innerHTML='<h2 id="projectTitle"></h2><div id="projectResults"></div>'
 const select=$('#projectSelect'),name=$('#projectName'),message=$('#projectStatus'),items=$('#projectResults')
 const rename=$('#projectRename'),download=$('#projectExport'),picker=$('#projectImport')
 let state,active,importId=0
 function status(key){
  message.dataset.state=key
  message.textContent=t({
   saved:'Проект сохранён.|Project saved.|项目已保存。',
   invalid:'Файл проекта недействителен или имеет неподдерживаемую версию.|Invalid project file or unsupported version.|项目文件无效或版本不受支持。',
   storage:'Не удалось сохранить или прочитать локальные проекты.|Local projects could not be saved or read.|无法保存或读取本地项目。',
   name:'Введите название образца.|Enter a sample name.|请输入样品名称。'
  }[key])
 }
 function render(){
  state=SampleProject.read(localStorage)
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
    wrap.append(table);detail.append(timestamp,wrap)
    if(entry.rows.length>200){
     const note=document.createElement('p')
     note.textContent=t('Первые 200 строк. Экспорт JSON содержит все строки.|First 200 rows. The JSON export contains every row.|显示前 200 行。JSON 导出包含全部行。')
     detail.append(note)
    }
   })
   items.append(detail)
  }
  if(active&&!active.results.length)items.textContent=t('В проекте пока нет результатов.|No results in this project yet.|此项目尚无结果。')
 }
 function change(operation){
  try{operation();render();status('saved')}catch{status('storage')}
 }
 select.onchange=()=>change(()=>{
  const latest=SampleProject.read(localStorage)
  if(latest.projects.some(item=>item.id===select.value))SampleProject.write(localStorage,{...latest,active:select.value})
 })
 $('#projectNew').onclick=()=>change(()=>updateProject(SampleProject.create(projectId(),
  name.value.trim()||t('Образец|Sample|样品'),new Date().toISOString())))
 rename.onclick=()=>{
  if(!name.value.trim())return status('name')
  change(()=>{
   const project=SampleProject.read(localStorage).projects.find(item=>item.id===active.id)
   if(project)updateProject({...project,name:name.value.trim()})
  })
 }
 picker.onchange=async()=>{
  const file=picker.files[0],ticket=++importId
  if(!file)return
  let project
  try{
   if(file.size>SampleProject.limit*3)throw Error('size')
   project=SampleProject.parse(await file.text())
  }catch{
   if(picker.isConnected&&ticket===importId){picker.value='';status('invalid')}
   return
  }
  if(!picker.isConnected||ticket!==importId)return
  picker.value=''
  change(()=>updateProject({...project,id:projectId()}))
 }
 download.onclick=()=>{
  if(!active)return
  const url=URL.createObjectURL(new Blob([JSON.stringify(active)+'\n'],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='analytics-studio-sample.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 try{render()}catch{rename.disabled=download.disabled=select.disabled=true;status('storage')}
}
