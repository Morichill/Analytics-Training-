function blindUI(){
 const T=t,B=BlindTEM
 const button=(id,label,style='')=>'<button id="'+id+'" class="'+style+'">'+T(label)+'</button>'
 const heading=label=>'<h2>'+T(label)+'</h2>'
 const label=(title,body)=>'<label class="stacked">'+T(title)+body+'</label>'
 $('.toolbar').textContent=T('TEM · Индексация неизвестной фазы|TEM · Unknown-phase indexing|TEM · 未知物相标定')
 left.innerHTML=heading('Электронограмма|Diffraction pattern|电子衍射花样')+
  label('Контрольный образец|Reference sample|验证样品','<select id="blindExample">'+
   Object.keys(BlindData).map(id=>'<option>'+id+'</option>').join('')+'</select>')+
  button('blindReset','Сбросить образец|Reset sample|重置样品')+
  label('Открыть свой снимок|Open an image|打开本地图像','<input id="blindFile" type="file" accept="image/*">')+
  button('blindDetect','Найти пятна|Detect spots|检测斑点')+
  heading('Калибровка|Calibration|标定')+number('blindU','U (kV)',200)+number('blindL','L (mm)',500)+
  number('blindScale','mm / px','')+
  number('blindG',T('Линейка, нм⁻¹|Scale bar, nm⁻¹|标尺，nm⁻¹'),'')+
  number('blindPixels',T('Длина линейки, px|Bar length, px|标尺长度，px'),'')+
  button('blindCalibrate','Применить линейку|Use scale bar|应用标尺')+
  number('blindUnc',T('Погрешность масштаба, %|Scale uncertainty, %|标尺误差 %'),2)+
  number('blindTolerance',T('Допуск для пятен, %|Spot tolerance, %|斑点容差 %'),3)
 view.innerHTML=heading('Разметка|Spot markers|斑点标记')+
  '<p id="blindSource"></p><canvas id="blindPlot" role="img" aria-label="'+
  T('Центр и пронумерованные отражения|Center and numbered reflections|透射斑中心和带编号的反射')+'"></canvas>'+
  '<p id="blindTip">'+T('Щёлкните на схеме, чтобы добавить или убрать пятно. Первая строка координат — центр 000. Далее по одной паре x y на строку.|Click the plot to add or remove a spot. Enter the 000 center on the first line, followed by one x y pair per line.|单击图中位置添加或删除斑点。第一行填写 000 中心，其后每行输入一对 x y 坐标。')+'</p>'+
  label('Координаты, px|Coordinates, px|坐标，px','<textarea id="blindPoints" rows="5" spellcheck="false" aria-describedby="blindTip"></textarea>')+
  '<div class="row blindActions">'+button('blindRun','Индексировать|Index spots|标定斑点','primary')+
  button('blindCsv','↓ CSV')+button('blindReveal','Показать эталон|Reveal reference|显示参考答案')+'</div>'+
  '<label class="blindBackdrop"><input id="blindBackground" type="checkbox" checked>'+
  T('Показать снимок под метками|Show image behind markers|在标记下显示图像')+'</label>'+
  '<p id="blindReference" hidden></p><div id="blindRows"></div>'
 right.innerHTML=heading('Кандидаты из каталога|Catalogue candidates|库内候选物相')+
  '<p id="blindStatus" role="status"></p><div id="blindCandidates"></div>'+
  '<p>'+T('Геометрия одной зоны может совпадать у разных фаз. Сверьте альтернативы по второй зоне, данным EDS или XRD.|Different phases can share one zone geometry. Check alternatives with another zone, EDS or XRD.|不同物相可能具有相同的单晶带几何。可用另一晶带、EDS 或 XRD 核对候选物相。')+'</p>'
 const el=id=>$('#blind'+id),val=id=>el(id).valueAsNumber
 const canvas=el('Plot'),ctx=canvas.getContext('2d')
 let sample,source,size,points=[],result,parameters,chosen,ticket=0,markerSource='reference',reserve=[],weak=[]
 const states={
  ready:'Проверьте центр и масштаб, затем запустите поиск.|Check the center and scale, then index the pattern.|核对中心及标尺后开始标定。',
  invalid:'Проверьте координаты и калибровку. Допуск от 0 до 10 %, погрешность масштаба до 10 %.|Check coordinates and calibration. Spot tolerance must be positive and at most 10%; scale uncertainty must be 0–10%.|请检查坐标和标定。斑点容差须大于 0 且不超过 10%，标尺误差范围为 0–10%。',
  insufficient:'Нужны центр и хотя бы четыре отражения по трём направлениям.|Mark the center and at least four reflections across three directions.|请标记中心以及分布在至少三个方向上的四个反射。',
  unresolved:'Устойчивого совпадения нет. Проверьте разметку и масштаб.|No match has enough support. Check the markers and scale.|没有证据充足的匹配。请核对标记和标尺。',
  ambiguous:'Подходят несколько фаз. Сравните выделенные варианты.|Several phases fit. Compare the highlighted candidates.|多个候选物相符合条件，请比较高亮结果。',
  leading:'Найден ведущий кандидат в каталоге.|One catalogue candidate leads.|找到一个优先的库内候选物相。',
  imageError:'Не удалось открыть снимок.|Could not open the image.|无法打开图像。'
 }
 function status(key){
  el('Status').dataset.state=key
  el('Status').textContent=T(states[key])
 }
 const kindLabels={
  main:'Основная зона|Main zone|基体晶带',
  shared:'Общее|Shared|共有',
  twin:'Двойник|Twin|孪晶',
  unassigned:'Без индекса|Unindexed|未标定'
 }
 const colors={center:'#ffe068',main:'#58f4db',shared:'#6cc8ff',twin:'#dc9bff',unassigned:'#ff8b89'}
 function reflections(hit){
  const primary=new Map(hit?.rows.map(r=>[r.id,r]))
  const variant=hit?.twin?.status==='ambiguous'?null:hit?.twin?.best
  const twins=new Map(variant?.rows.concat(variant.shared).map(r=>[r.id,r]))
  const base=points.map((point,i)=>{
   const main=primary.get(i-1),twin=twins.get(i-1)
   return {point,main,twin,kind:i===0?'center':main?twin?'shared':'main':twin?'twin':'unassigned'}
  })
  const additional=(variant?.rows||[]).filter(row=>row.reserve).map(twin=>({point:twin.point,twin,kind:'twin'}))
  return base.concat(additional)
 }
 function paint(){
  const [w,h]=size,s=Math.min(900/w,570/h)
  canvas.width=Math.max(1,Math.round(w*s));canvas.height=Math.max(1,Math.round(h*s))
  ctx.fillStyle='#12253e';ctx.fillRect(0,0,canvas.width,canvas.height)
  const showImage=source&&el('Background').checked
  el('Background').disabled=!source
  canvas.dataset.background=showImage?'image':'markers'
  if(showImage)ctx.drawImage(source,0,0,canvas.width,canvas.height)
  ctx.font='bold 14px sans-serif';ctx.lineWidth=2
  reflections(chosen).forEach(({point:[x,y],kind},i)=>{
   const px=x*s,py=y*s
   ctx.strokeStyle=!chosen&&i?'#bbd2f3':colors[kind]
   ctx.beginPath();ctx.arc(px,py,i===0?8:5,0,Math.PI*2);ctx.stroke()
   const text=i===0?'000':String(i)
   const tx=Math.max(1,Math.min(px+8,canvas.width-30)),ty=Math.max(16,py-5)
   ctx.fillStyle='#12253e';ctx.fillRect(tx-2,ty-13,ctx.measureText(text).width+4,16)
   ctx.fillStyle=ctx.strokeStyle;ctx.fillText(text,tx,ty)
  })
 }
 function readPoints(){
  return el('Points').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>
   line.split(/\s+/).map(Number))
 }
 function writePoints(markers){
  el('Points').value=markers.map(p=>p.map(x=>+x.toFixed(5)).join(' ')).join('\n')
 }
 function invalidate(){
  result=chosen=null
  const markers=readPoints()
  points=markers.filter(p=>p.length===2&&p.every(Number.isFinite))
  el('Candidates').replaceChildren();el('Rows').replaceChildren();el('Csv').disabled=true
  status('ready');paint()
 }
 function show(hit){
  chosen=hit
  el('Candidates').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.phase===hit?.name))
  if(hit){
   const twin=hit.twin
   const labels={
    insufficient:'Недостаточно дополнительных отражений для проверки Σ3.|Too few additional reflections to test Σ3.|额外反射不足，无法检验 Σ3。',
    unresolved:'Дополнительные пятна не дали устойчивого решения Σ3.|The extra spots did not support a stable Σ3 solution.|额外斑点不足以支持稳定的 Σ3 解。',
    ambiguous:'Подходят несколько вариантов Σ3.|Several Σ3 variants fit.|有多个 Σ3 变体符合。',
    pair:'Одна противоположная пара. Гипотеза Σ3.|One opposite pair. Σ3 hypothesis.|一对相反反射，支持 Σ3 假设。',
    indexed:'Σ3 подтверждён по независимым направлениям.|Independent directions confirm Σ3.|独立方向证实 Σ3。'
   }
   const best=twin?.status==='ambiguous'?null:twin?.best
   const status=twin?'<p id="blindTwin" role="status" data-state="'+twin.status+'">'+T(labels[twin.status])+
    (best?' · Σ3 ('+best.normal.join(' ')+') · ['+best.axis.join(' ')+'] · '+best.rows.length+
     (best.directions>1?' · '+best.directions+' '+T('напр.|dir.|个方向')+' · '+best.angle.toFixed(1)+'°':'')+
     ' · RMS '+best.error.toFixed(2)+' % / '+twin.tolerance+' %':'')+
    (twin.status==='ambiguous'?' · '+twin.variants.map(v=>'('+v.normal.join(' ')+')').join(' / '):'')+'</p>':''
   el('Rows').innerHTML='<p><b>'+esc(hit.name)+' ['+hit.axis.join(' ')+']</b> · '+
    T('поправка масштаба|scale offset|标尺偏移')+' '+hit.offset+' %</p>'+status+
    '<table><thead><tr><th>#</th><th>x (px)</th><th>y (px)</th><th>hkl · '+T(kindLabels.main)+'</th>'+
    (twin?'<th>hkl · '+T(kindLabels.twin)+'</th><th>'+T('Группа|Domain|晶畴')+'</th>':'')+
    '<th>d (Å)</th><th>Δ (%)</th></tr></thead><tbody>'+
    reflections(hit).slice(1).map(({point:[x,y],main,twin:match,kind},i)=>{
     const r=main||match,detail=twin?[match?.hkl??'—',T(kindLabels[kind])]:[]
     return '<tr data-domain="'+kind+'" data-held-out="'+!!match?.heldOut+'">'+[i+1,x.toFixed(1),y.toFixed(1),main?.hkl??'—',...detail,r?.d.toFixed(4)??'—',
      r?(r.err*100).toFixed(2):'—'].map(v=>'<td>'+v+'</td>').join('')+'</tr>'
    }).join('')+'</tbody></table>'
  }
  paint()
 }
 function run(){
  points=readPoints()
  parameters={kv:val('U'),L:val('L'),scale:val('Scale'),tolerance:val('Tolerance'),uncertainty:val('Unc'),automatic:markerSource==='automatic',reserve:markerSource==='automatic'?reserve:[],weak:markerSource==='automatic'?weak:[]}
  result=B.search(points,parameters)
  status(result.status)
  el('Candidates').replaceChildren()
  el('Rows').replaceChildren()
  const weaker=document.createElement('details'),summary=document.createElement('summary')
  summary.textContent=T('Остальные совпадения|Other matches|其他匹配')+' · '+(result.candidates.length-result.plausible.length)
  weaker.append(summary)
  result.candidates.forEach(hit=>{
   const b=document.createElement('button')
   b.dataset.phase=hit.name
   b.dataset.plausible=String(result.plausible.includes(hit))
   b.textContent=(result.plausible.includes(hit)?'● ':'')+hit.name+' ['+hit.axis.join(' ')+'] · '+hit.count+'/'+result.observed+' · '+hit.error.toFixed(2)+' %'
   if(hit.twin?.best)b.textContent+=' · Σ3'+(hit.twin.status==='ambiguous'?'?':' +'+hit.twin.best.rows.length)
   b.onclick=()=>show(hit)
   const target=result.plausible.includes(hit)?el('Candidates'):weaker
   target.append(b)
  })
  if(weaker.childElementCount>1){
   weaker.open=!result.plausible.length
   el('Candidates').append(weaker)
  }
  el('Csv').disabled=!result.candidates.length
  if(result.status==='invalid')points=points.filter(p=>p.length===2&&p.every(Number.isFinite))
  show(result.candidates[0])
 }
 function load(){
  ++ticket;markerSource='reference';el('Background').checked=true;sample=BlindData[el('Example').value];size=sample.size;source=null
  el('File').value='';el('Detect').disabled=true;el('Reveal').disabled=false
  el('Reference').hidden=true
  el('Source').textContent=sample.bar?T('Калибровка по линейке публикации|Calibrated by the published scale bar|按论文中的标尺标定'):
   T('Масштаб задан по одному отражению, исключённому из поиска.|Scale set by one reflection withheld from the search.|用一个不参与搜索的反射标定。')
  for(const [id,value] of Object.entries({U:sample.kv,L:sample.L,Scale:sample.scale,Tolerance:sample.tolerance,Unc:sample.uncertainty,
   G:sample.bar?.[0]??'',Pixels:sample.bar?.[1]??''}))el(id).value=value
  writePoints(sample.points);invalidate()
 }
 function detect(){
  if(!source||sample)return
  const detected=TEMMarkers.fromImage(source)
  markerSource='automatic';reserve=detected.reserve;weak=detected.weak
  writePoints(detected.points)
  invalidate()
  if(detected.status!=='marked')status('insufficient')
 }
 el('File').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const id=++ticket,image=new Image(),url=URL.createObjectURL(file)
  try{
   image.src=url;await image.decode()
   if(id!==ticket||!canvas.isConnected)return
   sample=null;source=image;el('Background').checked=true;size=[image.naturalWidth,image.naturalHeight]
   el('Source').textContent=file.name
   el('Reference').hidden=true;el('Reveal').disabled=true;el('Detect').disabled=false
   for(const field of ['Scale','G','Pixels'])el(field).value=''
   detect()
  }catch{if(id===ticket&&canvas.isConnected)status('imageError')}
  finally{URL.revokeObjectURL(url)}
 }
 el('Reveal').onclick=async()=>{
  if(!sample)return
  const ref=el('Reference'),link=document.createElement('a'),id=ticket
  link.href=sample.url;link.target='_blank';link.rel='noopener';link.textContent=sample.source
  ref.replaceChildren(document.createTextNode(sample.expected+' · '),link)
  if(sample.ref)ref.append(' · '+T('Опорное отражение|Calibration reflection|标定反射')+' ('+sample.ref+')')
  ref.hidden=false
  if(sample.image){
   const image=new Image()
   image.src=sample.image
   try{await image.decode()}catch{return}
   if(id===ticket&&canvas.isConnected){source=image;paint()}
  }
 }
 el('Calibrate').onclick=()=>{
  const scale=B.cameraScale(val('G')/10,val('Pixels'),val('U'),val('L'))
  el('Scale').value=Number.isFinite(scale)&&scale>0?scale:''
  invalidate()
  if(!el('Scale').value)status('invalid')
 }
 el('Csv').onclick=()=>{
  if(!result?.candidates.length)return
  const {kv,L,scale,tolerance,uncertainty}=parameters
  const header='status,phase,zone,plausible,matches,total,directions,rms_pct,U_kV,L_mm,nominal_mm_per_px,scale_uncertainty_pct,spot_tolerance_pct,offset_pct,fitted_mm_per_px,spot,x_px,y_px,hkl,d_A,relative_error_pct,marker_source,domain,twin_status,twin_hkl,twin_d_A,twin_error_pct,twin_zone,twin_plane,twin_directions,twin_angle_deg,twin_held_out'
  const lines=result.candidates.flatMap(hit=>{
   const variant=hit.twin?.status==='ambiguous'?null:hit.twin?.best
   return reflections(hit).map(({point:[x,y],main:row,twin,kind},i)=>{
    return [result.status,hit.name,hit.axis.join(' '),result.plausible.includes(hit),hit.count,result.observed,hit.directions,hit.error,
     kv,L,scale,uncertainty,tolerance,hit.offset,hit.fittedScale,i,x,y,i?row?.hkl:'0 0 0',row?.d,row?row.err*100:'',markerSource,kind,hit.twin?.status,twin?.hkl,twin?.d,twin?twin.err*100:'',
     variant?.axis.join(' '),variant?.normal.join(' '),variant?.directions,variant?.angle,twin?!!twin.heldOut:''].join(',')
   })
  })
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([[header,...lines].join('\n')],{type:'text/csv;charset=utf-8'}))
  a.download='TEM-blind.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect(),[w,h]=size,scale=w/box.width
  const x=(e.clientX-box.left)*scale,y=(e.clientY-box.top)*h/box.height
  const i=points.findIndex(([a,b],n)=>n>0&&Math.hypot(a-x,b-y)<scale*8)
  const edited=points.slice()
  if(i<0)edited.push([x,y]);else edited.splice(i,1)
  markerSource='manual';writePoints(edited);invalidate()
 }
 el('Background').onchange=paint
 el('Points').oninput=()=>{markerSource='manual';invalidate()}
 for(const id of ['U','L','Scale','Tolerance','Unc'])el(id).oninput=invalidate
 el('Detect').onclick=detect;el('Run').onclick=run;el('Reset').onclick=el('Example').onchange=load
 load()
}
