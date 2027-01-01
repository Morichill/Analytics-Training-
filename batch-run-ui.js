// The browser edition has no desktop bridge. It keeps the file viewer and export.
const batchRunPanel=(()=>{
 const api=window.studioBatch
 const paths={}
 const phaseLabels={
  waiting:'Ожидание другого запуска|Waiting for another run|正在等待另一项任务',
  checking:'Проверка архивов и отчётов|Checking archives and reports|正在检查文件和报告',
  running:'Пересчёт выбранных архивов|Recalculating selected archives|正在重算所选文件',
  saving:'Сохранение сводки|Saving summary|正在保存汇总'
 }
 const failures={
  'summary-mismatch':'Выберите папку отчётов с открытой сводкой. Если её уже обновили, откройте новый summary.json.|Choose the report folder for the open summary. If it changed, open the latest summary.json.|请选择与当前汇总对应的报告目录。若已更新，请打开最新的 summary.json。',
  'preview-changed':'После предпросмотра изменился архив или очередь. Проверьте файлы и обновите предпросмотр.|An archive or the queue changed. Check the files and preview again.|文件或队列在预览后发生变化。请检查文件并重新预览。',
  'worker-exited':'Пересчёт прерван. Проверьте папку отчётов и постройте предпросмотр заново.|The run stopped. Check the report folder and preview again.|重算已中断。请检查报告目录并重新预览。'
 }
 const resultLabels={
  match:'Совпало|Matched|一致',
  needs_review:'На проверку|Review|待复核',
  error:'Ошибка|Error|错误'
 }
 const buttonText='Настроить пересчёт|Set up retry|设置重算'

 function mount(host,summary,selection,onResult){
  if(!api)return
  host.innerHTML=`<button class="primary" id="batchRunOpen" disabled>${t(buttonText)}</button>
   <dialog id="batchRunDialog" aria-labelledby="batchRunTitle">
    <h2 id="batchRunTitle">${t('Выборочный пересчёт|Retry selected archives|重算所选文件')}</h2>
    <p id="batchRunSelection"></p>
    <div class="bq-run-folders">
     <button id="batchRunInput">${t('Папка архивов|Archive folder|项目文件目录')}</button><span id="batchRunInputPath"></span>
     <button id="batchRunOutput">${t('Папка отчётов|Report folder|报告目录')}</button><span id="batchRunOutputPath"></span>
    </div>
    <p class="muted">${t('Выберите исходное дерево .asproj и каталог со сводкой и batch-state. Предпросмотр проверяет файлы без записи отчётов.|Choose the .asproj tree and the folder containing the summary and batch-state. Preview checks files without writing reports.|选择 .asproj 项目文件所在目录，以及包含汇总和 batch-state 的报告目录。预览只检查文件，不写入报告。')}</p>
    <div id="batchRunProgress" hidden>
     <p id="batchRunPhase" role="status"></p>
     <progress id="batchRunBar" aria-labelledby="batchRunPhase"></progress>
     <p id="batchRunCount"></p>
     <p id="batchRunActive"></p>
    </div>
    <p id="batchRunError" role="alert"></p>
    <details id="batchRunDiagnostic" hidden><summary>${t('Исходное сообщение|Original message|原始消息')}</summary><p></p></details>
    <div id="batchRunPlan" hidden>
     <h3 id="batchRunTotals"></h3>
     <ul id="batchRunItems" aria-labelledby="batchRunTotals"></ul>
    </div>
    <div class="bq-run-actions">
     <button id="batchRunClose">${t('Закрыть|Close|关闭')}</button>
     <button id="batchRunPreview">${t('Предпросмотр|Preview|预览')}</button>
     <button class="primary" id="batchRunStart">${t('Пересчитать|Retry now|开始重算')}</button>
    </div>
   </dialog>`
  const get=id=>host.querySelector('#batchRun'+id)
  const modal=get('Dialog'),open=get('Open'),plan=get('Plan'),items=get('Items'),bar=get('Bar')
  const previewButton=get('Preview'),start=get('Start'),close=get('Close')
  const rows=new Map()
  let approved=false,busy=false,pending,unsubscribe,lastPhase

  function update(){
   for(const kind of ['Input','Output']){
    get(kind).disabled=busy
    get(kind+'Path').textContent=paths[kind]||t('Не выбрана|Not selected|未选择')
   }
   close.disabled=busy
   previewButton.disabled=busy||!paths.Input||!paths.Output
   start.disabled=busy||!approved
  }
  function clearPlan(){
   approved=false
   rows.clear()
   items.replaceChildren()
   plan.hidden=true
   get('Progress').hidden=true
   lastPhase=undefined
   get('Error').textContent=''
   get('Diagnostic').hidden=true
   get('Diagnostic').open=false
  }
  function showFailure(error){
   const label=failures[error.code]||
    'Не удалось выполнить операцию. Проверьте папки и файлы.|The operation failed. Check the folders and files.|操作失败。请检查目录和文件。'
   get('Error').textContent=t(label)
   get('Diagnostic').querySelector('p').textContent=error.message||''
   get('Diagnostic').hidden=!error.message
  }
  function renderProgress(event){
   get('Progress').hidden=false
   if(lastPhase!==event.phase){
    get('Phase').textContent=t(phaseLabels[event.phase])
    lastPhase=event.phase
   }
   if(event.total>0){
    bar.max=event.total
    bar.value=event.completed
    get('Count').textContent=event.completed+' / '+event.total
   }else{
    bar.removeAttribute('value')
    get('Count').textContent=''
   }
   get('Active').textContent=event.source||''
   if(event.source&&event.status){
    const row=rows.get(event.source)
    if(row)row.textContent=t(resultLabels[event.status])
   }
   // Saving starts after the last result has been committed.
   if(event.phase==='saving'){bar.max=1;bar.value=1}
  }
  function renderPreview(preview){
   const {retry,keep}=preview.totals
   get('Totals').textContent=t('К пересчёту|To retry|待重算')+' '+retry+' · '+t('Сохранить|Keep|保留')+' '+keep
   const chosen=new Set(pending)
   for(const project of preview.projects){
    if(!chosen.has(project.source))continue
    const li=document.createElement('li')
    const source=document.createElement('span')
    const label=document.createElement('strong')
    source.textContent=project.source
    label.textContent=project.action==='retry'?t('Пересчитать|Retry|重算'):t('Восстановить готовый|Reuse completed|恢复已有结果')
    li.append(source,label)
    items.append(li)
    rows.set(project.source,label)
   }
   get('Progress').hidden=true
   lastPhase=undefined
   plan.hidden=false
   approved=true
  }
  async function operation(call,completed){
   busy=true
   update()
   try{
    const response=await call()
    if(response.failure)showFailure(response.failure)
    else completed(response)
   }catch(error){showFailure({message:error.message})}
   finally{busy=false;update()}
  }
  for(const kind of ['Input','Output'])get(kind).onclick=()=>operation(
   ()=>api.choose(kind.toLowerCase(),get(kind).textContent),
   response=>{
    if(response.canceled)return
    paths[kind]=response.path
    clearPlan()
   }
  )
  open.onclick=()=>{
   pending=[...selection]
   get('Selection').textContent=t('Выбрано архивов|Selected archives|已选文件')+' '+pending.length
   clearPlan()
   update()
   unsubscribe=api.onProgress(renderProgress)
   modal.showModal()
   const target=paths.Input&&paths.Output?previewButton:get(!paths.Input?'Input':'Output')
   target.focus()
  }
  close.onclick=()=>modal.close()
  modal.oncancel=event=>{if(busy)event.preventDefault()}
  modal.onclose=()=>{
   unsubscribe?.()
   unsubscribe=undefined
   if(open.isConnected)open.focus()
  }
  previewButton.onclick=async()=>{
   clearPlan()
   await operation(async()=>{
    const canonical=BatchSummary.summary(summary.projects,summary.methods,summary.appVersion)
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical)))
    const summaryHash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
    return api.preview({methods:summary.methods,sources:pending,summaryHash})
   },({preview})=>renderPreview(preview))
   if(approved)start.focus()
  }
  start.onclick=()=>{
   approved=false
   renderProgress({phase:'checking'})
   operation(()=>api.start(),({result})=>{
    modal.close()
    onResult(BatchSummary.parse(JSON.stringify(result.summary)))
   })
  }
  return count=>{open.disabled=!count}
 }
 return {available:!!api,mount}
})()
