function sicUI(){
 const T=t,S=SiC,names=Object.keys(S.cells),colors=['#68d9ff','#ffc76c','#f69eba']
 const title=T('Политипы SiC|SiC polytypes|SiC 多型')
 const btn=(id,text)=>'<button type="button" id="'+id+'">'+T(text)+'</button>'
 const heading=s=>'<h2>'+T(s)+'</h2>'
 const min=20,max=90
 $('.toolbar').textContent=title
 left.innerHTML=heading('Метод|Method|方法')+
 '<label class="stacked">'+T('Представление|View|视图')+'<select id="sicMode"><option value="xrd">XRD</option><option value="tem">TEM</option></select></label>'+
 '<label class="stacked" id="sicRadiation">'+T('Длина волны|Wavelength|波长')+'<select id="sicWave"><option value="1.5406">Cu Kα₁ · 1.5406 Å</option><option value="1.78897">Co Kα₁ · 1.78897 Å</option></select></label>'+
 '<label class="stacked" id="sicZone">'+T('Направление наблюдения|View direction|观察方向')+'<select id="sicDirection"><option value="edge">'+T('Вдоль слоёв|Along the layers|沿层观察')+'</option><option value="axis">'+T('Вдоль оси укладки|Along the stacking axis|沿堆垛轴')+'</option></select></label>'+
 '<label id="sicFocusLabel">'+T('Область 32–42°|Detail at 32–42°|放大 32–42°')+'<input id="sicFocus" type="checkbox"></label>'+
 heading('Укладка слоёв|Layer stacking|层堆垛')+
 '<div class="sicStacks">'+names.map((name,i)=>{
  const cell=S.cells[name],repeat=cell.c||cell.a*Math.sqrt(3)
  return '<article><strong style="color:'+colors[i]+'">'+name+'-SiC</strong><div class="sicLayers">'+Array.from(cell.stacking).map(letter=>'<span class="layer'+letter+'">'+letter+'</span>').join('')+'</div><small>'+cell.stackAxis+' · '+repeat.toFixed(3)+' Å</small></article>'
 }).join('')+'</div>'+btn('sicReset','Сбросить|Reset|重置')
 view.innerHTML='<canvas id="sicChart" width="930" height="440" role="img"></canvas>'+
 '<p id="sicCaption"></p>'+
 '<label class="stacked">'+T('Отражения для|Reflections for|反射所属多型')+'<select id="sicPhase">'+names.map(n=>'<option>'+n+'</option>').join('')+'</select></label>'+
 '<div id="sicTable"></div>'+btn('sicExport','↓ CSV')
 right.innerHTML=heading('Сопоставить пики XRD|Match XRD peaks|匹配 XRD 峰')+
 '<p>'+T('Укажите пики 2θ в градусах, разделяя их пробелами. Используйте точку для дробной части. Сначала проверьте общий пик, затем добавьте диагностический пик.|Enter 2θ peaks in degrees separated by spaces. Use a decimal point. Try the shared peak, then add a diagnostic peak.|输入 2θ 峰位（度），以空格分隔，小数使用小数点。先试共有峰，再加入区分峰。')+'</p>'+
 '<label class="stacked">2θ (°)<input id="sicObserved" inputmode="text" value="35.65"></label>'+
 number('sicTolerance',T('Допуск, °|Tolerance, °|容差，度'),.18)+
 btn('sicShared','Общий пик · Cu|Shared peak · Cu|共有峰 · Cu')+
 btn('sic4Example','3 линии · пример 4H|3 lines · 4H example|三条线 · 4H 示例')+
 btn('sic6Example','3 линии · пример 6H|3 lines · 6H example|三条线 · 6H 示例')+
 btn('sicMatch','Сопоставить|Match|匹配')+
 '<p id="sicStatus" role="status"></p><div id="sicMatches"></div>'+
 '<p>'+T('Сопоставление проверяет позиции. Текстура, дефекты укладки и перекрытие пиков могут изменить вид измеренного спектра.|Matching uses peak positions. Texture, stacking disorder and peak overlap can change the measured pattern.|匹配使用峰位。织构、堆垛缺陷与峰重叠可能改变实测图谱。')+'</p>'
 const canvas=$('#sicChart'),c=canvas.getContext('2d')
 const mode=$('#sicMode'),wave=$('#sicWave'),viewDirection=$('#sicDirection'),phase=$('#sicPhase')
 const status=$('#sicStatus')
 let data={},observed=[],matchedTolerance=.18
 const params=()=>({mode:mode.value,wave:+wave.value,direction:viewDirection.value,observed,tolerance:matchedTolerance})
 const project=projectCapture($('#sicExport').parentElement,'sicProject',()=>{
  const p=params()
  return ProjectAnalysis.capture('sic','SiC · '+p.mode.toUpperCase(),p,ProjectAnalysis.sic(p,data))
 })
 const numeric=(n,d=3)=>n.toFixed(d)
 const hkl=row=>row.indices.map(x=>'('+x.join(' ')+')').join(' ')
 function axes(){
  c.fillStyle='#102239';c.fillRect(0,0,930,440)
  c.font='18px sans-serif';c.lineWidth=1
 }
 function xrd(){
  const focused=$('#sicFocus').checked
  const lo=focused?32:min,hi=focused?42:max
  const map=angle=>115+(angle-lo)/(hi-lo)*760
  for(let n=lo;n<=hi;n+=focused?2:10){
   const x=map(n)
   c.strokeStyle='#324c69';c.beginPath();c.moveTo(x,30);c.lineTo(x,395);c.stroke()
   c.fillStyle='#d9e7fa';c.fillText(n+'°',x-11,422)
  }
  for(const [i,name] of names.entries()){
   const baseline=133+i*126
   c.fillStyle=colors[i];c.fillText(name+'-SiC',19,baseline-52)
   c.strokeStyle='#577494';c.beginPath();c.moveTo(115,baseline);c.lineTo(875,baseline);c.stroke()
   for(const row of data[name]){
    if(row.relative<.3||row.angle<lo||row.angle>hi)continue
    c.fillStyle=colors[i];c.fillRect(map(row.angle)-1,baseline-row.relative*.93,2,row.relative*.93)
   }
  }
  c.save();c.setLineDash([6,6]);c.strokeStyle='#fff'
  for(const theta of observed){
   if(theta<lo||theta>hi)continue
   const x=map(theta);c.beginPath();c.moveTo(x,22);c.lineTo(x,396);c.stroke()
  }
  c.restore();c.fillStyle='#d9e7fa';c.fillText('2θ',897,422)
 }
 function tem(){
  const edge=viewDirection.value==='edge'
  const zones=edge?['[1 −1 0]','[010]','[010]']:['[111]','[001]','[001]']
  const unit=135
  for(const [i,name] of names.entries()){
   const center=155+i*310,cy=220
   c.fillStyle=colors[i];c.fillText(name+'-SiC  '+zones[i],center-80,43)
   c.strokeStyle='#365370';c.beginPath();c.arc(center,cy,.85*unit,0,Math.PI*2);c.stroke()
   c.strokeStyle='#2e4967';c.beginPath();c.moveTo(center,cy-117);c.lineTo(center,cy+117)
   c.moveTo(center-117,cy);c.lineTo(center+117,cy);c.stroke()
   c.fillStyle='#fff';c.fillRect(center-2,cy-2,4,4)
   for(const point of data[name]){
    c.fillStyle=colors[i];c.beginPath();c.arc(center+point.x*unit,cy-point.y*unit,3.8,0,Math.PI*2);c.fill()
   }
   c.fillStyle='#d9e7fa';c.fillRect(center-45,394,.2*unit,3);c.fillText('0.2 Å⁻¹',center-45,422)
  }
 }
 function update(){
  const isXrd=mode.value==='xrd'
  $('#sicRadiation').hidden=!isXrd;$('#sicZone').hidden=isXrd;$('#sicFocusLabel').hidden=!isXrd
  data=ProjectAnalysis.sicData(params(),names)
  project.disabled=!names.some(name=>data[name].length)
  canvas.setAttribute('aria-label',isXrd?T('Сравнительная диаграмма XRD|XRD comparison chart|XRD 对比图'):T('Сравнение электронограмм TEM|TEM diffraction comparison|TEM 电子衍射对比'))
  axes()
  if(isXrd)xrd()
  else tem()
  $('#sicCaption').textContent=isXrd?
   T('Линии нормированы отдельно для каждой фазы. Высоты рассчитаны с постоянными весами Si и C. Пунктир показывает введённые пики.|Each phase is normalized separately. Heights use constant Si and C weights. Dashed lines show the entered peaks.|每个多型分别归一化。峰高采用 Si 与 C 的常数权重。虚线表示输入峰位。'):
   T('Показана геометрия разрешённых отражений в плоскости зоны. Размер точки условный. Общий масштаб равен 0,2 Å⁻¹ для каждой линейки.|The plot shows the geometry of allowed reflections in each zone plane. Spot size is illustrative. All scale bars show 0.2 Å⁻¹.|图中显示各晶带平面的允准反射几何。斑点大小仅作示意。每条比例尺均为 0.2 Å⁻¹。')
  table()
 }
 function table(){
  const rows=data[phase.value]
  const html=mode.value==='xrd'?
   '<tr><th>2θ (°)</th><th>d (Å)</th><th>h k l</th><th>I (%)</th></tr>'+rows.filter(r=>r.relative>=.3).map(r=>'<tr><td>'+numeric(r.angle)+'</td><td>'+numeric(r.d,4)+'</td><td>'+hkl(r)+'</td><td>'+numeric(r.relative,2)+'</td></tr>').join(''):
   '<tr><th>h k l</th><th>gₓ (Å⁻¹)</th><th>gᵧ (Å⁻¹)</th><th>d (Å)</th></tr>'+rows.slice().sort((a,b)=>a.g-b.g).map(r=>'<tr><td>'+r.hkl.join(' ')+'</td><td>'+numeric(r.x,4)+'</td><td>'+numeric(r.y,4)+'</td><td>'+numeric(1/r.g,4)+'</td></tr>').join('')
  $('#sicTable').innerHTML='<table>'+html+'</table>'
 }
 function match(){
  const tokens=$('#sicObserved').value.trim().split(/[\s;]+/).filter(Boolean)
  const parsed=tokens.map(Number),tolerance=+$('#sicTolerance').value
  if(!parsed.length||parsed.length>30||parsed.some(n=>!Number.isFinite(n)||n<min||n>max)||
     new Set(parsed).size!==parsed.length||!Number.isFinite(tolerance)||tolerance<.01||tolerance>1){
   observed=[];$('#sicMatches').replaceChildren();update()
   status.textContent=T('Укажите 1–30 разных пиков в пределах 20–90° и допуск от 0,01 до 1°.|Enter 1–30 distinct peaks in 20–90° and a tolerance from 0.01 to 1°.|请输入 20–90° 内的 1–30 个不同峰位，容差为 0.01–1°。');return
  }
  observed=parsed;matchedTolerance=tolerance;mode.value='xrd';update()
  const scored=ProjectAnalysis.sicScores(params(),data)
  const winners=scored.filter(r=>r.count===observed.length)
  status.textContent=winners.length===1?
   T('Все введённые пики совместимы с одним из трёх расчётных спектров.|All entered peaks fit one of the three calculated patterns.|所有输入峰位与三种计算图谱中的一种相符。'):
   winners.length>1?T('Неоднозначно. Добавьте диагностический пик.|Ambiguous. Add a diagnostic peak.|结果有歧义。请加入区分峰。'):
   T('Ни один расчёт не объясняет все пики. Проверьте длину волны, допуск и возможную смесь.|No calculated pattern fits every peak. Check wavelength, tolerance and possible mixtures.|没有计算图谱能匹配全部峰。请检查波长、容差以及可能的混合物。')
  $('#sicMatches').innerHTML='<table><tr><th>SiC</th><th>'+T('Совпало|Matched|匹配')+'</th><th>RMS (°)</th></tr>'+
   scored.map(r=>'<tr data-sic="'+r.name+'"><td>'+r.name+'</td><td>'+r.count+' / '+observed.length+'</td><td>'+(r.rms===null?'—':numeric(r.rms))+'</td></tr>').join('')+'</table>'
 }
 function example(list,name){
  $('#sicFocus').checked=true
  if(name)phase.value=name
  wave.value='1.5406';$('#sicTolerance').value=.18
  $('#sicObserved').value=list;match()
 }
 mode.onchange=update;viewDirection.onchange=update;phase.onchange=table;$('#sicFocus').onchange=update
 wave.onchange=()=>{observed=[];status.textContent='';$('#sicMatches').replaceChildren();update()}
 $('#sicMatch').onclick=match
 $('#sicShared').onclick=()=>example('35.65')
 $('#sic4Example').onclick=()=>example('34.85 35.70 38.24','4H')
 $('#sic6Example').onclick=()=>example('34.18 35.74 38.21','6H')
 $('#sicReset').onclick=sicUI
 $('#sicExport').onclick=()=>{
  const rows=mode.value==='xrd'?[['polytype','wavelength_A','two_theta_deg','d_A','hkl','multiplicity','relative_percent']]:
   [['polytype','view','h','k','l','gx_inv_A','gy_inv_A','d_A']]
  for(const name of names)for(const r of data[name]){
   if(mode.value==='xrd')rows.push([name,+wave.value,r.angle,r.d,hkl(r),r.multiplicity,r.relative])
   else rows.push([name,viewDirection.value,...r.hkl,r.x,r.y,1/r.g])
  }
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([Measure.csv(rows)],{type:'text/csv;charset=utf-8'}))
  link.href=url;link.download=mode.value==='xrd'?'SiC-XRD.csv':'SiC-TEM.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 match()
}
