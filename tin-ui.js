function tinUI(){
 const T=t,M=TiNLab
 const title=T('EDS и XRD · TiNₓ|EDS and XRD · TiNₓ|EDS 与 XRD · TiNₓ')
 const heading=text=>'<h2>'+T(text)+'</h2>'
 const btn=(id,text)=>'<button type="button" id="'+id+'">'+T(text)+'</button>'
 const num=(id,label)=>number(id,T(label),'')
 const hkls=Object.keys(M.families).sort((a,b)=>M.families[a]-M.families[b])
 const cases={
  match:'Согласованные данные|Consistent data|相容数据',
  shift:'Сдвиг всех пиков|All peaks shifted|全部峰位偏移',
  mismatch:'Один выбивающийся пик|One inconsistent peak|单个异常峰',
  single:'Только один пик|Only one peak|仅一个峰',
  film:'Опубликованная плёнка · 100 Па|Published film · 100 Pa|文献薄膜 · 100 Pa'
 }
 $('.toolbar').textContent=title
 left.innerHTML=heading('Учебный пример|Practice example|练习示例')+
  '<label class="stacked">'+T('Набор данных|Data set|数据集')+'<select id="tinExample">'+
  Object.entries(cases).map(([id,text])=>'<option value="'+id+'">'+T(text)+'</option>').join('')+'</select></label>'+
  btn('tinReset','Загрузить заново|Reload example|重新载入示例')+
  heading('Состав EDS|EDS composition|EDS 成分')+
  num('tinTi','Ti, ат.%|Ti, at.%|Ti，原子百分比')+num('tinN','N, ат.%|N, at.%|N，原子百分比')+
  num('tinO','O, ат.%|O, at.%|O，原子百分比')+num('tinU','Допуск EDS, п.п.|EDS allowance, at.% points|EDS 容差，百分点')+
  '<p>'+T('Укажите атомные доли Ti и N. Оставьте O или допуск пустым, если он неизвестен.|Enter Ti and N atomic percentages. Leave O or the allowance blank if unknown.|输入 Ti 和 N 的原子百分比。氧含量或容差未知时可以留空。')+'</p>'
 view.innerHTML=heading('Пики XRD|XRD peaks|XRD 峰位')+
  '<div class="tinInputGrid">'+num('tinWave','Длина волны, Å|Wavelength, Å|波长，Å')+
  num('tinTol','Допуск 2θ, °|2θ allowance, °|2θ 容差，°')+'</div>'+
  '<p>'+T('Введите 2θ для известных индексов. Неизмеренные линии оставьте пустыми.|Enter 2θ for indexed peaks. Leave unmeasured lines blank.|输入已标定峰的 2θ。未测谱线留空。')+'</p>'+
  '<div class="tinInputGrid">'+hkls.map(hkl=>num('tinPeak'+hkl,'('+hkl+') · 2θ (°)')).join('')+'</div>'+
  '<div id="tinPeaks"></div>'+heading('Интервалы N/Ti|N/Ti intervals|N/Ti 区间')+
  '<div id="tinIntervals"></div>'+btn('tinCsv','↓ CSV')
 right.innerHTML=heading('Совместная оценка|Combined assessment|联合评估')+
  '<p id="tinOrigin"></p><p id="tinStatus" role="status"></p><div id="tinSummary"></div>'+
  '<p>'+T('Линии N K и Ti L перекрываются в EDS. В XRD сдвиг пиков может быть вызван деформацией. Сопоставление интервалов проверяет совместимость с моделью объёмного кубического TiNₓ.|N K and Ti L lines overlap in EDS. Strain can shift the XRD peaks. Comparing intervals tests compatibility with the bulk cubic TiNₓ model.|EDS 中 N K 与 Ti L 谱线重叠。应变可使 XRD 峰位偏移。比较区间可检验数据与体相立方 TiNₓ 模型的相容性。')+'</p>'
 const status=$('#tinStatus'),download=$('#tinCsv'),preset=$('#tinExample')
 const value=id=>$('#'+id).value===''?null:$('#'+id).valueAsNumber
 const format=(x,n=4)=>Number.isFinite(x)?x.toFixed(n):'—'
 const range=(values,n=3)=>values?values.map(x=>format(x,n)).join(' – '):'—'
 const messages={
  compatible:'Интервалы пересекаются. Данные совместимы с моделью δ‑TiNₓ.|The intervals overlap and are compatible with the δ‑TiNₓ model.|区间重叠，数据与 δ‑TiNₓ 模型相容。',
  conditional:'Интервалы пересекаются. Данные по кислороду отсутствуют.|The intervals overlap. Oxygen data are missing.|区间重叠，但缺少氧含量数据。',
  oxygen:'Обнаружен кислород. Бинарная калибровка Ti–N неприменима к общему составу.|Oxygen was reported. The binary Ti–N calibration does not apply to the overall composition.|检测到氧。Ti–N 二元标定不适用于总体成分。',
  outside:'Измерения выходят за пределы калибровки δ‑TiNₓ.|Measurements are outside the δ‑TiNₓ calibration range.|测量结果超出 δ‑TiNₓ 标定范围。',
  inconsistent:'Для введённых пиков нет общего параметра решётки в пределах допуска.|The indexed peaks have no common lattice parameter within the allowance.|在所设容差内，这些峰没有共同的晶格参数。',
  insufficient:'Для сравнения введите как минимум два индексированных пика.|Enter at least two indexed peaks for comparison.|至少输入两个已标定的峰进行比较。',
  'insufficient-eds':'Укажите допуск EDS, чтобы сравнить интервалы.|Enter an EDS allowance to compare intervals.|输入 EDS 容差以比较区间。',
  discordant:'Интервалы не пересекаются. Проверьте индексирование, деформацию и состав.|The intervals do not overlap. Check indexing, strain and composition.|区间不重叠。请检查指标化、应变和成分。',
  invalid:'Проверьте атомные доли, длину волны и допуски.|Check atomic percentages, wavelength and allowances.|请检查原子百分比、波长和容差。'
 }
 let csv='',origin='entered',snapshot
 const project=projectCapture(download.parentElement,'tinProject',()=>snapshot)
 function report(){
  const input={ti:value('tinTi'),n:value('tinN'),o:value('tinO'),u:value('tinU')}
  const wave=value('tinWave'),tol=value('tinTol')
  const peaks=Object.fromEntries(hkls.map(hkl=>[hkl,value('tinPeak'+hkl)]))
  const e=M.eds(input),x=M.xrd(peaks,wave,tol),r=M.compare(e,x)
  status.dataset.state=r.status
  status.textContent=T(messages[r.status])
  $('#tinSummary').innerHTML='<p><strong>EDS · N/Ti</strong> '+format(e?.x,3)+'</p>'+
   '<p><strong>XRD · a (Å)</strong> '+range(x.common,4)+'</p>'+
   (x.clipped?'<p>'+T('Показана часть интервала внутри калибровки.|Shown interval is clipped to the calibration range.|仅显示标定范围内的区间。')+'</p>':'')
  const headers=['hkl','2θ (°)','a (Å)',T('Интервал a, Å|a interval, Å|a 区间，Å')]
  $('#tinPeaks').innerHTML=x.rows.length?'<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+
   '</tr></thead><tbody>'+x.rows.map(row=>'<tr><td>'+row.hkl+'</td><td>'+format(row.measured,3)+'</td><td>'+
    format(row.a)+'</td><td>'+range(row.range,4)+'</td></tr>').join('')+'</tbody></table>':''
  const intervals=[
   [T('Калибровка|Calibration|标定范围'),M.domain,'calibration'],
   ['EDS',e?.range,'eds'],
   ['XRD',x.range,'xrd'],
   [T('Пересечение|Overlap|交集'),r.range,'overlap']
  ]
  const base=[.4,1.1],scale=n=>100*Math.max(0,Math.min(1,(n-base[0])/(base[1]-base[0])))
  $('#tinIntervals').innerHTML=intervals.map(([name,values,key])=>{
   const bar=values&&values[1]>=base[0]&&values[0]<=base[1]?
    '<i style="left:'+scale(values[0])+'%;width:'+Math.max(.5,scale(values[1])-scale(values[0]))+'%"></i>':''
   return '<div class="tinInterval" data-interval="'+key+'"><span>'+name+'</span><span class="tinTrack" aria-hidden="true">'+bar+
    '</span><strong>'+range(values)+'</strong></div>'
  }).join('')
  const header='status,ti_at_percent,n_at_percent,o_at_percent,eds_allowance_points,eds_ratio,eds_min,eds_max,wavelength_angstrom,angle_allowance_deg,hkl,angle_deg,a_angstrom,a_min,a_max,xrd_x_min,xrd_x_max,overlap_min,overlap_max,origin'
  csv=[header,...x.rows.map(p=>[r.status,input.ti,input.n,input.o,input.u,e?.x,...(e?.range||['','']),wave,tol,p.hkl,
   p.measured,p.a,...p.range,...(x.range||['','']),...(r.range||['','']),origin].join(','))].join('\n')+'\n'
  project.disabled=download.disabled=!e||!x.rows.length||x.status==='invalid'
  const params={input,wave,tol,peaks,origin}
  snapshot=project.disabled?null:ProjectAnalysis.capture('tin','TiNₓ · '+origin,params,ProjectAnalysis.tin(params,e,x,r))
 }
 function load(){
  origin=preset.value
  const data=M.example(origin)
  for(const [suffix,datum] of Object.entries({Ti:data.eds.ti,N:data.eds.n,O:data.eds.o,U:data.eds.u,Wave:data.wavelength,Tol:data.tolerance})){
   $('#tin'+suffix).value=datum===null?'':Number(datum.toFixed(suffix==='Wave'?5:4))
  }
  for(const hkl of hkls)$('#tinPeak'+hkl).value=data.peaks[hkl]?.toFixed(origin==='film'?2:4)??''
  $('#tinOrigin').textContent=preset.value==='film'?
   T('Опубликованные STEM‑EDX и XRD при 100 Па. Пик (200) восстановлен из параметра решётки на графике.|Published STEM‑EDX and XRD at 100 Pa. The (200) peak is reconstructed from the plotted lattice parameter.|文献中的 100 Pa STEM‑EDX 与 XRD 数据。(200) 峰位由图中晶格参数换算。'):
   T('Расчётный учебный пример.|Synthetic practice example.|模拟练习数据。')
  report()
 }
 preset.onchange=load;$('#tinReset').onclick=load
 for(const input of document.querySelectorAll('input[id^=tin]'))input.oninput=()=>{
  origin='entered'
  $('#tinOrigin').textContent=T('Введённые данные.|Entered data.|输入数据。')
  report()
 }
 download.onclick=()=>{
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  const link=document.createElement('a');link.href=url;link.download='tin-eds-xrd.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 load()
}
