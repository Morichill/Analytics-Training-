// File access stays in the desktop process. The dialog only handles queue
// labels and the choices returned by the native file and folder pickers.
const batchTransferUI=(()=>{
 const api=window.studioBatch
 const exportTitle='Экспорт очередей|Export queues|导出队列'
 const importTitle='Импорт очередей|Import queues|导入队列'
 const inputTitle='Папка архивов|Archive folder|项目文件目录'
 const outputTitle='Куда сохранить отчёты|Report destination|报告保存位置'
 const labels={
  'queue-archive':'Архив повреждён или имеет неподдерживаемый формат.|The archive is damaged or unsupported.|归档已损坏或格式不受支持。',
  'queue-input':'Папка архивов не соответствует контрольным точкам. Проверьте путь.|The archive folder does not match the checkpoints. Check its location.|项目文件目录与检查点不匹配。请检查路径。'
 }
 function mount(host,book,onImported){
  if(!api)return
  host.innerHTML=`<dialog id="batchTransferDialog" aria-labelledby="batchTransferTitle">
   <h2 id="batchTransferTitle"></h2>
   <p id="batchTransferHelp" class="muted"></p>
   <p id="batchTransferStatus" role="status"></p>
   <p id="batchTransferError" role="alert"></p>
   <details id="batchTransferDiagnostic" hidden><summary>${t('Исходное сообщение|Original message|原始消息')}</summary><p></p></details>
   <div id="batchTransferRows"></div>
   <div class="bq-run-actions">
    <button id="batchTransferClose">${t('Закрыть|Close|关闭')}</button>
    <button id="batchTransferRead">${t('Выбрать архив очередей|Choose queue archive|选择队列归档')}</button>
    <button id="batchTransferApply" class="primary"></button>
   </div>
  </dialog>`
  const get=id=>host.querySelector('#batchTransfer'+id)
  const modal=get('Dialog'),apply=get('Apply'),choose=get('Read'),rows=get('Rows')
  let mode='export',busy=false,bindings=[]
  function append(parent,tag,text){
   const el=document.createElement(tag)
   el.textContent=text
   parent.append(el)
   return el
  }
  function selected(){
   return [...rows.querySelectorAll('input:checked')].map(box=>box.value)
  }
  function update(){
   for(const button of rows.querySelectorAll('button,input'))button.disabled=busy
   get('Close').disabled=choose.disabled=busy
   apply.disabled=busy||(mode==='export'?!selected().length:
    !bindings.length||bindings.some(binding=>!binding.input||!binding.parent))
  }
  async function operation(call,completed){
   if(busy)return
   busy=true
   get('Error').textContent=''
   get('Diagnostic').hidden=true
   get('Status').textContent=t('Проверка и копирование файлов…|Checking and copying files…|正在检查和复制文件…')
   update()
   try{
    const response=await call()
    get('Status').textContent=''
    if(response.failure)showError(response.failure)
    else if(!response.canceled)completed(response)
   }catch(error){get('Status').textContent='';showError(error)}
   finally{busy=false;update()}
  }
  function showError(error){
   get('Error').textContent=t(labels[error.code]||
    'Не удалось перенести очереди. Проверьте папки и файлы.|The queues could not be transferred. Check the folders and files.|无法传输队列。请检查目录与文件。')
   const detail=get('Diagnostic')
   detail.open=false
   detail.querySelector('p').textContent=error.message||''
   detail.hidden=!error.message
  }
  function showImport(queues){
   bindings=queues.map(()=>({}))
   rows.replaceChildren()
   for(const [index,queue] of queues.entries()){
    const item=append(rows,'section','')
    const count=queue.progress?' · '+queue.progress.completed+' / '+queue.progress.total:''
    append(item,'h3',(index+1)+'. '+queue.name+count)
    append(item,'p',queue.methods.map(method=>Object.hasOwn(projectMethods,method)?t(projectMethods[method]):method).join(' · '))
    const line=append(item,'div','')
    line.className='bq-run-folders'
    for(const [kind,title] of [['input',inputTitle],['parent',outputTitle]]){
     const button=append(line,'button',t(title)),name=append(line,'span',t('Не выбрана|Not selected|未选择'))
     button.id='batchTransfer-'+kind+'-'+index
     name.id=button.id+'-path'
     button.onclick=()=>operation(()=>api.importChoose(index,kind,t(title)),result=>{
      name.textContent=bindings[index][kind]=result.path
     })
    }
   }
  }
  function showExport(){
   for(const queue of book().queues){
    const row=append(rows,'label','')
    const box=append(row,'input','')
    box.type='checkbox'
    box.checked=true
    box.value=queue.id
    box.onchange=update
    const caption=append(row,'span',queue.name+' · '+queue.output)
    caption.title=queue.output
   }
  }
  choose.onclick=()=>operation(()=>api.importPreview(t(importTitle)),result=>showImport(result.queues))
  apply.onclick=()=>{
   if(mode==='export'){
    operation(()=>api.exportQueues(selected(),t(exportTitle)),result=>{
     get('Status').textContent=t('Экспортировано очередей|Queues exported|已导出队列')+' '+result.result.exported
    })
   }else{
    operation(()=>api.importApply(),result=>{
     modal.close()
     onImported(result)
    })
   }
  }
  modal.oncancel=event=>{if(busy)event.preventDefault()}
  get('Close').onclick=()=>modal.close()
  return choice=>{
   mode=choice
   bindings=[]
   rows.replaceChildren()
   get('Status').textContent=get('Error').textContent=''
   get('Diagnostic').hidden=true
   get('Title').textContent=t(mode==='export'?exportTitle:importTitle)
   get('Help').textContent=t(mode==='export'?
    'Выберите папочные очереди. Архив содержит сводки, отчёты и контрольные точки. Исходные .asproj скопируйте отдельно.|Select folder queues. The package includes summaries, reports and checkpoints. Copy the original .asproj files separately.|请选择文件夹队列。归档包含汇总、报告和检查点。请单独复制原始 .asproj 文件。':
    'Для каждой очереди выберите исходные архивы и место для новой папки отчётов.|For each queue choose its archive folder and a location for its new reports.|请为每个队列选择项目文件目录和新报告目录的保存位置。')
   choose.hidden=mode==='export'
   apply.textContent=t(mode==='export'?exportTitle:importTitle)
   if(mode==='export')showExport()
   update()
   modal.showModal()
   if(mode==='import')choose.focus()
  }
 }
 return {mount,exportTitle,importTitle}
})()
