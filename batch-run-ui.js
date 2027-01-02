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
  'no-continuation':'В этой папке нет сохранённого пересчёта.|No saved run in this folder.|此目录没有已保存的重算。',
  'resume-required':'В папке уже есть сохранённый пересчёт. Закройте окно и выберите «Возобновить пересчёт».|This folder already has a saved run. Close this dialog and choose Resume retry.|此目录已有保存的重算。请关闭对话框并选择继续重算。',
  'stopped-before-start':'Остановлено до получения доступа к папке. Проверьте предпросмотр перед новым запуском.|Stopped before accessing the folder. Preview again before starting.|尚未访问目录，任务已停止。请重新预览后再启动。',
  'worker-exited':'Пересчёт прерван. Проверьте папку отчётов и постройте предпросмотр заново.|The run stopped. Check the report folder and preview again.|重算已中断。请检查报告目录并重新预览。'
 }
 const resultLabels={
  match:'Совпало|Matched|一致',
  needs_review:'На проверку|Review|待复核',
  error:'Ошибка|Error|错误'
 }
 const buttonText='Настроить пересчёт|Set up retry|设置重算'

 function mount(host,summary,selection,onResult,onRegistry){
  if(!api)return
  host.innerHTML=`<button class="primary" id="batchRunOpen" disabled>${t(buttonText)}</button>
   <button id="batchRunResumeOpen">${t('Возобновить пересчёт|Resume retry|继续重算')}</button>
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
     <button id="batchRunStop" hidden>${t('Остановить после архива|Stop after current archive|完成当前文件后停止')}</button>
     <button id="batchRunPreview">${t('Предпросмотр|Preview|预览')}</button>
     <button class="primary" id="batchRunStart">${t('Пересчитать|Retry now|开始重算')}</button>
    </div>
   </dialog>`
  const get=id=>host.querySelector('#batchRun'+id)
  const modal=get('Dialog'),open=get('Open'),plan=get('Plan'),items=get('Items'),bar=get('Bar')
  const previewButton=get('Preview'),start=get('Start'),close=get('Close'),stop=get('Stop')
  const resumeOpen=get('ResumeOpen')
  const rows=new Map()
  let approved=false,busy=false,executing=false,stopping=false,resuming=false
  let pending,unsubscribe,lastPhase

  function update(){
   for(const kind of ['Input','Output']){
    get(kind).disabled=busy
    get(kind+'Path').textContent=paths[kind]||t('Не выбрана|Not selected|未选择')
   }
   close.disabled=busy
   previewButton.disabled=busy||!paths.Input||!paths.Output
   start.disabled=busy||!approved
   stop.hidden=!executing
   stop.disabled=stopping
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
   const label=stopping&&event.phase!=='saving'?
    'Остановка после текущего архива|Stopping after the current archive|当前文件处理完成后停止':phaseLabels[event.phase]
   if(lastPhase!==label){
    get('Phase').textContent=t(label)
    lastPhase=label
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
   if(preview.continuation){
    const {sources,completed}=preview.continuation
    pending=sources
    get('Selection').textContent=t('Уже обработано|Already processed|已处理')+' '+completed+' / '+sources.length
   }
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
    if(response.registry)onRegistry(response.registry)
    if(response.failure)showFailure(response.failure)
    else completed(response)
   }catch(error){showFailure({message:error.message})}
   finally{busy=false;update()}
  }
  for(const kind of ['Input','Output'])get(kind).onclick=()=>operation(
   ()=>api.choose(kind.toLowerCase(),get(kind).textContent),
   response=>{
    if(response.canceled)return
    restorePaths(response)
    clearPlan()
   }
  )
  function showDialog(resume){
   resuming=resume
   pending=resume?[]:[...selection]
   get('Title').textContent=resume?t('Возобновление пересчёта|Resume a saved retry|继续已保存的重算'):
    t('Выборочный пересчёт|Retry selected archives|重算所选文件')
   start.textContent=resume?t('Возобновить|Resume|继续'):t('Пересчитать|Retry now|开始重算')
   get('Selection').textContent=resume?t('Предпросмотр покажет, какие архивы остались в сохранённой очереди.|Preview shows the remaining archives in the saved run.|预览将显示保存队列中尚未处理的文件。'):
    t('Выбрано архивов|Selected archives|已选文件')+' '+pending.length
   clearPlan()
   update()
   unsubscribe=api.onProgress(renderProgress)
   modal.showModal()
   const target=paths.Input&&paths.Output?previewButton:get(!paths.Input?'Input':'Output')
   target.focus()
  }
  open.onclick=()=>showDialog(false)
  resumeOpen.onclick=()=>showDialog(true)
  close.onclick=()=>modal.close()
  modal.oncancel=event=>{if(busy)event.preventDefault()}
  modal.onclose=()=>{
   unsubscribe?.()
   unsubscribe=undefined
   if(open.isConnected)(resuming?resumeOpen:open).focus()
  }
  previewButton.onclick=async()=>{
   clearPlan()
   await operation(async()=>{
    const canonical=BatchSummary.summary(summary.projects,summary.methods,summary.appVersion)
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical)))
    const summaryHash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
    return api.preview({methods:summary.methods,sources:pending,summaryHash,resume:resuming})
   },({preview})=>renderPreview(preview))
   if(approved)start.focus()
  }
  start.onclick=async()=>{
   approved=false
   executing=true
   stopping=false
   renderProgress({phase:'checking'})
   const operationDone=operation(()=>api.start(),({result})=>{
    modal.close()
    onResult(BatchSummary.parse(JSON.stringify(result.summary)),result)
   })
   stop.focus()
   await operationDone
   executing=false
   stopping=false
   update()
  }
  stop.onclick=async()=>{
   stopping=true
   update()
   get('Phase').textContent=t('Остановка после текущего архива|Stopping after the current archive|当前文件处理完成后停止')
   try{await api.stop()}
   catch(error){showFailure({message:error.message})}
  }
  return count=>{open.disabled=!count}
 }
 function restorePaths({paths:saved,inputMissing}){
  if(!saved)return
  paths.Input=inputMissing?undefined:saved.input
  paths.Output=saved.output
 }
 return {available:!!api,mount,restorePaths}
})()
