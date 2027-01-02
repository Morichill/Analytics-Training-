// Offline batch reports. The desktop edition can also run the verified queue.
// Never turn an imported path, project name or diagnostic into markup or a link.
const batchViewerUI=(()=>{
 const statuses={
  all:'Все статусы|All statuses|所有状态',
  match:'Совпало|Matched|一致',
  needs_review:'На проверку|Review|待复核',
  error:'Ошибка|Error|错误'
 }
 const transitions={
  all:'Все изменения|All changes|所有变化',
  same:'Статус прежний|Unchanged status|状态未变',
  fixed:'Исправлено|Resolved|已解决',
  failed:'Новая ошибка|New error|新增错误',
  review:'Теперь на проверке|Now under review|转为待复核'
 }
 const perPage=50
 let current=null,original=null,entries=[],selected=new Set(),focus=null
 let query='',status='all',change='all',start=0,request=0,warning='',finished=false
 let transfer,restoring=false,registry={active:null,queues:[]}
 const folderLabel='Открыть папку отчётов|Open report folder|打开报告目录'
 const missingFolder='Папка сохранённой очереди недоступна. Выберите её новое расположение.|The saved queue folder is unavailable. Open its new location.|已保存的队列目录不可用。请选择新位置。'
 const restoreError='Не удалось открыть сохранённую очередь. Проверьте папку отчётов и контрольные точки.|The saved queue could not be opened. Check the report folder and its checkpoints.|无法打开已保存的队列。请检查报告目录和检查点。'
 function options(labels){
  return Object.entries(labels).map(([key,title])=>'<option value="'+key+'">'+t(title)+'</option>').join('')
 }
 function node(parent,tag,text,kind){
  const element=document.createElement(tag)
  element.textContent=text
  if(kind)element.className=kind
  parent.append(element)
  return element
 }
 function showStatus(parent,row){
  node(parent,'span',t(statuses[row.status]),'bq-tag bq-'+row.status)
 }
 function resetFilters(){
  query=''
  status=change='all'
  start=0
 }
 function setSummary(summary,baseline=null,completed=false,navigate=true){
  // Comparison validation must succeed before any visible state is replaced.
  const next=baseline?BatchSummary.compare(baseline,summary):summary?.projects.map(row=>({row}))||[]
  finished=completed
  original=baseline
  current=summary
  entries=next
  focus=next.find(item=>item.row.status==='error')||next[0]
  selected.clear()
  warning=''
  request++
  resetFilters()
  if(page===17)renderQueue()
  else if(navigate){page=17;render()}
  if(completed&&page===17)$('#batchQueueResult').focus()
 }
 async function read(file,compare){
  if(!file||restoring)return
  const serial=++request
  try{
   if(file.size>BatchSummary.limit)throw Error('limit')
   const text=await file.text()
   if(serial!==request||page!==17)return
   const summary=BatchSummary.parse(text)
   if(!compare&&window.studioBatch){
    const detached=await window.studioBatch.detach()
    if(detached.failure)throw Error(detached.failure.code)
    if(serial!==request||page!==17)return
    updateRegistry(detached.registry)
    batchRunPanel.restorePaths(detached)
   }
   setSummary(summary,compare?(original||current):null)
  }catch(error){
   if(serial!==request||page!==17)return
   warning=error.message==='ambiguous'?
    'Нельзя надёжно сопоставить одноимённые архивы. Используйте --batch-dir для сравнения по путям.|Ambiguous filenames. Use --batch-dir to compare by path.|无法区分同名文件。请使用 --batch-dir 按路径比较。':
    error.message==='incompatible'?
    'Для сравнения нужны те же архивы, режим и методики.|Use the same archives, mode and methods for comparison.|比较时请使用相同的项目文件、模式和方法。':
    error.message==='limit'?'Размер файла превышает 32 МиБ.|The file exceeds 32 MiB.|文件超过 32 MiB。':
    'Не удалось прочитать сводку. Выберите summary.json из папки отчётов.|Cannot read the summary. Choose summary.json from the reports folder.|无法读取汇总文件。请选择报告目录中的 summary.json。'
   $('#batchQueueError').textContent=t(warning)
  }
 }
 function paintRegistry(){
  const target=$('#batchSavedQueues')
  if(!target)return
  target.replaceChildren()
  node(target,'h2',t('Сохранённые очереди|Saved queues|已保存的队列'))
  const buttons=node(target,'div','','bq-transfer-actions')
  const exportButton=node(buttons,'button',t(batchTransferUI.exportTitle))
  exportButton.id='batchExportQueues'
  exportButton.disabled=restoring||!registry.queues.length
  exportButton.onclick=()=>transfer('export')
  const importButton=node(buttons,'button',t(batchTransferUI.importTitle))
  importButton.id='batchImportQueues'
  importButton.disabled=restoring
  importButton.onclick=()=>transfer('import')
  if(!registry.queues.length){
   node(target,'p',t('Откройте папку отчётов, чтобы сохранить очередь.|Open a report folder to save its queue.|打开报告目录以保存队列。'),'muted')
   return
  }
  const pick=node(target,'select','')
  pick.id='batchSavedQueue'
  pick.setAttribute('aria-label',t('Сохранённые очереди|Saved queues|已保存的队列'))
  pick.add(new Option(t('Выбрать очередь|Choose a queue|选择队列'),''))
  const parts=folder=>folder.split(/[\\/]/)
  function labelFor(queue){
   const peers=registry.queues.filter(item=>item.id!==queue.id&&item.name===queue.name)
   if(!peers.length)return queue.name
   const pieces=parts(queue.output)
   for(let size=2;size<=pieces.length;size++){
    const label=pieces.slice(-size).join(' / ')
    if(peers.every(item=>parts(item.output).slice(-size).join(' / ')!==label))return label
   }
   return queue.output
  }
  for(const queue of registry.queues){
   const label=labelFor(queue)
   const count=queue.progress?' · '+queue.progress.completed+' / '+queue.progress.total:
    queue.pending?' · '+t('Приостановлена|Paused|已暂停'):''
   const option=new Option(label+count,queue.id)
   option.title=queue.output
   pick.add(option)
  }
  if(registry.queues.length>1)pick.size=Math.min(5,registry.queues.length+1)
  pick.value=registry.active??''
  pick.disabled=restoring
  pick.onchange=()=>{if(pick.value)restore('switch',pick.value);else pick.value=registry.active??''}
  const active=registry.queues.find(queue=>queue.id===registry.active)
  if(active){
   const path=node(target,'p',active.output,'bq-saved-path')
   path.title=active.output
   const forget=node(target,'button',t('Убрать из списка|Remove from list|从列表移除'))
   forget.id='batchForgetQueue'
   forget.title=t('Файлы отчётов и контрольные точки сохраняются.|Report files and checkpoints are kept.|报告文件与检查点会保留。')
   forget.disabled=restoring
   forget.onclick=()=>restore('forget')
  }
  if(registry.queues.some(queue=>queue.progress))
   node(target,'p',t('Прогресс при последней проверке|Progress when last checked|上次检查时的进度'),'muted')
 }
 function updateRegistry(snapshot){
  if(snapshot)registry=snapshot
  if(page===17)paintRegistry()
 }
 function showRestored(result,navigate=false){
    const {summary,continuation}=result.restored
    const saved=BatchSummary.parse(JSON.stringify(summary))
    if(continuation){
     const verified=BatchSummary.parse(JSON.stringify(continuation.summary))
     const before=JSON.stringify(verified.projects)===JSON.stringify(saved.projects)?null:saved
     setSummary(verified,before,{
      paused:true,restored:true,completed:continuation.completed,total:continuation.total,
      diskSummary:saved,inputMissing:result.inputMissing||!result.paths.input
     },navigate)
    }else setSummary(saved,null,false,navigate)
 }
 async function restore(mode='startup',id){
  const api=window.studioBatch
  if(!api||restoring)return
  const startup=mode==='startup'
  const navigate=()=>startup&&page===0&&!location.hash
  function showWarning(label){
   warning=label
   if(page===17)$('#batchQueueError').textContent=t(warning)
   else if(navigate()){page=17;render()}
  }
  restoring=true
  paintRegistry()
  const button=$('#batchOpenFolder')
  if(button)button.disabled=true
  try{
   let result
   if(mode==='open')result=await api.openFolder(t(folderLabel))
   else if(mode==='switch')result=await api.switchQueue(id)
   else if(mode==='forget')result=await api.forget()
   else result=await api.restore()
   if(result.canceled)return
   updateRegistry(result.registry)
   batchRunPanel.restorePaths(result)
   if(result.restored)showRestored(result,navigate())
else if(mode==='forget'||mode==='switch'||result.registry?.active){
    setSummary(null,null,false,navigate())
    if(result.outputMissing)showWarning(missingFolder)
    else if(result.failure)showWarning(restoreError)
   }else if(!startup&&result.failure)showWarning(restoreError)
  }catch{
   if(!startup)showWarning(restoreError)
  }finally{
   restoring=false
   if(page===17)paintRegistry()
   const picker=$('#batchOpenFolder')
   if(picker)picker.disabled=false
  }
 }
 function renderQueue(){
  $('.toolbar').innerHTML=`<strong>${t(nav[page])}</strong>
   <button id="batchOpen" class="primary">${t('Открыть сводку|Open summary|打开汇总')}</button>
   <input type="file" id="batchSummaryFile" accept=".json" hidden>
   ${batchRunPanel.available?'<button id="batchOpenFolder">'+t(folderLabel)+'</button>':''}
   <button id="batchCompare">${t('Сравнить с новой|Compare with newer|与新汇总比较')}</button>
   <input type="file" id="batchQueueCompare" accept=".json" hidden>
   ${original?'<button id="batchOriginal">'+t('К исходной|Show original|查看原始汇总')+'</button>':''}
   <span class="space"></span>
   <button id="batchClose">${t('Закрыть сводку|Close summary|关闭汇总')}</button>`
  left.innerHTML=`${batchRunPanel.available?'<div id="batchSavedQueues"></div><div id="batchTransferHost"></div>':''}<h2>${t('Сводка|Overview|概览')}</h2><div id="batchStats"></div>
   <h3>${t('Методики|Methods|方法')}</h3><div id="batchMethods"></div>`
  view.innerHTML=`<div id="batchDesk"><p id="batchQueueError" role="alert"></p><p id="batchQueueResult" role="status" tabindex="-1"></p><p id="batchImportedNotice" role="status"></p></div>`
  right.innerHTML=''
  const desk=$('#batchDesk')
  $('#batchQueueError').textContent=t(warning)
  const transferHost=$('#batchTransferHost')
  if(transferHost)transfer=batchTransferUI.mount(transferHost,()=>registry,result=>{
   updateRegistry(result.registry)
   batchRunPanel.restorePaths(result)
   showRestored(result)
   $('#batchImportedNotice').textContent=t('Импортировано очередей|Queues imported|已导入队列')+' '+result.imported
  })
  paintRegistry()
  $('#batchOpen').onclick=()=>$('#batchSummaryFile').click()
  const folderPicker=$('#batchOpenFolder')
  if(folderPicker){
   folderPicker.disabled=restoring
   folderPicker.onclick=()=>restore('open')
  }
  $('#batchCompare').onclick=()=>$('#batchQueueCompare').click()
  $('#batchClose').onclick=()=>setSummary(null)
  $('#batchCompare').disabled=$('#batchClose').disabled=!current
  if(original)$('#batchOriginal').onclick=()=>setSummary(original)
  function choose(event,compare){
   const file=event.target.files[0]
   event.target.value=''
   read(file,compare)
  }
  $('#batchSummaryFile').onchange=e=>choose(e,false)
  $('#batchQueueCompare').onchange=e=>choose(e,true)
  desk.ondragover=e=>{e.preventDefault();desk.classList.add('bq-drop')}
  desk.ondragleave=()=>desk.classList.remove('bq-drop')
  desk.ondrop=e=>{
   e.preventDefault()
   desk.classList.remove('bq-drop')
   read(e.dataTransfer.files[0],false)
  }
  if(!current){
   node($('#batchStats'),'p',t('Сводка не открыта|No summary open|尚未打开汇总'),'muted')
   node($('#batchMethods'),'p','—','muted')
   const drop=node(desk,'div','','bq-empty')
   node(drop,'h2',t('Перетащите сюда summary.json|Drop summary.json here|将 summary.json 拖到此处'))
   node(drop,'p',t('Выберите сводку из папки отчётов пакетного пересчёта. Исходные проекты не нужны.|Choose the summary from the batch output folder. The original projects are optional.|从批量重算的输出目录中选择汇总文件，无需原始项目。'))
   node(drop,'button',t('Выбрать файл|Choose file|选择文件'),'primary').onclick=$('#batchOpen').onclick
   node(right,'h2',t('Работа со сводками|Using summaries|使用汇总'))
   node(right,'p',t('Найдите проекты с ошибками и сохраните список для повтора. Откройте новую сводку для сравнения статусов.|Find failures and save a retry list. Compare statuses with a later run.|查找失败的项目并保存重试列表。打开后续汇总，比较状态变化。'))
   return
  }
  if(finished)$('#batchQueueResult').dataset.state=finished.restored?'restored':finished.paused?'paused':'finished'
  if(finished)$('#batchQueueResult').textContent=finished.paused?
   (finished.restored?t('Очередь восстановлена. Обработано|Queue restored. Processed|队列已恢复，已处理'):
    t('Пересчёт остановлен. Обработано|Retry paused. Processed|重算已暂停，已处理'))+
   ' '+finished.completed+' / '+finished.total+' · '+(finished.inputMissing?
    t('Укажите папку архивов при возобновлении.|Choose the archive folder when resuming.|继续时请选择项目文件目录。'):
    t('Продолжите кнопкой «Возобновить пересчёт».|Choose Resume retry to continue.|选择继续重算以恢复任务。')):
   t('Пересчёт завершён. Открыта обновлённая сводка.|Retry finished. The updated summary is open.|重算已完成，已打开更新后的汇总。')
  for(const key of ['total','error','needs_review','match']){
   const label=key==='total'?'Всего архивов|Archives|文件总数':statuses[key]
   const counter=node($('#batchStats'),'button',t(label))
   counter.dataset.status=key==='total'?'all':key
   node(counter,'strong',(original?original.totals[key]+' → ':'')+current.totals[key])
   counter.onclick=()=>{$('#batchQueueStatus').value=counter.dataset.status;filter()}
  }
  if(original)node($('#batchStats'),'p',t('Исходная → новая|Original → newer|原始 → 最新'),'muted')
  for(const key of current.methods){
   node($('#batchMethods'),'p',Object.hasOwn(projectMethods,key)?t(projectMethods[key]):key)
  }
  const snapshot=node(left,'button',t('Сохранить копию сводки|Save summary copy|保存汇总副本'))
  snapshot.id='batchSnapshot'
  snapshot.onclick=()=>{
   const value=BatchSummary.summary(current.projects,current.methods,current.appVersion)
   saveProjectFile(new Blob([JSON.stringify(value)+'\n'],{type:'application/json'}),'summary-copy.json')
  }
  node(left,'p',t('Сохраните копию до повтора, чтобы сравнить статусы.|Save a copy before retrying to compare statuses.|重试前请保存副本以比较状态。'),'muted')
  node(left,'p',(original?original.appVersion+' → ':'')+current.appVersion,'muted')
  desk.insertAdjacentHTML('beforeend',`<div class="bq-head"><h2>${t('Архивы|Archives|项目文件')}</h2>
   <strong id="batchCount" role="status"></strong>
   <button id="batchQueueCsv">${t('Выгрузить CSV|Export CSV|导出 CSV')}</button></div>
   <div class="bq-tools">
    <input id="batchQueueSearch" type="search" aria-label="${t('Поиск|Search|搜索')}" placeholder="${t('Путь, проект или ошибка|Path, project or error|路径、项目或错误')}">
    <select id="batchQueueStatus" aria-label="${t('Статус|Status|状态')}">${options(statuses)}</select>
    <select id="batchQueueTransition" aria-label="${t('Изменение|Change|变化')}" ${original?'':'disabled hidden'}>${options(transitions)}</select>
    <button id="batchQueueClear">${t('Сбросить|Reset|重置')}</button>
   </div>
   <table class="bq-table">
    <thead><tr><th><input type="checkbox" id="batchQueueSelectAll" aria-label="${t('Все ошибки по фильтру|All filtered errors|所有已筛选错误')}"></th>
    <th>${t('Путь к архиву|Archive path|文件路径')}</th>
    ${original?'<th>'+t('Изменение|Change|变化')+'</th>':''}
    <th>${t('Статус|Status|状态')}</th></tr></thead>
    <tbody id="batchQueueRows"></tbody>
   </table>
   <p id="batchNoMatches">${t('Нет архивов по этим условиям.|No archives match these filters.|没有符合条件的文件。')}</p>
   <div id="batchPager"><button id="batchPrev">${t('Назад|Previous|上一页')}</button>
    <span id="batchPosition"></span><button id="batchNext">${t('Далее|Next|下一页')}</button></div>`)
  const desktop=current.folder&&batchRunPanel.available
  right.innerHTML=`<h2>${t('Повторный расчёт|Retry errors|重试失败项目')}</h2>
   <p id="batchChosen" role="status"></p>
   ${desktop?'<div id="batchRunPanel"></div>':''}
   <button id="batchQueueDownload" class="${desktop?'':'primary'}">${t('Сохранить список JSON|Save retry list (JSON)|保存重试列表 (JSON)')}</button>
   <button id="batchQueueDeselect">${t('Снять все отметки|Deselect all|取消全选')}</button>
   <p class="muted">${desktop?t('Исправьте архивы перед предпросмотром.|Repair the archives before previewing.|请先修复项目文件，再预览。'):current.folder?t('Исправьте архивы и проверьте список через CLI.|Repair the archives and preview the list in the CLI.|修复文件并在命令行中预览列表。'):t('Выбор для повтора доступен в режиме --batch-dir.|Retry selection requires --batch-dir mode.|仅 --batch-dir 模式支持重试列表。')}</p>
   ${current.folder&&!desktop?'<code>--retry-errors --selection retry-selection.json --dry-run</code>':''}
   <div id="batchDetails"></div>`
  const updateRetry=desktop?batchRunPanel.mount($('#batchRunPanel'),finished?.diskSummary??current,selected,(summary,result)=>setSummary(summary,current,result),updateRegistry):null
  const search=$('#batchQueueSearch'),byStatus=$('#batchQueueStatus'),byChange=$('#batchQueueTransition')
  const rows=$('#batchQueueRows'),selectAll=$('#batchQueueSelectAll'),download=$('#batchQueueDownload')
  const csv=$('#batchQueueCsv')
  let visible=[],eligible=[]
  selectAll.title=selectAll.getAttribute('aria-label')
  search.value=query
  byStatus.value=status
  byChange.value=change
  function diagnostic(details,message){
   let hint
   if(/JSON|unexpected token|unterminated string/i.test(message))
    hint='Не удалось разобрать JSON. Проверьте целостность архива или экспортируйте проект заново.|Could not parse JSON. Check the archive or export the project again.|无法解析 JSON。请检查文件完整性或重新导出项目。'
   else if(message.includes('no saved results for the selected methods'))
    hint='В проекте нет результатов выбранных методик. Проверьте список методик.|No results for the selected methods. Check the method list.|项目中没有所选方法的结果。请检查方法列表。'
   else if(/ENOENT|EACCES|EPERM/.test(message))
    hint='Проверьте путь к архиву и права на чтение.|Check the archive path and read permissions.|请检查文件路径和读取权限。'
   if(!hint){node(details,'p',message,'bq-diagnostic');return}
   node(details,'p',t(hint),'bq-diagnostic')
   const info=node(details,'details','')
   node(info,'summary',t('Исходное сообщение|Original message|原始消息'))
   node(info,'p',message)
  }
  function displayDetails(){
   const details=$('#batchDetails')
   details.replaceChildren()
   if(!focus)return
   const {row,prior}=focus
   node(details,'h3',row.source)
   if(prior){
    showStatus(details,prior)
    node(details,'span',' → ')
   }
   showStatus(details,row)
   if(row.project)node(details,'p',row.project.name)
   if(row.error)diagnostic(details,row.error.message)
   if(prior?.error){
    node(details,'h3',t('Прежняя ошибка|Previous error|上次错误'))
    node(details,'p',prior.error.message)
   }
   node(details,'h3',t('Файл отчёта|Report file|报告文件'))
   node(details,'code',row.report)
  }
  function mark(){
   const n=eligible.reduce((count,source)=>count+Number(selected.has(source)),0)
   selectAll.disabled=!eligible.length
   selectAll.checked=n>0&&n===eligible.length
   selectAll.indeterminate=n>0&&n<eligible.length
   for(const box of rows.querySelectorAll('input')){
    box.checked=selected.has(box.closest('tr').dataset.source)
   }
   $('#batchChosen').textContent=t('Выбрано|Selected|已选择')+' '+selected.size+' · '+t('по фильтру|in filter|筛选内')+' '+n
   download.disabled=$('#batchQueueDeselect').disabled=!selected.size
   updateRetry?.(selected.size)
  }
  function showPage(moveFocus=false){
   rows.replaceChildren()
   const slice=visible.slice(start,start+perPage)
   if(!slice.includes(focus))focus=slice[0]
   for(const entry of slice){
    const {row}=entry
    const tr=rows.insertRow()
    tr.dataset.source=row.source
    tr.classList.toggle('bq-current',entry===focus)
    const cell=tr.insertCell()
    if(current.folder&&row.status==='error'){
     const box=node(cell,'input','')
     box.type='checkbox'
     box.setAttribute('aria-label',row.source)
     box.onchange=()=>{
      if(box.checked)selected.add(row.source)
      else selected.delete(row.source)
      mark()
     }
    }
    const source=tr.insertCell()
    const inspect=node(source,'button',row.source)
    inspect.onclick=()=>{
     rows.querySelector('.bq-current')?.classList.remove('bq-current')
     tr.classList.add('bq-current')
     focus=entry
     displayDetails()
    }
    if(row.project?.name)node(source,'small',row.project.name)
    if(entry.change)node(tr.insertCell(),'span',t(transitions[entry.change]))
    showStatus(tr.insertCell(),row)
   }
   $('#batchNoMatches').hidden=!!slice.length
   $('#batchPager').hidden=visible.length<=perPage
   $('#batchPrev').disabled=start===0
   $('#batchNext').disabled=start+perPage>=visible.length
   $('#batchPosition').textContent=(start+1)+'–'+(start+slice.length)+' / '+visible.length
   displayDetails()
   mark()
   if(moveFocus)rows.querySelector('button')?.focus()
  }
  function refresh(){
   const term=query.trim().toLowerCase()
   visible=entries.filter(({row,change:delta,prior})=>
    (status==='all'||row.status===status)&&(change==='all'||delta===change)&&
    (!term||[row.source,row.project?.name,row.error?.message,prior?.error?.message].some(value=>value?.toLowerCase().includes(term))))
   eligible=current.folder?visible.filter(({row})=>row.status==='error').map(({row})=>row.source):[]
   $('#batchCount').textContent=visible.length+' / '+entries.length
   for(const button of left.querySelectorAll('[data-status]')){
    button.classList.toggle('on',button.dataset.status===status)
    button.setAttribute('aria-pressed',String(button.dataset.status===status))
   }
   csv.disabled=!visible.length
   showPage()
  }
  function filter(){
   query=search.value
   status=byStatus.value
   change=byChange.value
   start=0
   refresh()
  }
  search.oninput=byStatus.onchange=byChange.onchange=filter
  $('#batchQueueClear').onclick=()=>{
   search.value=''
   byStatus.value=byChange.value='all'
   filter()
  }
  $('#batchPrev').onclick=()=>{start-=perPage;showPage(true)}
  $('#batchNext').onclick=()=>{start+=perPage;showPage(true)}
  selectAll.onchange=()=>{
   for(const source of eligible){
    if(selectAll.checked)selected.add(source)
    else selected.delete(source)
   }
   mark()
  }
  $('#batchQueueDeselect').onclick=()=>{selected.clear();mark()}
  download.onclick=()=>{
   const selection=BatchSummary.selection(current.methods,[...selected])
   saveProjectFile(new Blob([JSON.stringify(selection,null,2)+'\n'],{type:'application/json'}),'retry-selection.json')
  }
  csv.onclick=()=>saveProjectFile(new Blob([BatchSummary.csv(visible)],{type:'text/csv;charset=utf-8'}),'batch-reports.csv')
  refresh()
 }
 return Object.assign(()=>{request++;renderQueue()},{
  startup:async()=>{
   try{await restore()}
   finally{document.documentElement.dataset.batchSession='ready'}
  }
 })
})()
