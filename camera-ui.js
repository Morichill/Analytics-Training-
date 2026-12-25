function cameraUI(){
 const T=t,language=['ru','en','zh'][lang.selectedIndex]
 const link='https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.260-245.pdf'
 const title=T('Калибровка длины камеры XRD–TEM|XRD–TEM camera length calibration|XRD–TEM 相机长度标定')
 view.insertAdjacentHTML('beforeend',`<details id="camera-calibration">
  <summary>${title}</summary>
  <form id="cameraForm" novalidate>
   <p id="cameraInstructions">${T('Введите не менее трёх пар для одних и тех же отражений. В каждой строке укажите угол 2θ в градусах и радиус от прямого пучка в TEM через пробел или точку с запятой.|Enter at least three pairs for the same reflections. On each line enter the 2θ angle in degrees and the TEM radius from the direct beam, separated by a space or semicolon.|至少输入三组对应于同一晶面族的测量值。每行输入 2θ 角（度）和从透射斑中心量得的 TEM 半径，以空格或分号分隔。')}</p>
   <div class="cameraSettings">
    ${number('cameraLambda',T('Длина волны XRD, Å|XRD wavelength, Å|XRD 波长，Å'),1.5406)}
    ${number('cameraKv',T('Напряжение TEM, кВ|TEM voltage, kV|TEM 加速电压，kV'),200)}
    ${number('cameraNominal',T('Номинальная длина, мм|Nominal camera length, mm|标称相机长度，mm'),500)}
    ${number('cameraTolerance',T('Допуск к медиане, %|Tolerance from median, %|相对中位数的容差，%'),1)}
    <label>${T('Единица радиуса|Radius unit|半径单位')}<select id="cameraUnit">
     <option value="mm">${T('мм|mm|mm')}</option><option value="px">${T('пиксели|pixels|像素')}</option>
    </select></label>
    ${number('cameraScale',T('Масштаб детектора, мм/пиксель|Detector scale, mm/pixel|探测器标尺，mm/像素'),.02)}
   </div>
   <label class="stacked">${T('Пары 2θ и радиуса|2θ and radius pairs|2θ 与半径配对')}
    <textarea id="cameraPairs" rows="6" spellcheck="false" aria-describedby="cameraInstructions"></textarea>
   </label>
   <div class="row cameraActions">
    <button class="primary" type="submit">${T('Рассчитать|Calculate|计算')}</button>
    <button id="cameraExample" type="button">${T('Пример Si|Si example|Si 示例')}</button>
    <button id="cameraReset" type="reset">${T('Сбросить|Reset|重置')}</button>
    <button id="cameraCsv" type="button" disabled>↓ CSV</button>
   </div>
   <p id="cameraSource" hidden>${T('Углы XRD взяты из таблицы NIST. Радиусы TEM смоделированы, в одном намеренно внесена ошибка.|XRD angles are from the NIST table. TEM radii are simulated, with one deliberate error.|XRD 角取自 NIST 表格。TEM 半径为模拟值，其中一项有意加入误差。')} <a href="${link}" target="_blank" rel="noopener">NIST SRM 640g</a></p>
  </form>
  <p id="cameraStatus" role="status"></p>
  <div id="cameraRows"></div>
 </details>`)
 const form=$('#cameraForm'),source=$('#cameraSource'),input=$('#cameraPairs'),output=$('#cameraStatus'),table=$('#cameraRows')
 const val=id=>$('#camera'+id).valueAsNumber
 const format=(value,digits=3)=>value.toLocaleString(language,{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:false})
 const formatValue=value=>Number.isFinite(value)?format(value,4):'—'
 const csv=$('#cameraCsv')
 let result,settings,unit
 function clearResult(){
  result=null
  output.textContent=''
  delete output.dataset.state
  delete output.dataset.length
  table.replaceChildren()
  csv.disabled=true
 }
 function showScale(){
  $('#cameraScale').parentElement.hidden=$('#cameraUnit').value!=='px'
 }
 function reset(){
  for(const field of form.querySelectorAll('input,textarea'))field.value=field.defaultValue
  $('#cameraUnit').value='mm'
  source.hidden=true;showScale();clearResult()
 }
 function example(){
  const peakAngles=[28.441,47.301,56.120,69.127,76.373]
  const order=[3,8,11,16,19],lattice=5.431109
  const e=crystalGeometry.wavelength(200)
  reset()
  $('#cameraLambda').value=1.5405929
  $('#cameraUnit').value='px'
  showScale()
  input.value=peakAngles.map((angle,index)=>{
   const d=lattice/Math.sqrt(order[index])
   const radius=525*Math.tan(2*Math.asin(e/(2*d)))/.02
   return format(angle)+' ; '+format(radius*(index===3?1.12:1))
  }).join('\n')
  source.hidden=false
 }
 form.oninput=()=>{
  source.hidden=true
  showScale()
  clearResult()
 }
 form.onreset=e=>{e.preventDefault();reset()}
 form.onsubmit=e=>{
  e.preventDefault()
  clearResult()
  unit=$('#cameraUnit').value
  settings={kv:val('Kv'),lambda:val('Lambda'),scale:unit==='px'?val('Scale'):1,
   nominal:val('Nominal'),tolerance:val('Tolerance')}
  const pairs=input.value.split(/\r?\n/).flatMap((text,index)=>{
   if(!text.trim())return []
   const values=text.trim().split(/[;\s]+/).map(x=>/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(x)?Number(x.replace(',','.')):NaN)
   const [angle,radius]=values.length===2?values:[NaN,NaN]
   return [{line:index+1,angle,radius}]
  })
  result=crystalGeometry.calibrateCamera(pairs,settings)
  const {status,line,rows,length,deviation,accepted,min,max}=result
  output.dataset.state=status
  const messages={
   settings:'Проверьте параметры. Допуск должен быть больше 0 и не выше 10 %.|Check the parameters. Tolerance must be greater than 0 and at most 10%.|请检查参数。容差须大于 0 且不超过 10%。',
   insufficient:'Нужны минимум три разные пары.|At least three distinct pairs are required.|至少需要三组不同的配对。',
   invalid:'Проверьте угол и радиус в строке|Check the angle and radius on line|请检查该行的角度与半径',
   duplicate:'Угол или радиус повторяется в строке|An angle or radius is repeated on line|该行重复使用了角度或半径',
   disagree:'Три пары и большинство всех строк должны согласоваться. Проверьте соответствие отражений, радиусы и масштаб.|At least three pairs and a majority of all rows must agree. Check the reflection assignments, radii, and scale.|至少三组配对且超过半数的数据须一致。请核对反射配对、半径和标尺。'
  }
  if(status==='calibrated'){
   output.dataset.length=length
   output.textContent=T('Эффективная длина камеры|Effective camera length|有效相机长度')+' · '+format(length,2)+' '+T('мм|mm|mm')+
    ' · ΔL/L₀ '+format(deviation,2)+' % · '+T('Согласованные пары|Agreeing pairs|一致配对')+' '+accepted+'/'+rows.length+
    ' · '+T('Диапазон согласованных L|Range of agreeing L|一致 L 的范围')+' '+format(min,2)+'–'+format(max,2)+' '+T('мм|mm|mm')
   csv.disabled=false
  }else output.textContent=T(messages[status])+(line?' '+line:'')
  if(!rows)return
  const measurement=unit==='px'?'R (px)':'R (mm)'
  const header=['#','2θ (°)',measurement,'d (Å)','L (mm)','ΔL (%)',T('Проверка|Check|检查')]
  table.innerHTML='<table><thead><tr>'+header.map(cell=>'<th scope="col">'+cell+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(row=>'<tr data-agrees="'+row.agrees+'">'+[row.line,format(row.angle),format(row.radius),format(row.d,5),
    formatValue(row.length),formatValue(row.delta),T(row.agrees?'Согласуется|Agrees|一致':'Вне допуска|Out of tolerance|超出容差')]
     .map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 $('#cameraExample').onclick=()=>{
  example()
  form.requestSubmit()
 }
 csv.onclick=()=>{
  if(result?.status!=='calibrated')return
  const {kv,lambda,scale,nominal,tolerance}=settings
  const header='line,angle_deg,tem_radius,radius_unit,radius_mm,d_A,pair_length_mm,delta_pct,agrees,voltage_kV,xrd_wavelength_A,mm_per_input_unit,nominal_length_mm,tolerance_pct,estimated_length_mm'
  const lines=result.rows.map(row=>[row.line,row.angle,row.radius,unit,row.converted,row.d,row.length,row.delta,row.agrees,
   kv,lambda,scale,nominal,tolerance,result.length].join(','))
  const url=URL.createObjectURL(new Blob([[header,...lines].join('\n')],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='XRD-TEM-camera-calibration.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 reset()
}
