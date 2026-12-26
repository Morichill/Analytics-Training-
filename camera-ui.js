function cameraUI(){
 const T=t,language=['ru','en','zh'][lang.selectedIndex]
 const link='https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.260-245.pdf'
 const title=T('Калибровка длины камеры XRD–TEM|XRD–TEM camera length calibration|XRD–TEM 相机长度标定')
 view.insertAdjacentHTML('beforeend',`<details id="camera-calibration">
  <summary>${title}</summary>
  <form id="cameraForm" novalidate>
   <p id="cameraInstructions">${T('Введите не менее трёх пар для одних и тех же отражений. В каждой строке укажите 2θ в градусах или d в Å, затем радиус TEM от прямого пучка. Разделитель — пробел или точка с запятой.|Enter at least three pairs for the same reflections. Each line contains 2θ in degrees or d in Å, followed by the TEM radius from the direct beam. Separate values with a space or semicolon.|至少输入三组对应于同一晶面族的数据。每行输入 2θ 角（度）或晶面间距 d（Å），以及从透射斑中心量得的 TEM 半径，以空格或分号分隔。')}</p>
   <div class="cameraSettings">
    <label>${T('Данные XRD|XRD input|XRD 输入')}<select id="cameraInput">
     <option value="angle">2θ (°)</option><option value="spacing">d (Å)</option>
    </select></label>
    ${number('cameraLambda',T('Длина волны XRD, Å|XRD wavelength, Å|XRD 波长，Å'),1.5406)}
    ${number('cameraKv',T('Напряжение TEM, кВ|TEM voltage, kV|TEM 加速电压，kV'),200)}
    ${number('cameraNominal',T('Опорная длина L₀, мм|Reference length L₀, mm|参考相机长度 L₀，mm'),500)}
    ${number('cameraTolerance',T('Допуск к медиане, %|Tolerance from median, %|相对中位数的容差，%'),1)}
    <label>${T('Единица радиуса|Radius unit|半径单位')}<select id="cameraUnit">
     <option value="mm">${T('мм|mm|mm')}</option><option value="px">${T('пиксели|pixels|像素')}</option>
    </select></label>
    ${number('cameraScale',T('Масштаб детектора, мм/пиксель|Detector scale, mm/pixel|探测器标尺，mm/像素'),.02)}
   </div>
   <label class="stacked">${T('Пары XRD и TEM|XRD and TEM pairs|XRD 与 TEM 配对')}
    <textarea id="cameraPairs" rows="6" spellcheck="false" aria-describedby="cameraInstructions"></textarea>
   </label>
   <div class="row cameraActions">
    <button class="primary" type="submit">${T('Рассчитать|Calculate|计算')}</button>
    <button id="cameraExample" type="button">${T('Пример Si|Si example|Si 示例')}</button>
    <button id="cameraEpidote" type="button">${T('Эпидот · эксперимент|Epidote · experiment|绿帘石 · 实验')}</button>
    <button id="cameraNatrolite" type="button">${T('Натролит · эксперимент|Natrolite · experiment|钠沸石 · 实验')}</button>
    <button id="cameraReset" type="reset">${T('Сбросить|Reset|重置')}</button>
    <button id="cameraCsv" type="button" disabled>↓ CSV</button>
   </div>
   <p id="cameraSource" hidden>${T('Углы XRD взяты из таблицы NIST. Радиусы TEM смоделированы, в одном намеренно внесена ошибка.|XRD angles are from the NIST table. TEM radii are simulated, with one deliberate error.|XRD 角取自 NIST 表格。TEM 半径为模拟值，其中一项有意加入误差。')} <a href="${link}" target="_blank" rel="noopener">NIST SRM 640g</a></p>
   <p id="cameraEpidoteSource" hidden>${T('d из рентгеновской ячейки эпидота. Радиусы измерены на TEM-кадре другого фрагмента того же исходного кристалла. Опора 352 мм взята из параметров обработки REDp.|d from the X-ray unit cell of epidote. TEM radii were measured on another fragment of the same original crystal. The 352 mm reference comes from REDp processing settings.|d 由绿帘石的 X 射线晶胞参数计算。TEM 半径测自同一原始晶体的另一碎片。352 mm 的参考值来自 REDp 处理参数。')}
    <a href="https://journals.iucr.org/m/issues/2026/02/00/vq5008/index.html" target="_blank" rel="noopener">IUCrJ</a> ·
    <a href="https://zenodo.org/records/10707646" target="_blank" rel="noopener">NanED</a></p>
   <p id="cameraNatroliteSource" hidden>${T('d из рентгеновской ячейки натролита. Радиусы измерены на TEM-кадре другой части той же партии. Опора рассчитана по масштабу обработки PETS2.|d from the X-ray unit cell of natrolite. TEM radii were measured on a separate fragment from the same batch. The reference is based on the PETS2 processing scale.|d 由钠沸石的 X 射线晶胞参数计算。TEM 半径测自同一批次的另一碎片。参考值由 PETS2 处理时使用的标尺换算。')}
    <a href="https://journals.iucr.org/m/issues/2026/02/00/vq5008/index.html" target="_blank" rel="noopener">IUCrJ</a> ·
    <a href="https://zenodo.org/records/7629237" target="_blank" rel="noopener">NanED</a></p>
  </form>
  <p id="cameraStatus" role="status"></p>
  <details id="cameraSeriesChecks" hidden>
   <summary>${T('Проверка поправки по азимуту|Azimuth correction validation|方位角校正验证')}</summary>
   <p id="cameraSeriesNotes"></p>
   <table>
    <thead><tr>
     <th scope="col">${T('Метод|Method|方法')}</th>
     <th scope="col">${T('Ошибка радиусов RMS, %|Radius RMS error, %|半径均方根误差，%')}</th>
     <th scope="col">${T('В пределах 2%|Within 2%|误差不超过 2%')}</th>
    </tr></thead>
    <tbody></tbody>
   </table>
  </details>
  <div id="cameraRows"></div>
 </details>`)
 const form=$('#cameraForm'),source=$('#cameraSource'),input=$('#cameraPairs'),output=$('#cameraStatus'),table=$('#cameraRows')
 const val=id=>$('#camera'+id).valueAsNumber
 const format=(value,digits=3)=>value.toLocaleString(language,{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:false})
 const formatValue=value=>Number.isFinite(value)?format(value,4):'—'
 const csv=$('#cameraCsv'),epidoteSource=$('#cameraEpidoteSource'),natroliteSource=$('#cameraNatroliteSource')
 const checks=$('#cameraSeriesChecks')
 const saveProject=projectCapture(csv.parentElement,'cameraProject',()=>snapshot())
 let result,settings,unit,activeSample
 function clearSource(){
  source.hidden=epidoteSource.hidden=natroliteSource.hidden=true
  checks.hidden=true
  checks.open=false
  activeSample=null
 }
 function clearResult(){
  result=null
  output.textContent=''
  delete output.dataset.state
  delete output.dataset.length
  table.replaceChildren()
  csv.disabled=saveProject.disabled=true
 }
 function showInputs(){
  $('#cameraScale').parentElement.hidden=$('#cameraUnit').value!=='px'
  $('#cameraLambda').parentElement.hidden=$('#cameraInput').value==='spacing'
 }
 function reset(){
  for(const field of form.querySelectorAll('input,textarea'))field.value=field.defaultValue
  $('#cameraUnit').value='mm';$('#cameraInput').value='angle'
  clearSource();showInputs();clearResult()
 }
 function example(){
  const peakAngles=[28.441,47.301,56.120,69.127,76.373]
  const order=[3,8,11,16,19],lattice=5.431109
  const e=crystalGeometry.wavelength(200)
  reset()
  $('#cameraLambda').value=1.5405929
  $('#cameraUnit').value='px'
  showInputs()
  input.value=peakAngles.map((angle,index)=>{
   const d=lattice/Math.sqrt(order[index])
   const radius=525*Math.tan(2*Math.asin(e/(2*d)))/.02
   return format(angle)+' ; '+format(radius*(index===3?1.12:1))
  }).join('\n')
  source.hidden=false
 }
 form.oninput=()=>{
  clearSource()
  showInputs()
  clearResult()
 }
 form.onreset=e=>{e.preventDefault();reset()}
 form.onsubmit=e=>{
  e.preventDefault()
  clearResult()
  unit=$('#cameraUnit').value
  const inputKind=$('#cameraInput').value,spacing=inputKind==='spacing'
  settings={input:inputKind,kv:val('Kv'),lambda:spacing?undefined:val('Lambda'),scale:unit==='px'?val('Scale'):1,
   nominal:val('Nominal'),tolerance:val('Tolerance')}
  const pairs=input.value.split(/\r?\n/).flatMap((text,index)=>{
   if(!text.trim())return []
   const values=text.trim().split(/[;\s]+/).map(x=>/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(x)?Number(x.replace(',','.')):NaN)
   const [reference,radius]=values.length===2?values:[NaN,NaN]
   return [{line:index+1,[spacing?'d':'angle']:reference,radius}]
  })
  result=crystalGeometry.calibrateCamera(pairs,settings)
  const {status,line,rows,length,deviation,accepted,min,max}=result
  output.dataset.state=status
  const messages={
   settings:'Проверьте параметры. Допуск должен быть больше 0 и не выше 10 %.|Check the parameters. Tolerance must be greater than 0 and at most 10%.|请检查参数。容差须大于 0 且不超过 10%。',
   insufficient:'Нужны минимум три разные пары.|At least three distinct pairs are required.|至少需要三组不同的配对。',
   invalid:'Проверьте значение XRD и радиус TEM в строке|Check the XRD value and TEM radius on line|请检查该行的 XRD 数值和 TEM 半径',
   duplicate:'Значение XRD или радиус TEM повторяется в строке|An XRD value or TEM radius is repeated on line|该行重复使用了 XRD 数值或 TEM 半径',
   disagree:'Три пары и большинство всех строк должны согласоваться. Проверьте соответствие отражений, радиусы и масштаб.|At least three pairs and a majority of all rows must agree. Check the reflection assignments, radii, and scale.|至少三组配对且超过半数的数据须一致。请核对反射配对、半径和标尺。'
  }
  if(status==='calibrated'){
   output.dataset.length=length
   output.textContent=T('Эффективная длина камеры|Effective camera length|有效相机长度')+' · '+format(length,2)+' '+T('мм|mm|mm')+
    ' · ΔL/L₀ '+format(deviation,2)+' % · '+T('Согласованные пары|Agreeing pairs|一致配对')+' '+accepted+'/'+rows.length+
    ' · '+T('Диапазон согласованных L|Range of agreeing L|一致 L 的范围')+' '+format(min,2)+'–'+format(max,2)+' '+T('мм|mm|mm')
   csv.disabled=saveProject.disabled=false
  }else output.textContent=T(messages[status])+(line?' '+line:'')
  if(!rows)return
  const measurement=unit==='px'?'R (px)':'R (mm)'
  const families=activeSample?.pairs
  const header=['#',...(families?['hkl']:[]),...(spacing?[]:['2θ (°)']),measurement,'d (Å)','L (mm)','ΔL (%)',T('Проверка|Check|检查')]
  table.innerHTML='<table><thead><tr>'+header.map(cell=>'<th scope="col">'+cell+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(row=>'<tr data-agrees="'+row.agrees+'">'+[row.line,...(families?[families[row.line-1].hkl.join(' ')]:[]),...(spacing?[]:[format(row.angle)]),format(row.radius),format(row.d,5),
    formatValue(row.length),formatValue(row.delta),T(row.agrees?'Согласуется|Agrees|一致':'Вне допуска|Out of tolerance|超出容差')]
     .map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 $('#cameraExample').onclick=()=>{
  example()
  form.requestSubmit()
 }
 function showSeries(sample){
  const summary=cameraSeries[sample],epi=sample==='epidote'
  const note=T('Коэффициенты рассчитаны по кадру {fit}. Проверка: {held} других кадров без повторной подгонки.|Coefficients were fitted on frame {fit} and tested on {held} other frames without refitting.|用第 {fit} 帧拟合系数，再用其余 {held} 帧验证，验证时不重新拟合。')
   .replace('{fit}',summary.training).replace('{held}',summary.frames)
  $('#cameraSeriesNotes').textContent=note
  const entries=epi?[
   [T('Опора REDp|REDp reference|REDp 参考值')+' · '+format(summary.processingLength,2),summary.processing],
   [T('Масштаб по объёму ячейки XRD|Scale from XRD cell volume|按 XRD 晶胞体积换算')+' · '+format(summary.volumeLength,2),summary.volume],
   [T('Среднее по азимуту|Azimuthal mean|方位角平均值')+' · '+format(summary.angularLength,2),summary.scalar]
  ]:[
   [T('Постоянная длина|Fixed camera length|固定相机长度'),summary.scalar],
   [T('Среднее по азимуту|Azimuthal mean|方位角平均值'),summary.angularMean],
   [T('Перенос поправки эпидота|Transferred epidote correction|套用绿帘石校正系数'),summary.transferred]
  ]
  entries.push([T('Длина с поправкой по азимуту|Azimuth-corrected length|方位角校正后的长度'),summary.directional])
  checks.querySelector('tbody').innerHTML=entries.map(([label,[error,within,total]])=>
   '<tr><th scope="row">'+label+'</th><td>'+format(error,2)+'</td><td>'+within+'/'+total+'</td></tr>').join('')
  checks.hidden=false
 }
 function loadExperimental(dataset,provenance,sample){
  reset()
  activeSample=dataset
  const {kv,scale,nominal,tolerance,pairs}=dataset
  $('#cameraInput').value='spacing'
  $('#cameraUnit').value='px'
  for(const [id,value] of Object.entries({Kv:kv,Scale:scale,Nominal:nominal,Tolerance:tolerance}))$('#camera'+id).value=value
  showInputs()
  input.value=pairs.map(row=>format(row.d,6)+' ; '+format(row.radius,4)).join('\n')
  provenance.hidden=false
  showSeries(sample)
  form.requestSubmit()
 }
 $('#cameraEpidote').onclick=()=>loadExperimental(cameraEpidote,epidoteSource,'epidote')
 $('#cameraNatrolite').onclick=()=>loadExperimental(cameraNatrolite,natroliteSource,'natrolite')
 function snapshot(){
  if(result?.status!=='calibrated')return
  const {kv,lambda,scale,nominal,tolerance}=settings
  const header='line,angle_deg,tem_radius,radius_unit,radius_mm,d_A,pair_length_mm,delta_pct,agrees,voltage_kV,xrd_wavelength_A,mm_per_input_unit,nominal_length_mm,tolerance_pct,estimated_length_mm,xrd_input,hkl'
  const rows=result.rows.map(row=>[row.line,row.angle??null,row.radius,unit,row.converted,row.d,row.length,row.delta,row.agrees,
   kv,lambda??null,scale,nominal,tolerance,result.length,settings.input,
   activeSample?.pairs[row.line-1].hkl.join(' ')??''])
  const origin=activeSample===cameraEpidote?'NanED · Epidote':activeSample===cameraNatrolite?'NanED · Natrolite':source.hidden?'Manual pairs':'Si · NIST / simulated TEM'
  return {method:'camera',source:origin,columns:header.split(','),rows}
 }
 csv.onclick=()=>{
  const {columns,rows}=snapshot(),header=columns.join(','),lines=rows.map(row=>row.join(','))
  const url=URL.createObjectURL(new Blob([[header,...lines].join('\n')],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='XRD-TEM-camera-calibration.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 reset()
}
