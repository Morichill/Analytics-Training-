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
function projectFileError(error){
 if(!error.file)return ''
 const label={
  missing_original:'Файл отсутствует или записан не полностью|File is missing or incomplete|文件缺失或不完整',
  invalid_original_size:'Размер файла не совпадает|File size mismatch|文件大小不匹配',
  invalid_original_digest:'Контрольная сумма файла не совпадает|File checksum mismatch|文件校验和不匹配'
 }[error.code]
 const {name,source,size}=error.file
 return t(label)+' · '+name+' · '+source+' · '+t('Ожидалось|Expected|预期')+' '+size+' B'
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
async function readHistoryRun(run){
 return {id:run.id,run,report:await SampleProject.readReport(run,await ProjectStore.file(run.hash))}
}
async function readReferenceOutputs(saved){
 const file=saved.outputFile??(saved.run?.outputs?await ProjectStore.file(saved.run.outputs.hash):null)
 if(saved.run?.outputs&&!file)throw Error('missing output snapshot')
 return {...saved,outputs:await ProjectReference.read(file)}
}
const toleranceStates={
 within:'В допуске|Within tolerance|在容差内',exceeded:'Сверх допуска|Tolerance exceeded|超出容差',
 structural:'Изменилась структура|Structure changed|结构已更改',categorical:'Изменились текстовые значения|Text values changed|文本值已更改',
 unavailable:'Нет снимка для сверки|Output snapshot unavailable|缺少对比快照'
}
const formatRange=(min,max,unit)=>(min===null?'(−∞':'['+min)+', '+(max===null?'∞':max)+') '+unit
const rangeDirectionLabels={
 up:'Вверх от эталона|Above reference|高于基准',
 down:'Вниз от эталона|Below reference|低于基准'
}
function rangeLimitFields(direction){
 const prefix=direction==='up'?'projectRangeUp':'projectRangeDown'
 return '<fieldset class="rangeLimits"><legend>'+t(rangeDirectionLabels[direction])+'</legend>'+
  '<label class="stacked">'+t('Абсолютный допуск|Absolute tolerance|绝对容差')+
  '<input id="'+prefix+'Absolute" type="number" step="any" min="0" max="1e12" required></label>'+
  '<label class="stacked">'+t('Относительный допуск, %|Relative tolerance, %|相对容差，%')+
  '<input id="'+prefix+'Relative" type="number" step="any" min="0" max="1e12" required></label></fieldset>'
}
function toleranceVerdict(check){
 return t(toleranceStates[check.state])+(check.checked===undefined?'':' · '+check.exceeded+' / '+check.checked)
}
const referenceLabel='Эталонный запуск|Reference run|基准运行'
const referenceReadError='Эталонный отчёт не прочитан.|The reference report could not be read.|无法读取基准报告。'
function appendReplay(container,entry,getReference){
 const note=document.createElement('p')
 note.className='project-replay-status'
 note.setAttribute('role','status')
 if(!entry.recipe){
  note.dataset.state='legacy'
  note.textContent=t('Для повторного расчёта сохраните результат из инструмента в этой версии.|To recalculate, save a new result from the analysis tool in this version.|如需重新计算，请使用此版本的分析工具重新保存结果。')
  container.append(note)
  return
 }
 const referenceNote=document.createElement('p');referenceNote.className='project-card-reference'
 referenceNote.setAttribute('role','status');referenceNote.hidden=true
 const button=document.createElement('button')
 button.type='button';button.className='project-replay'
 button.textContent=t('Повторить расчёт|Recalculate|重新计算')
 button.onclick=async()=>{
  button.disabled=true
  const {reference,profile}=getReference()
  let output
  referenceNote.hidden=true
  note.dataset.state='running'
  note.textContent=t('Расчёт…|Calculating…|正在计算…')
  try{
   const result=await ProjectReplay.check(entry,ProjectStore.file,(_,computed)=>{output=computed})
   note.dataset.state=result.state
   note.dataset.rows=result.rows??''
   note.dataset.delta=result.maxDelta??''
   note.dataset.cells=result.cells??''
   if(result.state==='match')note.textContent=t('Результат совпал. Проверено строк|Result matched. Rows checked|结果一致。核对行数')+' · '+result.rows+
    (result.cells?' · '+t('Каналы карты|Map channels|能量角度图通道')+' '+result.cells:'')+' · Δmax '+result.maxDelta.toExponential(2)
   else if(result.state==='shape')note.textContent=t('Изменилась структура результата.|Result structure changed.|结果结构已更改。')+' '+entry.rows.length+' → '+result.rows
   else if(result.state==='different')note.textContent=t('Первое расхождение|First difference|首个差异')+' · '+replayDifference(result.first)
   else note.textContent=t(replayReasons[result.reason])
   if(reference){
    referenceNote.hidden=false
    referenceNote.dataset.referenceId=reference.id
    try{
     const saved=await readHistoryRun(reference)
     const before=saved.report.results.find(row=>row.id===entry.id)
     const snapshots=await readReferenceOutputs(saved)
     const numeric=ProjectReference.compareOutput(snapshots.outputs.get(entry.id),output,ProjectReference.tolerance(profile,entry.method),entry.method)
     referenceNote.dataset.toleranceState=numeric.state
     const resultRow=ProjectReplay.entryResult(entry,result)
     const {state,fields}=ProjectHistory.compareEntry(before,resultRow)
     referenceNote.dataset.state=state
     referenceNote.textContent=t(referenceLabel)+' · '+(state==='added'?
      t('Карточка добавлена после эталона.|Card added since the reference run.|此卡片是在基准运行后添加的。'):
      t(comparisonStates[state])+(fields.length?' · '+fields.map(field=>t(comparisonFields[field])).join(', '):''))+' · '+toleranceVerdict(numeric)
    }catch{
     referenceNote.dataset.state='error';referenceNote.textContent=t(referenceReadError)
    }
   }
  }finally{button.disabled=false}
 }
 container.append(button,note,referenceNote)
}
const replayStates={
 match:'Совпало|Matched|一致',
 different:'Расхождения|Differences|差异',
 shape:'Изменилась структура|Structure changed|结构已更改',
 error:'Ошибка расчёта|Calculation error|计算错误',
 legacy:'Нет параметров пересчёта|No saved calculation settings|无已存计算参数'
}
const replayReasons={
 missing_source:'Исходный файл отсутствует.|The original file is missing.|缺少原始文件。',
 missing_map:'Сохранённая карта RBS отсутствует.|The saved RBS map is missing.|缺少已保存的 RBS 图。',
 invalid_map:'Сохранённая карта RBS повреждена.|The saved RBS map is invalid.|已保存的 RBS 图无效。',
 calculation_failed:'Пересчёт не выполнен. Проверьте исходник и параметры.|Recalculation failed. Check the original file and settings.|重新计算失败。请检查原始文件和参数。'
}
function replayDifference({area,line,column,saved,computed,delta}){
 const scope=area==='map'?'RBS · ':''
 return scope+'#'+line+' · '+column+' · '+(saved??'∅')+' → '+(computed??'∅')+
  (delta===null?'':' · Δ '+delta.toExponential(2))
}
const comparisonStates={
 same:'Без изменений|Unchanged|无变化',changed:'Изменились|Changed|已更改',
 added:'Добавлены|Added|已添加',removed:'Отсутствуют в новом запуске|Missing in later run|后一次运行缺少'
}
const comparisonFields={
 method:'метод|method|方法',source:'источник|source|来源',appVersion:'версия записи|saved version|保存版本',
 savedAt:'дата записи|date saved|保存日期',state:'статус|status|状态',reason:'причина|reason|原因',
 savedRows:'сохранённые строки|saved rows|已保存行',rows:'вычисленные строки|computed rows|计算行',
 checkedRows:'проверенные строки|checked rows|已检查行',cells:'каналы RBS|RBS channels|RBS 通道',
 differences:'число отличий|difference count|差异数量',maxDelta:'максимальное расхождение|maximum difference|最大差值',
 shape:'структура|structure|结构',samples:'значения в примерах|sample values|示例值'
}
function projectSearchTerms(value){
 return value.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean)
}

function projectAudit(root,onSaved){
 const byId=id=>root.querySelector('#'+id)
 const run=byId('projectReplayAll'),download=byId('projectReplayDownload')
 const status=byId('projectBatchStatus'),wrap=byId('projectBatchReport')
 const filters=byId('projectBatchFilters'),rowFilter=byId('projectBatchFilter')
 const search=byId('projectBatchSearch'),resetFilters=byId('projectBatchClear'),count=byId('projectBatchCount')
 function filterReport(){
  const state=rowFilter.value,terms=projectSearchTerms(search.value)
  const rows=wrap.querySelectorAll('tbody tr')
  let shown=0
  for(const row of rows){
   const selected=state==='attention'?row.dataset.state!=='match':state==='all'||row.dataset.state===state
   row.hidden=!selected||!terms.every(term=>row.dataset.search.includes(term))
   if(!row.hidden)shown++
  }
  wrap.scrollTop=0
  wrap.hidden=shown===0
  count.textContent=(shown?t('Показано|Showing|显示'):t('Нет совпадений|No results|无匹配结果'))+' '+shown+' / '+rows.length
  resetFilters.disabled=state==='all'&&!search.value
 }
 rowFilter.onchange=filterReport
 search.oninput=filterReport
 search.onkeydown=event=>{
  if(event.key!=='Escape'||event.isComposing||!search.value)return
  event.preventDefault()
  search.value=''
  filterReport()
 }
 resetFilters.onclick=()=>{
  rowFilter.value='all'
  search.value=''
  filterReport()
  search.focus()
 }
 const panel=byId('projectHistory'),selected=byId('projectHistorySelect'),baseline=byId('projectHistoryBaseline')
 const compare=byId('projectCompare'),compareDownload=byId('projectCompareDownload')
 const compareCsv=byId('projectCompareCsv'),compareCsvStatus=byId('projectCompareCsvStatus')
 const csvFilters=byId('projectCsvFilters'),csvMethod=byId('projectCsvMethod')
 const csvColumn=byId('projectCsvColumn'),csvDirection=byId('projectCsvDirection'),csvSort=byId('projectCsvSort')
 const csvMinAbs=byId('projectCsvMinAbs'),csvMinRatio=byId('projectCsvMinRatio')
 const csvMaxAbs=byId('projectCsvMaxAbs'),csvMaxRatio=byId('projectCsvMaxRatio')
 const csvThresholds={minAbs:csvMinAbs,maxAbs:csvMaxAbs,minRatio:csvMinRatio,maxRatio:csvMaxRatio}
 const csvSave=byId('projectCsvSave'),csvPreset=byId('projectCsvPreset')
 const csvExchange=byId('projectCsvExchange'),csvPresetExport=byId('projectCsvPresetExport')
 const csvPresetInput=byId('projectCsvPresetInput'),csvExchangeStatus=byId('projectCsvExchangeStatus')
 const csvPresetName=byId('projectCsvPresetName'),csvCreatePreset=byId('projectCsvCreatePreset')
 const csvRenamePreset=byId('projectCsvRenamePreset'),csvDuplicatePreset=byId('projectCsvDuplicatePreset'),csvDeletePreset=byId('projectCsvDeletePreset')
 const csvPreviewCount=byId('projectCsvPreviewCount'),csvPreviewRows=byId('projectCsvPreviewRows')
 const csvPreviewTable=byId('projectCsvPreviewTable'),csvPager=byId('projectCsvPager')
 const csvPage=byId('projectCsvPage'),csvPageCount=byId('projectCsvPageCount')
 const csvPageButtons=[...csvPager.querySelectorAll('button')]
 let csvColumnsByMethod=new Map(),csvPair,csvRanking,currentCsvPage=1,pageCount=0
 const compareStatus=byId('projectCompareStatus'),compareWrap=byId('projectComparison')
 const reference=byId('projectReferenceSelect'),referenceStatus=byId('projectReferenceStatus')
 const tolerancePanel=byId('projectReferenceTolerances'),method=byId('projectToleranceMethod')
 const absolute=byId('projectToleranceAbsolute'),relative=byId('projectToleranceRelative')
 const column=byId('projectToleranceColumn'),unit=byId('projectToleranceUnit')
 const inheritance=byId('projectToleranceInheritance')
 let inputUnit=''
 const toleranceForm=byId('projectToleranceForm'),toleranceStatus=byId('projectToleranceStatus')
 const toleranceReset=byId('projectToleranceReset'),toleranceSave=byId('projectToleranceSave')
 const toleranceWrap=byId('projectReferenceToleranceReport')
 const templateExport=byId('projectTemplateExport'),templateInput=byId('projectTemplateInput')
 const templateApply=byId('projectTemplateApply'),templateStatus=byId('projectTemplateStatus')
 const templateUndo=byId('projectTemplateUndo')
 const templateScope=byId('projectTemplateScope'),templateMode=byId('projectTemplateMode')
 const templateChecks=byId('projectTemplateChecks'),templateHint=byId('projectTemplateHint')
 const templatePreview=byId('projectTemplatePreview'),templateResult=byId('projectTemplateResult')
 const templateResultRows=byId('projectTemplateResultRows')
 let templateRead=0,pendingTemplate,proposedTemplate,templateChanges=[],previewChanges=[]
 const rangePanel=byId('projectToleranceRanges'),rangeForm=byId('projectRangeForm')
 const rangePick=byId('projectRangePick'),rangeUnit=byId('projectRangeUnit'),rangeLimitUnit=byId('projectRangeLimitUnit')
 const rangeMin=byId('projectRangeMin'),rangeMax=byId('projectRangeMax')
 const rangeLimits={
  up:{absolute:byId('projectRangeUpAbsolute'),relativePercent:byId('projectRangeUpRelative')},
  down:{absolute:byId('projectRangeDownAbsolute'),relativePercent:byId('projectRangeDownRelative')}
 }
 const rangeSave=byId('projectRangeSave'),rangeDelete=byId('projectRangeDelete'),rangeStatus=byId('projectRangeStatus')
 let previousRangeUnit='',previousRangeLimitUnit=''
 let report,comparison,runs=[],project,settingReference=false,generation=0,viewId=0,compareId=0

 function clearComparison(){
  compareId++
  csvFilters.hidden=true;csvFilters.disabled=false;csvColumnsByMethod.clear();csvPair=csvRanking=undefined
  csvPreviewCount.textContent='';delete csvPreviewCount.dataset.total
  csvPreviewRows.replaceChildren();csvPreviewTable.hidden=csvPager.hidden=true
  comparison=null;compareDownload.disabled=compareCsv.disabled=csvSave.disabled=csvCreatePreset.disabled=true;compareWrap.replaceChildren();compareWrap.hidden=true
  toleranceWrap.replaceChildren();toleranceWrap.hidden=true
  compareStatus.textContent='';compareStatus.dataset.state='';compareStatus.dataset.mode='';compareCsvStatus.textContent='';compareCsvStatus.dataset.state=''
 }
 function options(current,latest){
  project=current
  runs=SampleProject.runs(project??{}).slice().reverse()
  const labels=runs.map((r,i)=>new Option('#'+(runs.length-i)+' · '+new Date(r.completedAt).toLocaleString(document.documentElement.lang)+' · v'+r.appVersion,r.id))
  selected.replaceChildren(...labels)
  baseline.replaceChildren(...labels.map(option=>option.cloneNode(true)))
  reference.replaceChildren(new Option(t('Без эталона|No reference|无基准'),''),...labels.map(option=>option.cloneNode(true)))
  selected.value=latest??runs[0]?.id??''
  baseline.value=runs.find(r=>r.id!==selected.value)?.id??''
  panel.hidden=!runs.length
  tolerancePanel.hidden=!project
  csvExchange.hidden=!project
  csvExchangeStatus.textContent='';csvExchangeStatus.dataset.state=''
  showTolerance();showReference()
  updateControls()
 }
 function showReference(state='ready'){
  reference.value=project?.referenceRunId??''
  referenceStatus.dataset.state=state
  referenceStatus.dataset.referenceId=reference.value
  referenceStatus.textContent=runs.length?t(referenceLabel)+' · '+reference.selectedOptions[0].textContent:''
  if(state==='error')referenceStatus.textContent+=' · '+t('Выбор не сохранён.|Selection could not be saved.|无法保存选择。')
 }
 reference.onchange=async()=>{
  if(!project||settingReference||run.hasAttribute('aria-busy'))return
  const id=project.id,target=reference.value,ticket=generation
  settingReference=true;run.disabled=true;updateControls()
  try{
   const updated=await ProjectStore.setReference(id,target)
   if(!root.isConnected||ticket!==generation)return
   project=updated;onSaved(updated);showReference('saved')
  }catch{
   if(root.isConnected&&ticket===generation)showReference('error')
  }finally{
   if(root.isConnected&&ticket===generation){
    settingReference=false;run.disabled=!project?.results.length;updateControls()
   }
  }
 }
 const showTolerance=()=>{
  const methodKey=method.value,available=ProjectUnits.columns(methodKey),selectedColumn=column.value
  column.replaceChildren(new Option(t('Вся методика|Method default|方法默认值'),''),...available.map(spec=>
   new Option(spec.id+' ('+spec.unit+')',spec.id)))
  if(available.some(spec=>spec.id===selectedColumn))column.value=selectedColumn
  const spec=ProjectUnits.descriptor(methodKey,column.value)
  const limits=ProjectReference.tolerance(project?.referenceTolerances,methodKey)
  const override=spec&&limits.columns?.[spec.id]
  const current=override??limits
  unit.replaceChildren(...(spec?ProjectUnits.options(spec.unit).map(name=>new Option(name,name)):[]))
  unit.value=override?.unit??spec?.unit??''
  inputUnit=unit.value
  absolute.value=current.absolute;relative.value=current.relativePercent
  inheritance.textContent=spec?(override?t('Собственный допуск столбца|Column override|列专用容差'):
   t('Применяется общий допуск методики|Inherits the method default|沿用方法默认容差')):''
  showRanges()
  showToleranceStatus('')
 }
 function showToleranceStatus(state){
  toleranceStatus.dataset.state=state
  toleranceStatus.textContent=state==='saved'?t('Допуск сохранён.|Tolerance saved.|容差已保存。'):state==='error'?
   t('Допуск не сохранён.|Tolerance could not be saved.|无法保存容差。'):''
 }
 function edits(){
  return ProjectReference.tolerance(project?.referenceTolerances,method.value).ranges?.[column.value]??[]
 }
 function showRanges(){
  const spec=ProjectUnits.descriptor(method.value,column.value)
  rangePanel.hidden=!project||!spec
  rangePick.replaceChildren(new Option(t('Новый диапазон|New range|新的范围'),''),...edits().map((rule,i)=>
   new Option(formatRange(rule.min,rule.max,rule.rangeUnit),i)))
  showRangeFields()
 }
 function showRangeFields(){
  const spec=ProjectUnits.descriptor(method.value,column.value)
  if(!spec)return
  const rule=rangePick.value===''?null:edits()[+rangePick.value]
  const limits=ProjectReference.tolerance(project?.referenceTolerances,method.value)
  const inherited=limits.columns?.[column.value]??limits
  const options=ProjectUnits.options(spec.unit)
  rangeUnit.replaceChildren(...options.map(name=>new Option(name,name)))
  rangeLimitUnit.replaceChildren(...options.map(name=>new Option(name,name)))
  rangeUnit.value=rule?.rangeUnit??spec.unit
  rangeLimitUnit.value=rule?.unit??inherited.unit??spec.unit
  previousRangeUnit=rangeUnit.value;previousRangeLimitUnit=rangeLimitUnit.value
  rangeMin.value=rule?.min??'';rangeMax.value=rule?.max??''
  for(const [direction,fields] of Object.entries(rangeLimits)){
   const value=rule?.[direction]??rule??inherited
   fields.absolute.value=value.absolute
   fields.relativePercent.value=value.relativePercent
  }
  showRangeStatus('')
 }
 function showRangeStatus(state){
  rangeStatus.dataset.state=state
  rangeStatus.textContent=state==='saved'?t('Диапазоны сохранены.|Ranges saved.|已保存范围。'):state==='invalid'?
   t('Нижняя граница должна быть меньше верхней. Диапазоны не должны пересекаться.|The lower bound must be smaller than the upper bound. Ranges must be disjoint.|下限须小于上限，各范围须互不重叠。'):
   state==='error'?t('Диапазоны не сохранены.|Ranges could not be saved.|无法保存范围。'):''
 }
 function reexpress(fields,from,to){
  const ratio=ProjectUnits.scale(from,to)
  if(ratio===null)return
  for(const field of fields)if(Number.isFinite(field.valueAsNumber))field.value=field.valueAsNumber*ratio
 }
 rangePick.onchange=()=>{showRangeFields();updateControls()}
 rangeUnit.onchange=()=>{reexpress([rangeMin,rangeMax],previousRangeUnit,rangeUnit.value);previousRangeUnit=rangeUnit.value;showRangeStatus('')}
 rangeLimitUnit.onchange=()=>{
  reexpress([rangeLimits.up.absolute,rangeLimits.down.absolute],previousRangeLimitUnit,rangeLimitUnit.value)
  previousRangeLimitUnit=rangeLimitUnit.value;showRangeStatus('')
 }
 rangeForm.onsubmit=event=>{
  event.preventDefault()
  const rule={min:rangeMin.value===''?null:rangeMin.valueAsNumber,max:rangeMax.value===''?null:rangeMax.valueAsNumber,
   rangeUnit:rangeUnit.value,unit:rangeLimitUnit.value}
  for(const [direction,fields] of Object.entries(rangeLimits)){
   rule[direction]={absolute:fields.absolute.valueAsNumber,relativePercent:fields.relativePercent.valueAsNumber}
  }
  const rules=[...edits()]
  if(rangePick.value==='')rules.push(rule)
  else rules[+rangePick.value]=rule
  if(!ProjectReference.validColumnRanges(method.value,column.value,rules)){showRangeStatus('invalid');return}
  saveTolerance(()=>ProjectStore.setReferenceRanges(project.id,method.value,column.value,rules),showRangeStatus)
 }
 rangeDelete.onclick=()=>{
  const rules=edits().filter((_,i)=>i!==+rangePick.value)
  saveTolerance(()=>ProjectStore.setReferenceRanges(project.id,method.value,column.value,rules),showRangeStatus)
 }
 async function saveTolerance(change,showStatus=showToleranceStatus){
  if(!project||settingReference||run.hasAttribute('aria-busy'))return
  const ticket=generation
  settingReference=true;run.disabled=true;updateControls()
  try{
   const updated=await change()
   if(!root.isConnected||ticket!==generation)return
   project=updated;onSaved(updated);showTolerance();showStatus('saved');showTemplatePreview()
  }catch(error){
   if(root.isConnected&&ticket===generation)showStatus('error',error)
  }finally{
   if(root.isConnected&&ticket===generation){
    settingReference=false;run.disabled=!project?.results.length;updateControls()
   }
  }
 }
 method.onchange=()=>{column.value='';showTolerance();updateControls()}
 column.onchange=()=>{showTolerance();updateControls()}
 unit.onchange=()=>{
  const value=absolute.valueAsNumber,ratio=ProjectUnits.scale(inputUnit,unit.value)
  if(Number.isFinite(value)&&ratio!==null)absolute.value=value*ratio
  inputUnit=unit.value
  toleranceStatus.textContent='';toleranceStatus.dataset.state=''
 }
 toleranceForm.onsubmit=event=>{
  event.preventDefault()
  const value={absolute:absolute.valueAsNumber,relativePercent:relative.valueAsNumber}
  if(column.value)value.unit=unit.value
  if(ProjectReference.validTolerance(value))saveTolerance(()=>ProjectStore.setReferenceTolerance(project.id,method.value,column.value,value))
 }
 toleranceReset.onclick=()=>saveTolerance(()=>ProjectStore.setReferenceTolerance(project.id,method.value,column.value,null))
 function showTemplateStatus(state='',name=''){
  const messages={
   ready:'Шаблон проверен.|Template validated.|模板已验证。',
   saved:'Шаблон применён.|Template applied.|模板已应用。',
   undone:'Прежние допуски восстановлены.|Previous tolerances restored.|已恢复原容差。',
   undo_error:'Не удалось отменить импорт. Откройте проект заново.|Could not undo the import. Reopen the project.|无法撤销导入。请重新打开项目。',
   invalid:'Неверный шаблон допусков или неподдерживаемая версия.|Invalid tolerance template or unsupported version.|容差模板无效或版本不受支持。',
   size:'Шаблон превышает допустимый размер.|The template exceeds the size limit.|模板超过大小限制。',
   error:'Не удалось применить шаблон.|Could not apply the template.|无法应用模板。',
   stale:'Допуски проекта изменились. Откройте проект заново и проверьте шаблон.|Project tolerances changed. Reopen the project and review the template again.|项目容差已更改。请重新打开项目并再次检查模板。',
   export_error:'Не удалось экспортировать шаблон.|Could not export the template.|无法导出模板。'
  }
  templateStatus.dataset.state=state
  templateStatus.textContent=(name?name+' · ':'')+(messages[state]?t(messages[state]):'')
 }
 function templateCheck(text,attributes){
  const label=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox'
  Object.assign(input.dataset,attributes)
  label.append(input,' '+text)
  return label
 }
 function showTemplateScope(profile){
  pendingTemplate=profile
  templatePreview.replaceChildren()
  templateScope.hidden=!profile
  templateMode.value='selected'
  templateChecks.replaceChildren(...Object.entries(profile??{}).map(([id,rule])=>{
   const group=document.createElement('fieldset'),legend=document.createElement('legend'),options=document.createElement('div')
   group.dataset.method=id;options.className='row'
   legend.append(templateCheck(t(projectMethods[id]),{whole:''}))
   options.append(templateCheck(t('Общий допуск|Method default|方法默认容差'),{column:''}))
   const columns=new Set([...Object.keys(rule.columns??{}),...Object.keys(rule.ranges??{})])
   for(const key of columns){
    const {unit}=ProjectUnits.descriptor(id,key)
    options.append(templateCheck(key+' ('+unit+')',{column:key}))
   }
   group.append(legend,options)
   return group
  }))
  showTemplateMode();showTemplatePreview()
 }
 function showTemplateMode(){
  const replace=templateMode.value==='replace'
  templateChecks.hidden=replace
  templateHint.textContent=replace?
   t('Проверьте замены и сбросы в предпросмотре.|Review replacements and resets in the preview.|请在预览中检查替换和重置。'):
   templateChecks.childElementCount?
    t('Отметьте методики и столбцы для импорта.|Select the methods and columns to import.|请选择要导入的方法和列。'):
    t('В шаблоне нет сохранённых допусков.|The template contains no saved tolerances.|模板中没有保存的容差。')
 }
 templateMode.onchange=()=>{showTemplateMode();showTemplatePreview();updateControls()}
 templateChecks.onchange=({target})=>{
  const group=target.closest('fieldset[data-method]')
  const whole=group.querySelector('[data-whole]'),columns=[...group.querySelectorAll('[data-column]')]
  if(target===whole)for(const input of columns)input.checked=whole.checked
  else{
   whole.checked=columns.every(input=>input.checked)
   whole.indeterminate=!whole.checked&&columns.some(input=>input.checked)
  }
  showTemplatePreview();updateControls()
 }
 function templateSelection(){
  return new Map([...templateChecks.querySelectorAll('fieldset[data-method]')].map(group=>[group.dataset.method,
   new Set([...group.querySelectorAll('[data-column]:checked')].map(input=>input.dataset.column))]))
 }
 function templateValue(cell,rule,kind){
  if(rule===undefined){cell.textContent=t('Без отдельной настройки|No override|没有单独设置');return}
  const limit=(value,unit)=>value.absolute+(unit?' '+unit:'')+' + '+value.relativePercent+'%'
  if(kind!=='ranges'){cell.textContent=limit(rule,rule.unit);return}
  for(const range of rule){
   const line=document.createElement('div')
   const magnitude=range.up?
    '↑ '+limit(range.up,range.unit)+' / ↓ '+limit(range.down,range.unit):limit(range,range.unit)
   line.textContent=formatRange(range.min,range.max,range.rangeUnit)+' · '+magnitude
   cell.append(line)
  }
  if(!rule.length)cell.textContent=t('Нет диапазонов|No ranges|没有范围')
 }
 function keptTemplateSettings(){
  return new Set([...templatePreview.querySelectorAll('select')].filter(input=>input.value==='keep').map(input=>input.dataset.changeId))
 }
 function showTemplateResult(){
  const columns=templateChanges.filter(change=>change.kind==='ranges')
  templateResult.hidden=!columns.length||!previewChanges.length
  templateResultRows.replaceChildren()
  if(templateResult.hidden)return
  const result=ProjectReference.preserveTemplateChanges(proposedTemplate,templateChanges,keptTemplateSettings())
  for(const {method,key} of columns){
   const row=templateResultRows.insertRow(),name=row.insertCell()
   row.dataset.method=method;row.dataset.column=key
   name.textContent=t(projectMethods[method])+' · '+key
   templateValue(row.insertCell(),result[method]?.ranges?.[key]??[],'ranges')
  }
 }
 templatePreview.onchange=showTemplateResult
 function showTemplatePreview(){
  const kept=keptTemplateSettings()
  templatePreview.replaceChildren()
  templateChanges=[];previewChanges=[]
  showTemplateResult()
  if(!pendingTemplate)return
  const current=project?.referenceTolerances
  proposedTemplate=templateMode.value==='replace'?pendingTemplate:
   ProjectReference.mergeProfile(current,pendingTemplate,templateSelection())
  templateChanges=ProjectReference.templateChanges(current,proposedTemplate)
  previewChanges=ProjectReference.templateImportChanges(templateChanges)
  if(!previewChanges.length){
   templatePreview.textContent=t('Нет изменений для применения.|No changes to apply.|没有可应用的更改。')
   return
  }
  if(previewChanges.some(change=>change.kind==='ranges'&&change.before&&change.after)){
   const note=document.createElement('p')
   note.textContent=t('Слева показаны части диапазонов проекта, которые будут заменены. На оставшихся участках сохранятся прежние допуски.|The project column shows the portions that will be replaced. The remaining portions retain their tolerances.|项目列显示将被替换的区段，其余区段保留原容差。')
   templatePreview.append(note)
  }
  const table=document.createElement('table')
  const header=table.createTHead().insertRow()
  for(const label of ['Настройка|Setting|设置','В проекте|In project|项目中','Из шаблона|Incoming change|导入内容','Решение|Decision|处理方式']){
   const th=document.createElement('th');th.scope='col';th.textContent=t(label);header.append(th)
  }
  const body=table.createTBody()
  for(const change of previewChanges){
   const row=body.insertRow(),name=row.insertCell()
   const setting=change.kind==='base'?t('Общий допуск|Method default|方法默认容差'):
    change.key+' · '+t(change.kind==='ranges'?'Диапазоны|Ranges|范围':'Допуск столбца|Column tolerance|列容差')
   name.textContent=t(projectMethods[change.method])+' · '+setting
   templateValue(row.insertCell(),change.before,change.kind)
   templateValue(row.insertCell(),change.after,change.kind)
   const action=row.insertCell()
   if(change.before===undefined){action.textContent=t('Добавить|Add|添加');continue}
   const select=document.createElement('select')
   select.dataset.changeId=change.id
   const range=change.kind==='ranges'?(change.after??change.before)[0]:undefined
   select.setAttribute('aria-label',name.textContent+(range?' · '+formatRange(range.min,range.max,range.rangeUnit):''))
   const keepLabel=change.kind==='ranges'&&change.after?
    'Пропустить этот диапазон|Skip this range|跳过此范围':'Оставить в проекте|Keep project setting|保留项目设置'
   select.append(new Option(change.after===undefined?t('Сбросить|Reset|重置'):t('Взять из шаблона|Use template|使用模板'),'incoming'),
    new Option(t(keepLabel),'keep'))
   if(kept.has(change.id))select.value='keep'
   action.append(select)
  }
  templatePreview.append(table)
  showTemplateResult()
 }
 templateExport.onclick=()=>{
  if(!project)return
  try{
   saveProjectFile(SampleProject.packToleranceTemplate(project.referenceTolerances),'analytics-studio-tolerances.json')
  }catch(error){showTemplateStatus(error.message==='size'?'size':'export_error')}
 }
 templateInput.onchange=async()=>{
  const file=templateInput.files[0],ticket=++templateRead
  templateInput.value=''
  showTemplateScope();showTemplateStatus();updateControls()
  if(!file||!project)return
  const current=()=>root.isConnected&&ticket===templateRead
  try{
   const profile=await SampleProject.unpackToleranceTemplate(file)
   if(!current())return
   showTemplateScope(profile);showTemplateStatus('ready',file.name);updateControls()
  }catch(error){
   if(current())showTemplateStatus(error.message==='size'?'size':'invalid')
  }
 }
 templateApply.onclick=()=>{
  if(templateApply.disabled||!project)return
  const {id,referenceTolerances}=project,proposed=proposedTemplate
  const keep=keptTemplateSettings()
  return saveTolerance(()=>ProjectStore.importReferenceTemplate(id,referenceTolerances,proposed,keep),(state,error)=>{
   if(state==='saved')showTemplateScope()
   if(error?.message==='stale template preview'){
    showTemplateScope();showTemplateStatus('stale');return
   }
   showTemplateStatus(state)
  })
 }
 templateUndo.onclick=()=>{
  const undo=project?.referenceTemplateUndo
  if(templateUndo.disabled||!undo)return
  if(undo.edited&&!window.confirm(t('Восстановить допуски до импорта и отменить последующие правки допусков?|Restore pre-import tolerances and discard subsequent tolerance edits?|恢复导入前的容差并撤销之后的容差编辑？')))return
  const id=project.id
  return saveTolerance(()=>ProjectStore.undoReferenceTemplate(id,undo),state=>{
   if(state==='saved')showTemplateScope()
   showTemplateStatus(state==='saved'?'undone':'undo_error')
  })
 }
 function updateControls(){
  const busy=run.hasAttribute('aria-busy')||settingReference
  csvPresetInput.disabled=busy||!project
  csvPresetExport.disabled=busy||!project?.referenceCsvPresets?.items.length
  csvFilters.disabled=busy
  csvSave.disabled=csvCreatePreset.disabled=busy||!csvPair||compareCsv.disabled
  csvRenamePreset.disabled=csvDuplicatePreset.disabled=csvDeletePreset.disabled=busy||!csvPair||!csvPreset.value
  method.disabled=column.disabled=absolute.disabled=relative.disabled=toleranceReset.disabled=toleranceSave.disabled=busy||!project
  templateExport.disabled=templateInput.disabled=busy||!project
  templateUndo.disabled=busy||!project?.referenceTemplateUndo
  templateScope.disabled=templateInput.disabled||!pendingTemplate
  templateApply.disabled=templateScope.disabled||!previewChanges.length
  unit.disabled=busy||!project||!column.value
  for(const field of rangeForm.elements)field.disabled=unit.disabled
  rangeDelete.disabled=unit.disabled||rangePick.value===''
  reference.disabled=busy||!runs.length
  selected.disabled=busy||!runs.length
  baseline.disabled=busy||runs.length<2
  compare.disabled=busy||runs.length<2||!baseline.value||baseline.value===selected.value
 }
 function clearReport(){
  report=null;download.disabled=true;status.textContent='';status.dataset.state=''
  filters.hidden=true
  wrap.replaceChildren();wrap.hidden=true
 }
 function reset(project,openLatest=true){
  generation++;viewId++;settingReference=false
  templateRead++;showTemplateScope();showTemplateStatus()
  run.removeAttribute('aria-busy');run.disabled=!project?.results.length
  panel.open=false;options(project)
  clearReport();clearComparison()
  if(openLatest&&runs.length)openSaved()
 }
 async function loadRun(id){
  const saved=runs.find(item=>item.id===id)
  if(!saved)throw Error('missing run')
  return readHistoryRun(saved)
 }
 async function showAutomatic(saved){
  const referenceId=saved.report.referenceRunId
  if(!referenceId)return
  const ticket=compareId,checking=()=>root.isConnected&&ticket===compareId
  try{
   const pair=await Promise.all([loadRun(referenceId).then(readReferenceOutputs),readReferenceOutputs(saved)])
   if(!checking())return
   const archived=pair[0]
   if(selected.value===saved.id)baseline.value=archived.id
   comparison={...ProjectHistory.comparison(archived,saved),mode:'reference',numeric:ProjectReference.report(...pair)}
   panel.open=true
   csvPair=pair
   showCsvFilters(comparison.numeric.cards,pair[1].outputs)
   renderComparison(comparison);compareDownload.disabled=false
   updateControls()
  }catch{
   if(checking()){
    compareStatus.dataset.state='error';compareStatus.dataset.mode='reference'
    compareStatus.textContent=t(referenceReadError)
   }
  }
 }
 async function openSaved(){
  const ticket=++viewId,checking=()=>root.isConnected&&ticket===viewId
  clearReport();clearComparison()
  if(baseline.value===selected.value)baseline.value=runs.find(r=>r.id!==selected.value)?.id??''
  updateControls()
  try{
   const saved=await loadRun(selected.value)
   if(!checking())return
   await showAutomatic(saved)
   if(checking()){report=saved.report;show(report,'history');download.disabled=false}
  }catch{
   if(checking()){
    status.dataset.state='error'
    status.textContent=t('Не удалось открыть сохранённый отчёт.|The saved report could not be opened.|无法打开已保存的报告。')
   }
  }
 }
 selected.onchange=openSaved
 baseline.onchange=()=>{clearComparison();updateControls()}
 async function compareRuns(){
  clearComparison()
  const ticket=compareId,checking=()=>root.isConnected&&ticket===compareId
  try{
   const earlier=runs.findIndex(r=>r.id===baseline.value)>runs.findIndex(r=>r.id===selected.value)
   const pair=await Promise.all([loadRun(baseline.value),loadRun(selected.value)])
   if(!checking())return
   if(!earlier)pair.reverse()
   comparison=ProjectHistory.comparison(...pair)
   renderComparison(comparison)
   compareDownload.disabled=false
  }catch{
   if(checking()){
    compareStatus.dataset.state='error'
    compareStatus.textContent=t('Не удалось прочитать отчёты для сравнения.|Reports could not be read for comparison.|无法读取要比较的报告。')
   }
  }
 }
 function renderTolerances(result){
  if(!result)return
  const table=document.createElement('table')
  const header=table.createTHead().insertRow()
  for(const label of ['Результат|Result|结果','Проверка допуска|Tolerance check|容差检查','Допуски|Tolerances|容差','Превышения|Exceedances|超限项']){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=t(label);header.append(cell)
  }
  const body=table.createTBody()
  for(const card of result.cards){
   const row=body.insertRow();row.dataset.state=card.state;row.dataset.resultId=card.id;row.dataset.method=card.method
   row.insertCell().textContent=t(projectMethods[card.method])+' · '+card.source
   const verdict=row.insertCell()
   verdict.textContent=toleranceVerdict(card)
   if(card.categorical)verdict.append(' · '+t(toleranceStates.categorical)+' '+card.categorical)
   if(card.issues?.includes('units'))verdict.append(' · '+t('Несовместимые единицы|Incompatible units|单位不兼容'))
   else if(card.issues?.length&&card.state!=='structural')verdict.append(' · '+t(toleranceStates.structural))
   const rules=row.insertCell()
   rules.textContent=card.tolerance.absolute+' + '+card.tolerance.relativePercent+' %'
   const individual=card.byColumn?.filter(item=>item.configured||item.exceeded||item.ranges?.length)??[]
   if(individual.length){
    const box=document.createElement('details'),label=document.createElement('summary'),list=document.createElement('ul')
    label.textContent=t('По столбцам|By column|按列')
    for(const entry of individual){
     const item=document.createElement('li'),value=entry.configured??entry
     item.textContent=entry.id+' · '+value.absolute+' '+value.unit+' + '+value.relativePercent+' % · '+entry.exceeded+'/'+entry.checked
     if(entry.ranges?.length){
      const bands=document.createElement('ul')
      for(const rule of entry.ranges){
       const band=document.createElement('li'),saved=rule.configured
       band.textContent=formatRange(saved.min,saved.max,saved.rangeUnit)+' · '+rule.exceeded+'/'+rule.checked
       if(saved.up){
        const directions=document.createElement('ul')
        for(const [direction,label] of Object.entries(rangeDirectionLabels)){
         const detail=document.createElement('li'),limit=saved[direction],stats=rule[direction]
         detail.textContent=t(label)+' · '+limit.absolute+' '+saved.unit+' + '+limit.relativePercent+
          ' % · '+stats.exceeded+'/'+stats.checked
         directions.append(detail)
        }
        band.append(directions)
       }else band.append(' · '+saved.absolute+' '+saved.unit+' + '+saved.relativePercent+' %')
       bands.append(band)
      }
      item.append(bands)
     }
     list.append(item)
    }
    box.append(label,list);rules.append(box)
   }
   const detail=row.insertCell()
   if(!card.examples?.length)continue
   const box=document.createElement('details'),label=document.createElement('summary'),examples=document.createElement('ul')
   label.textContent=t('Показать ячейки|Show cells|显示单元格')+' · '+card.examples.length+'/'+card.exceeded
   for(const e of card.examples){
    const item=document.createElement('li')
    item.textContent=replayDifference({area:e.area,line:e.line,column:e.column,saved:e.reference,computed:e.computed,delta:e.direction?null:e.delta})+
     (e.unit?' '+e.unit:'')+
     (e.direction?' · '+t(rangeDirectionLabels[e.direction])+' '+(e.signedDelta>0?'+':'')+e.signedDelta+(e.unit?' '+e.unit:''):'')+
     ' · '+t('Допуск|Limit|限值')+' '+e.allowed.toExponential(3)+(e.unit?' '+e.unit:'')+
     (e.range?' · '+t('Диапазон эталона|Reference range|基准范围')+' '+formatRange(e.range.min,e.range.max,e.range.unit):'')
    examples.append(item)
   }
   box.append(label,examples);detail.append(box)
  }
  const heading=document.createElement('p');heading.setAttribute('role','status')
  heading.textContent=Object.entries(toleranceStates).map(([state,label])=>t(label)+' '+result.summary[state]).join(' · ')
  toleranceWrap.replaceChildren(heading,table);toleranceWrap.hidden=false
 }
 function renderComparison(result){
  renderTolerances(result.numeric)
  const s=result.summary
  const source=result.mode==='reference'?reference.querySelector('option[value="'+result.earlier.id+'"]')?.textContent:''
  compareStatus.dataset.mode=result.mode??'manual'
  compareStatus.textContent=(result.mode==='reference'?t('Автосравнение с эталоном|Automatic reference comparison|自动与基准比较')+
   (source?' '+source:'')+' · ':'')+Object.keys(comparisonStates).map(key=>t(comparisonStates[key])+' '+s[key]).join(' · ')+
   (result.toleranceChanged?' · '+t('Изменились допуски сравнения|Comparison tolerances changed|比较容差已更改'):'')
  compareStatus.dataset.state='complete'
  if(!result.rows.length)return
  const table=document.createElement('table')
  const head=table.createTHead().insertRow()
  for(const label of ['Результат|Result|结果','Изменение|Change|变化','Ранее|Earlier|较早','Позже|Later|较晚','Изменившиеся поля|Changed fields|更改的字段']){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=t(label);head.append(cell)
  }
  const body=table.createTBody()
  for(const difference of result.rows){
   const {before,after,state,fields}=difference,entry=after??before
   const row=body.insertRow();row.dataset.state=state;row.dataset.resultId=entry.id
   row.insertCell().textContent=t(projectMethods[entry.method])+' · '+entry.source
   row.insertCell().textContent=t(comparisonStates[state])
   for(const snapshot of [before,after]){
    const cell=row.insertCell()
    cell.textContent=snapshot?t(replayStates[snapshot.state])+
     (snapshot.differences===undefined?'':' · '+snapshot.differences+' · Δmax '+snapshot.maxDelta.toExponential(2)):'—'
    if(snapshot?.reason)cell.append(' · '+t(replayReasons[snapshot.reason]))
    if(snapshot?.samples?.length&&fields.includes('samples')){
     const detail=document.createElement('details'),label=document.createElement('summary'),examples=document.createElement('ul')
     label.textContent=t('Примеры расхождений|Difference examples|差异示例')
     for(const sample of snapshot.samples.slice(0,5)){
      const item=document.createElement('li');item.textContent=replayDifference(sample);examples.append(item)
     }
     detail.append(label,examples);cell.append(detail)
    }
   }
   row.insertCell().textContent=fields.map(field=>t(comparisonFields[field])).join(', ')||'—'
  }
  compareWrap.replaceChildren(table);compareWrap.hidden=false
 }
 compare.onclick=compareRuns
 compareDownload.onclick=()=>{
  if(comparison)saveProjectFile(new Blob([JSON.stringify(comparison,null,2)+'\n'],{type:'application/json'}),'analytics-studio-history-comparison.json')
 }
 function showCsvFilters(cards,outputs){
  csvColumnsByMethod=new Map()
  for(const card of cards){
   if(!csvColumnsByMethod.has(card.method))csvColumnsByMethod.set(card.method,new Map())
   const options=csvColumnsByMethod.get(card.method)
   for(const {id,unit} of ProjectReference.csvColumns(card,outputs.get(card.id)))options.set(id,unit)
  }
  csvPresetName.value=''
  showCsvPresets()
  restoreCsvPreset()
  csvFilters.hidden=false
 }
 function showCsvPresets(){
  const presets=project?.referenceCsvPresets
  csvPreset.replaceChildren(new Option(t('Настройки проекта|Project settings|项目设置'),''),...(presets?.items??[]).map(({name})=>
   new Option(name,name)))
  csvPreset.value=presets?.active??''
 }
 function restoreCsvPreset(){
  const saved=(csvPreset.value?project.referenceCsvPresets.items.find(({name})=>name===csvPreset.value)?.settings:
   project?.referenceCsvSettings)??{}
  csvMethod.replaceChildren(new Option(t('Все методики|All methods|所有方法'),''),...Array.from(csvColumnsByMethod.keys(),id=>
   new Option(t(projectMethods[id]),id)))
  if(saved.method&&!csvColumnsByMethod.has(saved.method))csvMethod.add(new Option(t(projectMethods[saved.method])+csvMissingOption(),saved.method))
  csvMethod.value=saved.method??''
  csvDirection.value=saved.direction??''
  csvSort.value=saved.sort??''
  for(const [key,field] of Object.entries(csvThresholds))field.value=saved[key]??''
  showCsvColumns(saved.column??'',true)
  resetCsvPreview()
 }
 const csvMissingOption=()=>t(' (нет в запуске)| (absent from run)|（本次运行中无此项）')
 function showCsvColumns(selected=csvColumn.value,restore=false){
  const matching=csvMethod.value?[csvColumnsByMethod.get(csvMethod.value)??new Map()]:[...csvColumnsByMethod.values()]
  const columns=new Map(matching.flatMap(options=>[...options]))
  csvColumn.replaceChildren(new Option(t('Все столбцы|All columns|所有列'),''),...Array.from(columns,([id,unit])=>
   new Option(id+(unit?' ('+unit+')':''),id)))
  if(restore&&selected&&!columns.has(selected))csvColumn.add(new Option(selected+csvMissingOption(),selected))
  if(restore||columns.has(selected))csvColumn.value=selected
 }
 function selectedCsvSettings(){
  const thresholds=Object.fromEntries(Object.entries(csvThresholds).map(([key,field])=>[key,field.value===''?null:field.valueAsNumber]))
  return {method:csvMethod.value,column:csvColumn.value,direction:csvDirection.value,sort:csvSort.value,...thresholds}
 }
 function selectedCsvFilters(){
  const settings=selectedCsvSettings()
  return {...settings,minAbs:settings.minAbs??0,maxAbs:settings.maxAbs??Infinity,
   minRatio:settings.minRatio??0,maxRatio:settings.maxRatio??Infinity}
 }
 function renderCsvPreview(page=1){
  compareCsv.disabled=csvSave.disabled=csvCreatePreset.disabled=true
  csvPreviewRows.replaceChildren()
  csvPreviewTable.hidden=csvPager.hidden=true
  delete csvPreviewCount.dataset.total
  compareCsvStatus.textContent='';compareCsvStatus.dataset.state=''
  if(!csvPair)return
  const filters=selectedCsvFilters()
  if(Object.values(csvThresholds).some(field=>!field.validity.valid)){
   csvPreviewCount.textContent=t('Введите неотрицательные числовые пороги.|Enter nonnegative numeric thresholds.|请输入非负数阈值。')
   return
  }
  if(filters.minAbs>filters.maxAbs||filters.minRatio>filters.maxRatio){
   csvPreviewCount.textContent=t('Верхний порог должен быть не меньше нижнего.|The upper threshold must be at least the lower threshold.|上限必须大于或等于下限。')
   return
  }
  try{
   csvRanking??=ProjectReference.rankExceedances(...csvPair,comparison,filters)
   const {total,examples,offset,pages}=ProjectReference.filteredPreview(...csvPair,comparison,filters,page,csvRanking)
   currentCsvPage=page;pageCount=pages
   csvPreviewCount.dataset.total=total
   csvPreviewCount.textContent=t('Всего превышений|Total exceedances|超限总数')+' '+total+
    (total?' · '+t('Строки|Rows|行')+' '+(offset+1)+'–'+(offset+examples.length):'')
   csvPage.max=String(pages);csvPage.value=String(page)
   csvPageCount.textContent=t('из|of|共')+' '+pages
   for(const button of csvPageButtons)button.disabled=button.dataset.step==='first'||button.dataset.step==='previous'?page===1:page>=pages
   for(const sample of examples){
    const row=csvPreviewRows.insertRow()
    const delta=(sample.signedDelta>0?'+':'')+sample.signedDelta
    for(const value of [t(projectMethods[sample.method])+' · '+sample.source,
     sample.area==='map'?'RBS · '+sample.line:sample.line,sample.column,sample.unit??'—',
     sample.reference,sample.computed,delta,sample.allowed,Number.isFinite(sample.ratio)?sample.ratio:'∞'])row.insertCell().textContent=value
   }
   csvPreviewTable.hidden=!examples.length
   csvPreviewTable.scrollTop=0
   csvPager.hidden=pages<=1
   compareCsv.disabled=false
   updateControls()
  }catch{
   csvPreviewCount.textContent=t('Не удалось подготовить предпросмотр.|Could not prepare the preview.|无法生成预览。')
  }
 }
 function resetCsvPreview(){
  csvRanking=undefined
  renderCsvPreview()
 }
 csvMethod.onchange=()=>{showCsvColumns();resetCsvPreview()}
 csvColumn.onchange=csvDirection.onchange=csvSort.onchange=resetCsvPreview
 for(const field of Object.values(csvThresholds))field.oninput=resetCsvPreview
 function goToCsvPage(value){
  const page=Number.isSafeInteger(value)?Math.min(pageCount,Math.max(1,value)):currentCsvPage
  if(page!==currentCsvPage)renderCsvPreview(page)
  else csvPage.value=String(currentCsvPage)
 }
 for(const button of csvPageButtons)button.onclick=()=>goToCsvPage({
  first:1,previous:currentCsvPage-1,next:currentCsvPage+1,last:pageCount
 }[button.dataset.step])
 csvPage.onchange=()=>goToCsvPage(csvPage.valueAsNumber)
 csvPage.onkeydown=event=>{
  if(event.key==='Enter'){event.preventDefault();goToCsvPage(csvPage.valueAsNumber)}
 }
 async function changeCsvSettings(change,{switching=false,clearName=false,status=compareCsvStatus,importing=false}={}){
  if(!project||settingReference||run.hasAttribute('aria-busy'))return
  const ticket=generation,id=project.id
  const current=()=>root.isConnected&&generation===ticket
  settingReference=true;run.disabled=true;updateControls()
  status.dataset.state='working'
  status.textContent=t('Сохранение настроек CSV…|Saving CSV settings…|正在保存 CSV 设置…')
  try{
   const updated=await change(id)
   if(current()){
    project=updated;onSaved(updated);showCsvPresets()
    if(switching)restoreCsvPreset()
    if(clearName)csvPresetName.value=''
    status.dataset.state=switching?'selected':importing?'imported':'saved'
    status.textContent=importing?t('Наборы CSV импортированы.|CSV settings sets imported.|CSV 设置集已导入。'):switching?
     t('Набор настроек выбран.|Settings set selected.|已选择设置集。'):
     t('Настройки CSV сохранены в проекте.|CSV settings saved to the project.|CSV 设置已保存到项目。')
   }
  }catch(error){
   if(current()){
    showCsvPresets()
    status.dataset.state='error'
    const message={
     'duplicate CSV preset':'Набор с таким названием уже есть.|A set with that name already exists.|同名设置集已存在。',
     'CSV preset limit':'Достигнут предел числа наборов.|The set limit has been reached.|已达到设置集数量上限。',
     'size':'Файл наборов слишком большой.|The sets file is too large.|设置集文件过大。'
    }
    status.textContent=t(message[error.message]??(importing?
     'Не удалось импортировать наборы. Проверьте файл JSON.|Could not import the sets. Check the JSON file.|无法导入设置集，请检查 JSON 文件。':
     'Не удалось сохранить настройки CSV.|Could not save CSV settings.|无法保存 CSV 设置。'))
   }
  }finally{
   if(current()){settingReference=false;run.disabled=!project?.results.length;updateControls()}
  }
 }
 csvPreset.onchange=()=>{
  const name=csvPreset.value
  return changeCsvSettings(id=>ProjectStore.selectReferenceCsvPreset(id,name),{switching:true})
 }
 csvSave.onclick=()=>{
  if(csvSave.disabled)return
  const name=csvPreset.value,settings=selectedCsvSettings()
  return changeCsvSettings(id=>ProjectStore.setReferenceCsvSettings(id,settings,name))
 }
 function readCsvPresetName(){
  const name=csvPresetName.value.trim()
  if(!name){
   compareCsvStatus.dataset.state='error'
   compareCsvStatus.textContent=t('Введите название набора.|Enter a set name.|请输入设置集名称。')
   csvPresetName.focus()
  }
  return name
 }
 csvCreatePreset.onclick=()=>{
  if(csvCreatePreset.disabled)return
  const name=readCsvPresetName(),settings=selectedCsvSettings()
  if(name)return changeCsvSettings(id=>ProjectStore.setReferenceCsvSettings(id,settings,name,true),{clearName:true})
 }
 function changeCsvPresetName(action,button){
  if(button.disabled)return
  const name=csvPreset.value,newName=readCsvPresetName()
  if(newName)return changeCsvSettings(id=>ProjectStore.manageReferenceCsvPreset(id,action,name,newName),
   {switching:action==='duplicate',clearName:true})
 }
 csvRenamePreset.onclick=()=>changeCsvPresetName('rename',csvRenamePreset)
 csvDuplicatePreset.onclick=()=>changeCsvPresetName('duplicate',csvDuplicatePreset)
 csvDeletePreset.onclick=()=>{
  if(csvDeletePreset.disabled)return
  const name=csvPreset.value
  if(!window.confirm(t('Удалить набор настроек CSV?|Delete this CSV settings set?|删除此 CSV 设置集？')+' '+name))return
  return changeCsvSettings(id=>ProjectStore.manageReferenceCsvPreset(id,'delete',name),{switching:true})
 }
 csvPresetExport.onclick=()=>{
  if(csvPresetExport.disabled)return
  saveProjectFile(SampleProject.packCsvPresets(project.referenceCsvPresets.items),'analytics-studio-csv-presets.json')
 }
 csvPresetInput.onchange=()=>{
  const file=csvPresetInput.files[0]
  csvPresetInput.value=''
  if(!file)return
  return changeCsvSettings(async id=>ProjectStore.importReferenceCsvPresets(id,await SampleProject.unpackCsvPresets(file)),
   {status:csvExchangeStatus,importing:true})
 }
 compareCsv.onclick=()=>{
  if(!csvPair||compareCsv.disabled)return
  try{
   saveProjectFile(ProjectReference.comparisonCsv(...csvPair,comparison,selectedCsvFilters(),csvRanking),'analytics-studio-reference-comparison.csv')
   compareCsvStatus.textContent=''
  }catch{compareCsvStatus.textContent=t('Не удалось создать полный CSV.|Could not create the complete CSV.|无法生成完整 CSV。')}
 }
 function reviewButton(cell,auditedProject,report,entry){
  if(!auditedProject||!SampleProject.reviewResult(auditedProject,report,entry.id))return
  const button=document.createElement('button'),note=document.createElement('span')
  button.type='button';button.className='project-review-export'
  button.textContent=t('Скачать проверку · ASPROJ|Download review · ASPROJ|下载复核项目 · ASPROJ')
  button.title=t('В архив войдут название образца, эта карточка со всеми исходниками и её отчёт.|The archive includes the sample name, this result with all attached sources, and its report.|归档包含样品名称、此结果及其全部源文件和报告。')
  note.setAttribute('role','status')
  button.onclick=async()=>{
   button.disabled=true;note.textContent=''
   try{
    const archive=await SampleProject.packReview(auditedProject,report,entry.id,ProjectStore.file)
    if(button.isConnected)saveProjectFile(archive,'analytics-studio-review.asproj')
   }catch(error){
    note.textContent=projectFileError(error)||(error.message==='size'?
     t('Архив проверки превышает допустимый размер.|The review archive exceeds the size limit.|复核归档超过大小上限。'):
     t('Не удалось создать архив проверки. Проверьте исходные файлы.|Could not create the review archive. Check the original files.|无法创建复核归档。请检查源文件。'))
   }finally{button.disabled=false}
  }
  cell.append(button,note)
 }
 function show(result,state='complete'){
  const table=document.createElement('table')
  const head=table.createTHead().insertRow()
  for(const label of ['Результат|Result|结果','Статус|Status|状态','Строки|Rows|行数','Расхождения|Differences|差异','Подробности|Details|详情']){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=t(label);head.append(cell)
  }
  const body=table.createTBody()
  const cards=new Map(project.results.map(card=>[card.id,card]))
  for(const entry of result.results){
   const row=body.insertRow()
   row.dataset.state=entry.state;row.dataset.resultId=entry.id
   const card=cards.get(entry.id)
   const linked=card&&card.savedAt===entry.savedAt&&card.method===entry.method&&card.source===entry.source
   row.dataset.search=projectSearchText(project.name,linked?card:entry)
   row.insertCell().textContent=t(projectMethods[entry.method])+' · '+entry.source
   row.insertCell().textContent=t(replayStates[entry.state])
   const counts=entry.rows===undefined?'—':entry.savedRows===entry.rows?entry.rows:entry.savedRows+' → '+entry.rows
   row.insertCell().textContent=String(counts)+(entry.cells?' · RBS '+entry.cells:'')
   row.insertCell().textContent=entry.differences===undefined?'—':entry.differences+' · Δmax '+entry.maxDelta.toExponential(2)
   const cell=row.insertCell()
   if(entry.reason)cell.textContent=t(replayReasons[entry.reason])
   reviewButton(cell,project,result,entry)
   if(!entry.shape?.length&&!entry.samples?.length)continue
   const detail=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ul')
   summary.textContent=t('Открыть|Open|展开')
   for(const issue of entry.shape){
    const item=document.createElement('li')
    if(issue.area==='map')item.textContent='RBS · '+issue.saved.angles+' × '+issue.saved.bins+' → '+issue.computed.angles+' × '+issue.computed.bins
    else{
     const before=issue.saved.columns.join(', '),after=issue.computed.columns.join(', ')
     item.textContent=t('Строки|Rows|行数')+' '+issue.saved.rows+' → '+issue.computed.rows+
      (before===after?'':' · '+t('Столбцы|Columns|列')+' ['+before+'] → ['+after+']')
    }
    list.append(item)
   }
   for(const difference of entry.samples){
    const item=document.createElement('li');item.textContent=replayDifference(difference);list.append(item)
   }
   if(entry.differences>entry.samples.length){
    const item=document.createElement('li')
    item.textContent=t('Показаны первые|Showing the first|显示前')+' '+entry.samples.length+' / '+entry.differences
    list.append(item)
   }
   detail.append(summary,list);cell.append(detail)
  }
  wrap.replaceChildren(table)
  const s=result.summary
  const states=Object.keys(replayStates).filter(key=>s[key]>0)
  rowFilter.replaceChildren(new Option(t('Все результаты|All results|全部结果')+' ('+s.total+')','all'))
  if(s.match>0&&states.length>2){
   rowFilter.add(new Option(t('Требуют проверки|Needs review|需要复核')+' ('+(s.total-s.match)+')','attention'))
  }
  for(const key of states)rowFilter.add(new Option(t(replayStates[key])+' ('+s[key]+')',key))
  rowFilter.parentElement.hidden=states.length<2
  search.value=''
  filters.hidden=s.total===0
  filterReport()
  status.textContent=t('Проверено|Checked|已检查')+' '+s.total+' · '+
   Object.keys(replayStates).map(key=>t(replayStates[key])+' '+s[key]).join(' · ')+
   ' · '+t('Сверено строк|Rows compared|已比较行数')+' '+s.checkedRows+
   (s.mapChannels?' · '+t('Каналы карты RBS|RBS map channels|RBS 图通道')+' '+s.mapChannels:'')
  status.dataset.state=state
 }
 async function start(project){
  if(run.disabled||!project?.results.length)return
  reset(project,false)
  const ticket=generation
  run.disabled=true;run.setAttribute('aria-busy','true');status.dataset.state='running';updateControls()
  const interrupted=()=>!root.isConnected||generation!==ticket
  try{
   const snapshot=ProjectReference.capture()
   const result=await ProjectReplay.audit(project,ProjectStore.file,{
    interrupted,onOutput:snapshot.add,
    onProgress:(done,total,entry)=>{
     status.textContent=t('Пересчёт проекта|Recalculating project|正在重新计算项目')+' '+done+' / '+total+' · '+t(projectMethods[entry.method])
    }
   })
   if(interrupted()||!result)return
   report={...result,appVersion:$('.version').textContent,referenceRunId:project.referenceRunId,referenceTolerances:project.referenceTolerances,referenceColumnVersion:3}
   let outputFile
   const runId=projectId()
   try{
    outputFile=await snapshot.file()
    if(interrupted())return
    const updated=await ProjectStore.appendRun(project.id,report,runId,outputFile)
    if(interrupted())return
    onSaved(updated)
    options(updated,runId);panel.open=true
    await showAutomatic({id:runId,report,outputFile})
    if(interrupted())return
    show(report);download.disabled=false
   }catch(error){
    if(interrupted())return
    await showAutomatic({id:runId,report,outputFile})
    if(interrupted())return
    show(report,'save_error');download.disabled=false
    status.textContent+=' · '+(error.message==='size'?
     t('Архив достиг предельного размера. Отчёт можно скачать.|The archive reached its size limit. You can download the report.|归档已达到大小上限。可以下载报告。'):
     t('Не удалось сохранить запуск в истории. Отчёт можно скачать.|The run could not be saved to history. You can download the report.|无法将运行保存到历史记录。可以下载报告。'))
   }
  }finally{
   if(!interrupted()){run.disabled=false;run.removeAttribute('aria-busy');updateControls()}
  }
 }
 download.onclick=()=>{
  if(report)saveProjectFile(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),'analytics-studio-recalculation-report.json')
 }
 return {run,reset,start}
}
const projectSearchColumns=new Set(['phase','phase_a','phase_b','polytype','material','specimen'])
function projectSearchText(sample,entry){
 const params=entry.recipe?.params
 const values=new Set([sample,entry.method,entry.source,...projectMethods[entry.method].split('|')])
 for(const file of entry.files??[])values.add(file.name)
 for(const key of ['phase','phaseA','phaseB','material','specimen','method']){
  const value=params?.[key]??params?.options?.[key]
  if(typeof value==='string')values.add(value)
 }
 const layers=params?.layers??params?.config?.layers
 if(Array.isArray(layers))for(const layer of layers)if(typeof layer?.name==='string')values.add(layer.name)
 // Historical results can outlive their cards. Only inspect named text columns of linked cards.
 for(const [index,column] of (entry.columns??[]).entries()){
  if(!projectSearchColumns.has(column))continue
  for(const row of entry.rows)if(typeof row[index]==='string')values.add(row[index])
 }
 return [...values].join('\\n').normalize('NFKC').toLowerCase()
}
function projectSearchIndex(projects){
 return projects.flatMap(project=>project.results.map(entry=>({
  project,entry,text:projectSearchText(project.name,entry)
 })))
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
  '<p id="projectStatus" role="status"></p>'+
  '<label class="stacked">'+t('Поиск по проектам|Search projects|搜索项目')+
   '<input type="search" id="projectSearch" maxlength="160" placeholder="'+t('Образец, фаза, метод или файл|Sample, phase, method or file|样品、物相、方法或文件')+'"></label>'+
  '<p id="projectSearchStatus" role="status"></p><ul id="projectSearchResults" hidden></ul>'
 right.innerHTML='<p>'+t('Сохраняйте результаты из инструментов анализа, затем экспортируйте проект вместе с исходниками и параметрами расчёта.|Save results from the analysis tools, then export the project with its inputs and calculation settings.|保存分析工具中的结果，再将项目连同原始数据和计算参数一并导出。')+'</p>'
 view.innerHTML='<h2 id="projectTitle"></h2><div id="projectAudit"><div class="row">'+
  '<button type="button" class="primary" id="projectReplayAll" disabled>'+t('Пересчитать проект|Recalculate project|重新计算项目')+'</button>'+
  '<button type="button" id="projectReplayDownload" disabled>'+t('Скачать отчёт · JSON|Download report · JSON|下载报告 · JSON')+'</button></div>'+
  '<p id="projectReferenceStatus" role="status"></p><p id="projectBatchStatus" role="status"></p>'+
  '<details id="projectReferenceTolerances" hidden><summary>'+t('Допуски по методикам|Tolerances by method|各方法容差')+'</summary>'+
  '<form id="projectToleranceForm" class="row"><label class="stacked">'+t('Методика|Method|方法')+'<select id="projectToleranceMethod">'+
  Object.entries(projectMethods).map(([id,label])=>'<option value="'+id+'">'+t(label)+'</option>').join('')+'</select></label>'+
  '<label class="stacked">'+t('Столбец|Column|列')+'<select id="projectToleranceColumn"></select></label>'+
  '<label class="stacked">'+t('Единица допуска|Tolerance unit|容差单位')+'<select id="projectToleranceUnit"></select></label>'+
  '<label class="stacked">'+t('Абсолютный допуск, в единицах столбца|Absolute tolerance, in column units|绝对容差（列单位）')+
  '<input id="projectToleranceAbsolute" type="number" step="any" min="0" max="1e12" required></label>'+
  '<label class="stacked">'+t('Относительный допуск, %|Relative tolerance, %|相对容差，%')+
  '<input id="projectToleranceRelative" type="number" step="any" min="0" max="1e12" required></label>'+
  '<button type="submit" id="projectToleranceSave">'+t('Сохранить допуск|Save tolerance|保存容差')+'</button>'+
  '<button type="button" id="projectToleranceReset">'+t('По умолчанию|Reset to default|恢复默认值')+'</button></form>'+
  '<p id="projectToleranceInheritance"></p><p id="projectToleranceStatus" role="status"></p>'+
  '<details id="projectToleranceRanges" hidden><summary>'+t('Допуски по диапазонам столбца|Column tolerances by value range|列值范围容差')+'</summary>'+
  '<p>'+t('Диапазон выбирается по значению эталона. Пустая граница означает открытый конец. Две пустые границы охватывают все значения.|The reference value selects the range. A blank bound is open. Leave both blank to cover all values.|根据基准值选择范围。留空表示无边界，两端留空将覆盖所有值。')+'</p>'+
  '<form id="projectRangeForm" class="row"><label class="stacked">'+t('Диапазон|Range|范围')+'<select id="projectRangePick"></select></label>'+
  '<label class="stacked">'+t('От (включительно)|From (inclusive)|起点（含）')+'<input id="projectRangeMin" type="number" step="any"></label>'+
  '<label class="stacked">'+t('До (не включая)|To (exclusive)|终点（不含）')+'<input id="projectRangeMax" type="number" step="any"></label>'+
  '<label class="stacked">'+t('Единица границ|Range unit|范围单位')+'<select id="projectRangeUnit"></select></label>'+
  '<label class="stacked">'+t('Единица абсолютных допусков|Unit for absolute tolerances|绝对容差单位')+
  '<select id="projectRangeLimitUnit"></select></label>'+rangeLimitFields('up')+rangeLimitFields('down')+
  '<button type="submit" id="projectRangeSave">'+t('Сохранить диапазон|Save range|保存范围')+'</button>'+
  '<button type="button" id="projectRangeDelete">'+t('Удалить диапазон|Delete range|删除范围')+'</button></form>'+
  '<p id="projectRangeStatus" role="status"></p></details>'+
  '<div class="row">'+
  '<button type="button" id="projectTemplateExport">'+t('Экспорт шаблона JSON|Export template JSON|导出 JSON 模板')+'</button>'+
  '<button type="button" id="projectTemplateUndo" disabled>'+t('Отменить последний импорт шаблона|Undo last template import|撤销上次模板导入')+'</button>'+
  '<label class="stacked">'+t('Файл шаблона допусков|Tolerance template file|容差模板文件')+
  '<input id="projectTemplateInput" type="file" accept=".json,application/json"></label></div>'+
  '<p id="projectTemplateStatus" role="status"></p>'+
  '<fieldset id="projectTemplateScope" hidden><legend>'+t('Импорт шаблона|Template import|模板导入')+'</legend>'+
  '<label class="stacked">'+t('Режим импорта|Import mode|导入模式')+'<select id="projectTemplateMode">'+
  '<option value="selected">'+t('Выборочный импорт|Import selected|选择性导入')+'</option>'+
  '<option value="replace">'+t('Заменить все допуски|Replace all tolerances|替换全部容差')+'</option></select></label>'+
  '<p id="projectTemplateHint"></p><div id="projectTemplateChecks"></div>'+
  '<div id="projectTemplatePreview" class="sample-result-table" aria-live="polite"></div>'+
  '<section id="projectTemplateResult" aria-labelledby="projectTemplateResultTitle" hidden>'+
  '<h4 id="projectTemplateResultTitle">'+t('Итоговые диапазоны после импорта|Resulting ranges after import|导入后的最终范围')+'</h4>'+
  '<div class="sample-result-table" aria-live="polite"><table><thead><tr>'+
  '<th scope="col">'+t('Столбец|Column|列')+'</th><th scope="col">'+t('Границы и допуски|Bounds and tolerances|边界和容差')+'</th>'+
  '</tr></thead><tbody id="projectTemplateResultRows"></tbody></table></div></section>'+
  '<button type="button" id="projectTemplateApply" disabled>'+t('Применить шаблон|Apply template|应用模板')+'</button></fieldset></details>'+
  '<details id="projectCsvExchange" hidden><summary>'+t('Перенос наборов CSV|Transfer CSV settings sets|迁移 CSV 设置集')+'</summary>'+
  '<div class="row"><button id="projectCsvPresetExport" type="button" disabled>'+
  t('Экспорт наборов · JSON|Export sets · JSON|导出设置集 · JSON')+'</button>'+
  '<label class="stacked">'+t('Импорт наборов · JSON|Import sets · JSON|导入设置集 · JSON')+
  '<input id="projectCsvPresetInput" type="file" accept=".json,application/json"></label></div>'+
  '<p id="projectCsvExchangeStatus" role="status"></p></details>'+
  '<details id="projectHistory" hidden><summary>'+t('История пересчётов|Recalculation history|重新计算历史')+'</summary>'+
  '<label class="stacked">'+t(referenceLabel)+'<select id="projectReferenceSelect" disabled></select></label>'+
  '<div class="row"><label class="stacked">'+t('Открыть отчёт|Open report|打开报告')+'<select id="projectHistorySelect"></select></label>'+
  '<label class="stacked">'+t('Сравнить с запуском|Compare with run|与运行比较')+'<select id="projectHistoryBaseline"></select></label></div>'+
  '<div class="row"><button id="projectCompare" type="button" disabled>'+t('Сравнить отчёты|Compare reports|比较报告')+'</button>'+
  '<button id="projectCompareDownload" type="button" disabled>'+t('Скачать сравнение · JSON|Download comparison · JSON|下载比较 · JSON')+'</button></div>'+
  '<fieldset id="projectCsvFilters" hidden><legend>'+t('Экспорт превышений|Export exceedances|导出超限项')+'</legend>'+
  '<div class="row"><label class="stacked">'+t('Набор настроек CSV|CSV settings set|CSV 设置集')+
  '<select id="projectCsvPreset"></select></label>'+
  '<label class="stacked">'+t('Название набора|Set name|设置集名称')+'<input id="projectCsvPresetName" maxlength="80"></label>'+
  '<button id="projectCsvCreatePreset" type="button" disabled>'+t('Сохранить как набор|Save as set|另存为设置集')+'</button>'+
  '<button id="projectCsvRenamePreset" type="button" disabled>'+t('Переименовать|Rename|重命名')+'</button>'+
  '<button id="projectCsvDuplicatePreset" type="button" disabled>'+t('Дублировать|Duplicate|复制')+'</button>'+
  '<button id="projectCsvDeletePreset" type="button" disabled>'+t('Удалить набор|Delete set|删除设置集')+'</button></div>'+
  '<div class="row"><label class="stacked">'+t('Методика|Method|方法')+'<select id="projectCsvMethod"></select></label>'+
  '<label class="stacked">'+t('Столбец|Column|列')+'<select id="projectCsvColumn"></select></label>'+
  '<label class="stacked">'+t('Направление отклонения|Deviation direction|偏差方向')+'<select id="projectCsvDirection">'+
  '<option value="">'+t('Оба направления|Both directions|两个方向')+'</option>'+
  '<option value="up">'+t('Вверх|Up|向上')+'</option><option value="down">'+t('Вниз|Down|向下')+'</option></select></label>'+
  '<label class="stacked">'+t('Сортировка|Sort by|排序方式')+'<select id="projectCsvSort">'+
  '<option value="">'+t('Порядок расчёта|Calculation order|计算顺序')+'</option>'+
  '<option value="absolute">'+t('Модуль отклонения ↓|Absolute deviation ↓|偏差绝对值 ↓')+'</option>'+
  '<option value="ratio">'+t('Отношение к допуску ↓|Ratio to tolerance ↓|偏差与容差之比 ↓')+'</option></select></label>'+
  '<label class="stacked">'+t('Мин. модуль отклонения (ед. строки)|Min. absolute deviation (row units)|最小偏差绝对值（行单位）')+
  '<input id="projectCsvMinAbs" type="number" step="any" min="0"></label>'+
  '<label class="stacked">'+t('Макс. модуль отклонения (ед. строки)|Max. absolute deviation (row units)|最大偏差绝对值（行单位）')+
  '<input id="projectCsvMaxAbs" type="number" step="any" min="0"></label>'+
  '<label class="stacked">'+t('Мин. отношение к допуску|Min. ratio to tolerance|最小偏差与容差之比')+
  '<input id="projectCsvMinRatio" type="number" step="any" min="0"></label>'+
  '<label class="stacked">'+t('Макс. отношение к допуску|Max. ratio to tolerance|最大偏差与容差之比')+
  '<input id="projectCsvMaxRatio" type="number" step="any" min="0"></label>'+
  '</div><p id="projectCsvPreviewCount" role="status"></p>'+
  '<div id="projectCsvPreviewTable" class="sample-result-table" hidden><table><thead><tr>'+
  ['Результат|Result|结果','Строка|Row|行','Столбец|Column|列','Единица|Unit|单位','Эталон|Reference|基准',
   'Результат расчёта|Computed|计算结果','Отклонение|Deviation|偏差','Предел|Limit|限值','Отношение к допуску|Ratio to tolerance|偏差与容差之比'].map(label=>'<th scope="col">'+t(label)+'</th>').join('')+
  '</tr></thead><tbody id="projectCsvPreviewRows"></tbody></table></div>'+
  '<div id="projectCsvPager" hidden><div class="row">'+
  '<button type="button" data-step="first">'+t('Первая|First|首页')+'</button>'+
  '<button type="button" data-step="previous">'+t('Назад|Previous|上一页')+'</button>'+
  '<label>'+t('Страница|Page|页码')+' <input id="projectCsvPage" type="number" min="1" step="1"></label>'+
  '<span id="projectCsvPageCount"></span>'+
  '<button type="button" data-step="next">'+t('Далее|Next|下一页')+'</button>'+
  '<button type="button" data-step="last">'+t('Последняя|Last|末页')+'</button></div></div>'+
  '<button id="projectCsvSave" type="button" disabled>'+t('Сохранить настройки CSV|Save CSV settings|保存 CSV 设置')+'</button>'+
  '<button id="projectCompareCsv" type="button" disabled>'+t('Скачать сверку с эталоном · CSV|Download reference comparison · CSV|下载基准比较 · CSV')+'</button></fieldset>'+
  '<p id="projectCompareCsvStatus" role="status"></p><p id="projectCompareStatus" role="status"></p><div id="projectReferenceToleranceReport" class="sample-result-table" hidden></div>'+
  '<div id="projectComparison" class="sample-result-table" hidden></div></details>'+
  '<div id="projectBatchFilters" hidden><div class="row">'+
  '<label hidden>'+t('Статус пересчёта|Recalculation status|重新计算状态')+' <select id="projectBatchFilter" aria-controls="projectBatchReport"></select></label>'+
  '<label>'+t('Образец, фаза, метод или файл|Sample, phase, method or file|样品、物相、方法或文件')+
  '<input type="search" id="projectBatchSearch" maxlength="160" aria-controls="projectBatchReport"></label>'+
  '<button type="button" id="projectBatchClear">'+t('Сбросить фильтры|Reset filters|重置筛选')+'</button></div>'+
  '<p id="projectBatchCount" role="status"></p></div>'+
  '<div id="projectBatchReport" class="sample-result-table" hidden></div></div><div id="projectResults"></div>'
 const audit=projectAudit($('#projectAudit'),updated=>{active=updated})
 audit.run.onclick=()=>audit.start(active)
 const select=$('#projectSelect'),name=$('#projectName'),message=$('#projectStatus'),items=$('#projectResults')
 const rename=$('#projectRename'),download=$('#projectExport'),picker=$('#projectImport')
 const query=$('#projectSearch'),hits=$('#projectSearchResults'),searchStatus=$('#projectSearchStatus')
 let active,projects=[],searchIndex,importId=0,renderId=0
 function showSearch(){
  hits.replaceChildren();hits.hidden=true;searchStatus.textContent=''
  const terms=projectSearchTerms(query.value)
  if(!terms.length)return
  searchIndex??=projectSearchIndex(projects)
  const found=searchIndex.filter(row=>terms.every(term=>row.text.includes(term)))
  if(!found.length){
   searchStatus.textContent=t('Подходящих результатов нет.|No matching results.|未找到匹配结果。')
   return
  }
  const visible=found.slice(0,50)
  searchStatus.textContent=t('Найдено|Found|找到')+' '+found.length+
   (found.length>visible.length?' · '+t('Показано|Showing|显示')+' '+visible.length:'')
  for(const {project,entry} of visible){
   const item=document.createElement('li'),button=document.createElement('button')
   button.type='button'
   button.textContent=project.name+' · '+t(projectMethods[entry.method])+' · '+entry.source
   button.onclick=async()=>{
    if(active?.id!==project.id){
     const changed=await change(state=>state.projects.some(row=>row.id===project.id)?{...state,active:project.id}:state)
     if(!changed||active?.id!==project.id)return
    }
    const detail=[...items.children].find(row=>row.dataset.resultId===entry.id)
    if(detail){
     detail.open=true
     detail.querySelector('summary').focus()
    }
   }
   item.append(button);hits.append(item)
  }
  hits.hidden=false
 }
 query.oninput=showSearch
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
  projects=state.projects;searchIndex=undefined
  select.replaceChildren(...state.projects.map(item=>new Option(item.name,item.id)))
  select.value=state.active||''
  audit.reset(active)
  select.disabled=rename.disabled=download.disabled=!active
  name.value=active?.name||''
  $('#projectTitle').textContent=active?.name||t('Создайте первый проект|Create your first project|创建第一个项目')
  items.replaceChildren()
  for(const entry of active?.results||[]){
   const detail=document.createElement('details'),summary=document.createElement('summary')
   detail.className='sample-result';detail.dataset.method=entry.method;detail.dataset.resultId=entry.id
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
    appendReplay(detail,entry,()=>({
     reference:SampleProject.runs(active).find(item=>item.id===active.referenceRunId),profile:active.referenceTolerances
    }))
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
  showSearch()
 }
 async function change(operation,files=[]){
  try{await ProjectStore.change(operation,files);await render();status('saved');return true}
  catch(error){status(error.message==='size'?'size':'storage');return false}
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
  try{imported=await SampleProject.unpack(file)}catch(error){
   if(picker.isConnected&&ticket===importId){
    status(error.message==='size'?'size':'invalid')
    const diagnosis=projectFileError(error)
    if(diagnosis)message.textContent=diagnosis
   }
   return
  }
  if(!picker.isConnected||ticket!==importId)return
  return change(state=>projectReplace(state,{...imported.project,id:projectId()}),imported.files)
 }
 download.onclick=async()=>{
  if(!active)return
  download.disabled=true
  try{saveProjectFile(await SampleProject.pack(active,ProjectStore.file),'analytics-studio-sample.asproj')}
  catch(error){
   status(error.message==='size'?'size':'storage')
   const diagnosis=projectFileError(error)
   if(diagnosis)message.textContent=diagnosis
  }finally{download.disabled=!active}
 }
 render().catch(()=>{rename.disabled=download.disabled=select.disabled=true;status('storage')})
}
