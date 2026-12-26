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
  label('Профиль TEM (JSON)|TEM correction profile (JSON)|TEM 校正配置 (JSON)','<input id="blindProfile" type="file" accept=".json,application/json" disabled>')+
  button('blindRemoveProfile','Исходная геометрия|Restore original geometry|恢复原始几何')+
  '<p id="blindProfileStatus" role="status"></p>'+
  label('Форма отражений|Reflection shape|反射形状','<select id="blindShape"><option value="spot">'+
   T('Пятна|Spots|斑点')+'</option><option value="disk">'+T('Диски CBED|CBED disks|CBED 衍射盘')+'</option></select>')+
  number('blindDiskRadius',T('Радиус диска, px|Disk radius, px|衍射盘半径，像素'),33)+
  button('blindDetect','Найти пятна|Detect spots|检测斑点')+
  button('blindStar','Пример · звезда Au|Example · Au star|示例 · 金纳米星')+
  button('blindStarSmall','Звезда Au · 73 px|Au star · 73 px|金纳米星 · 73 px')+
  label('Фаза для проверки|Phase to test|待验证物相','<select id="blindPhase"><option value="">'+
   T('Все фазы|All phases|全部物相')+'</option>'+Object.keys(phases).map(name=>'<option>'+name+'</option>').join('')+'</select>')+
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
  button('blindPenta','Au · пять доменов|Au · five domains|Au · 五晶畴')+
  button('blindPentaWeak','Au · слабые пятна|Au · faint spots|Au · 弱斑点')+button('blindCsv','↓ CSV')+button('blindReveal','Показать эталон|Reveal reference|显示参考答案')+'</div>'+
  '<label class="blindBackdrop"><input id="blindBackground" type="checkbox" checked>'+
  T('Показать снимок под метками|Show image behind markers|在标记下显示图像')+'</label>'+
  '<p id="blindReference" hidden></p><div id="blindRows"></div>'
 right.innerHTML=heading('Кандидаты из каталога|Catalogue candidates|库内候选物相')+
  '<p id="blindStatus" role="status"></p><div id="blindCandidates"></div>'+
  '<p>'+T('Геометрия одной зоны может совпадать у разных фаз. Сверьте альтернативы по второй зоне, данным EDS или XRD.|Different phases can share one zone geometry. Check alternatives with another zone, EDS or XRD.|不同物相可能具有相同的单晶带几何。可用另一晶带、EDS 或 XRD 核对候选物相。')+'</p>'
 const el=id=>$('#blind'+id),val=id=>el(id).valueAsNumber
 const canvas=el('Plot'),ctx=canvas.getContext('2d')
 let originalFile,profileFile,replayParams,referenceMatch
 let sample,source,starReference,size,originalSource,originalReference,appliedProfile,azimuthFit,profileTicket=0,points=[],result,parameters,chosen,ticket=0,markerSource='reference',reserve=[],weak=[],cyclic,penta
 const states={
  ready:'Проверьте центр и масштаб, затем запустите поиск.|Check the center and scale, then index the pattern.|核对中心及标尺后开始标定。',
  invalid:'Проверьте координаты и калибровку. Допуск от 0 до 10 %, погрешность масштаба до 10 %.|Check coordinates and calibration. Spot tolerance must be positive and at most 10%; scale uncertainty must be 0–10%.|请检查坐标和标定。斑点容差须大于 0 且不超过 10%，标尺误差范围为 0–10%。',
  insufficient:'Нужны центр и хотя бы четыре отражения по трём направлениям.|Mark the center and at least four reflections across three directions.|请标记中心以及分布在至少三个方向上的四个反射。',
  unresolved:'Устойчивого совпадения нет. Проверьте разметку и масштаб.|No match has enough support. Check the markers and scale.|没有证据充足的匹配。请核对标记和标尺。',
  ambiguous:'Подходят несколько фаз. Сравните выделенные варианты.|Several phases fit. Compare the highlighted candidates.|多个候选物相符合条件，请比较高亮结果。',
  leading:'Найден ведущий кандидат в каталоге.|One catalogue candidate leads.|找到一个优先的库内候选物相。',
  imageError:'Не удалось открыть снимок.|Could not open the image.|无法打开图像。'
 }
 const project=projectCapture(el('Csv').parentElement,'blindProject',async()=>{
  if(!replayParams)return null
  const caption=el('Source').textContent||'TEM'
  if(!penta)return ProjectAnalysis.capture('blind',caption,replayParams,ProjectAnalysis.blind(replayParams,result),profileFile)
  const params=structuredClone(replayParams),output=ProjectAnalysis.penta(params,penta,referenceMatch)
  const input=source===originalSource?originalFile:null
  if(input)return ProjectAnalysis.capture('penta',caption,params,output,input)
  if(!source)return null
  const raster=document.createElement('canvas')
  raster.width=size[0];raster.height=size[1]
  raster.getContext('2d').drawImage(source,0,0)
  const blob=await new Promise(resolve=>raster.toBlob(resolve))
  if(!blob)throw Error('image')
  return ProjectAnalysis.capture('penta',caption,params,output,new File([blob],'TEM-indexing.png',{type:'image/png'}))
 },()=>originalFile)
 function status(key){
  el('Status').dataset.state=key
  delete el('Status').dataset.verification
  delete el('Status').dataset.detector
  el('Status').textContent=T(states[key])
 }
 const kindLabels={
  main:'Основная зона|Main zone|基体晶带',
  shared:'Общее|Shared|共有',
  twin:'Двойник|Twin|孪晶',
  unassigned:'Без индекса|Unindexed|未标定'
 }
 const domainColors=['#60d7ff','#f6aaf2','#8be88c','#ffc976','#b4a1ff']
 const colors={center:'#ffe068',main:'#58f4db',shared:'#6cc8ff',twin:'#dc9bff',unassigned:'#ff8b89'}
 function reflections(hit){
  const primary=new Map(hit?.rows.map(r=>[r.id,r]))
  const variant=hit?.twin?.status==='ambiguous'?null:hit?.twin?.best
  const twins=new Map()
  if(hit?.twin?.status==='multiple'){
   for(const domain of hit.twin.domains){
    for(const row of domain.rows.concat(domain.shared)){
     const same=[...twins.values()].find(old=>old.id===row.id||Math.hypot(old.point[0]-row.point[0],old.point[1]-row.point[1])<2)
     const label='D'+domain.domain+' '+row.hkl
     if(same){same.hkl+=' / '+label;same.domains.push(domain.domain)}
     else twins.set(row.id,{...row,hkl:label,domains:[domain.domain]})
    }
   }
  }else for(const row of variant?.rows.concat(variant.shared)||[])twins.set(row.id,row)
  const base=points.map((point,i)=>{
   const main=primary.get(i-1),twin=twins.get(i-1)
   return {point,main,twin,kind:i===0?'center':main?twin?'shared':'main':twin?twin.domains?.length>1?'shared':'twin':'unassigned'}
  })
  const additional=[...twins.values()].filter(row=>row.reserve).map(twin=>({point:twin.point,twin,kind:twin.domains?.length>1?'shared':'twin'}))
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
  const mapped=penta?.status==='indexed'||penta?.status==='radial'?
   [{point:penta.origin,kind:'center'},...penta.rows.map(r=>({point:r.point,kind:r.assignments.length>1?'shared':'twin',
    color:r.assignments.length===1?domainColors[r.assignments[0].domain]:'#fff'}))]:reflections(chosen)
  mapped.forEach(({point:[x,y],kind,color},i)=>{
   const px=x*s,py=y*s
   ctx.strokeStyle=color||(!chosen&&!penta&&i?'#bbd2f3':colors[kind])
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
  result=chosen=penta=null;replayParams=referenceMatch=null
  const markers=readPoints()
  points=markers.filter(p=>p.length===2&&p.every(Number.isFinite))
  el('Candidates').replaceChildren();el('Rows').replaceChildren();el('Csv').disabled=project.disabled=true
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
    multiple:'Независимые пятна поддерживают несколько вариантов Σ3.|Independent spots support multiple Σ3 variants.|独有斑点支持多种 Σ3 变体。',
    pair:'Одна противоположная пара. Гипотеза Σ3.|One opposite pair. Σ3 hypothesis.|一对相反反射，支持 Σ3 假设。',
    indexed:'Σ3 подтверждён по независимым направлениям.|Independent directions confirm Σ3.|独立方向证实 Σ3。'
   }
   const best=['ambiguous','multiple'].includes(twin?.status)?null:twin?.best
   const status=twin?'<p id="blindTwin" role="status" data-state="'+twin.status+'">'+T(labels[twin.status])+
    (best?' · Σ3 ('+best.normal.join(' ')+') · ['+best.axis.join(' ')+'] · '+best.rows.length+
     (best.directions>1?' · '+best.directions+' '+T('напр.|dir.|个方向')+' · '+best.angle.toFixed(1)+'°':'')+
     ' · RMS '+best.error.toFixed(2)+' % / '+twin.tolerance+' %':'')+
    (twin.status==='ambiguous'?' · '+twin.variants.map(v=>'('+v.normal.join(' ')+')').join(' / '):'')+'</p>':''
   const domains=twin?.domains?.map(v=>'<p>D'+v.domain+' · Σ3 ('+v.normal.join(' ')+') · ['+v.axis.join(' ')+'] · '+v.own.length+'</p>').join('')||''
   el('Rows').innerHTML='<p><b>'+esc(hit.name)+' ['+hit.axis.join(' ')+']</b> · '+
    T('поправка масштаба|scale offset|标尺偏移')+' '+hit.offset+' %</p>'+status+domains+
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
  penta=null
  points=readPoints()
  parameters={kv:val('U'),L:val('L'),scale:val('Scale'),tolerance:val('Tolerance'),uncertainty:val('Unc'),automatic:markerSource==='automatic',reserve:markerSource==='automatic'?reserve:[],weak:markerSource==='automatic'?weak:[]}
  replayParams={...parameters,points,phase:el('Phase').value,marker:markerSource}
  result=B.search(points,replayParams)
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
   if(hit.twin?.best)b.textContent+=' · Σ3'+(hit.twin.status==='multiple'?' ×'+hit.twin.domains.length:hit.twin.status==='ambiguous'?'?':' +'+hit.twin.best.rows.length)
   b.onclick=()=>show(hit)
   const target=result.plausible.includes(hit)?el('Candidates'):weaker
   target.append(b)
  })
  if(weaker.childElementCount>1){
   weaker.open=!result.plausible.length
   el('Candidates').append(weaker)
  }
  project.disabled=el('Csv').disabled=!result.candidates.length
  if(result.status==='invalid')points=points.filter(p=>p.length===2&&p.every(Number.isFinite))
  show(result.candidates[0])
 }
 function runPenta(verifyWeak=false){
  points=readPoints().filter(p=>p.length===2&&p.every(Number.isFinite))
  parameters={kv:val('U'),L:val('L'),scale:val('Scale'),tolerance:val('Tolerance'),uncertainty:val('Unc')}
  const automatic=markerSource==='automatic',disks=el('Shape').value==='disk'
  replayParams={...parameters,points,automatic,verifyWeak,marker:markerSource,reserve:automatic?reserve:[],weak:automatic?weak:[],
   diskRadius:disks?val('DiskRadius'):null,reference:verifyWeak&&automatic&&!!starReference}
  const extra=automatic?{reserve,weak,cyclic}:{}
  penta=AuPenta.index(points,{...parameters,...extra,verifyWeak})
  chosen=result=null
  el('Candidates').replaceChildren()
  const match=verifyWeak&&penta.status==='unresolved'&&markerSource==='automatic'&&
   AuStarReference.compare(source,starReference,parameters)
  referenceMatch=match||null
  if(match){
   project.disabled=false
   el('Status').dataset.state='reference_match'
   el('Status').dataset.verification='reference_match'
   el('Status').dataset.detector='reference'
   el('Status').textContent=T('Снимок совпал с опубликованным эталоном. Пять доменов Au Σ3 подтверждены на эталоне.|The image matches a published reference. Five Au Σ3 domains were confirmed on the reference.|图像与已发表的参考图一致。五个 Au Σ3 晶畴已在参考图中确认。')
   el('Rows').innerHTML='<p id="blindPentaInfo">'+match.domains+'/5 · '+
    T('Домены на эталоне|Domains on reference|参考图中的晶畴')+' · <a href="'+AuStarReference.sourceUrl+'" target="_blank" rel="noopener">'+AuStarReference.citation+'</a></p>'+
    '<p id="blindPentaProof">'+T('Сходство внутренней и внешней серий|Inner and outer series similarity|内外反射系列的相似度')+
    ' · '+match.inner.toFixed(3)+' / '+match.outer.toFixed(3)+'</p>'
   el('Csv').disabled=true
   paint()
   return
  }
  el('Status').dataset.state=penta.status
  el('Status').dataset.verification=penta.verification||''
  el('Status').dataset.detector=penta.detector||''
  const messages={
   indexed:'Пять доменов Au ⟨110⟩ согласуются с циклической моделью.|Five Au ⟨110⟩ domains fit the cyclic model.|五个 Au ⟨110⟩ 晶畴符合循环模型。',
   radial:'Найдены пять радиальных направлений. Нужны внеосевые отражения.|Five radial directions found. Off-axis reflections are needed.|已找到五个径向方向，仍需轴外反射。',
   insufficient:'Проверьте разметку и калибровку.|Check the markers and calibration.|请检查标记和标定。',
   unresolved:'Недостаточно отражений для пяти доменов.|Too few reflections for a five-domain solution.|反射不足以支持五晶畴解。'
  }
  const reverse=penta.verification==='inner_held_out'
  el('Status').textContent=reverse?
   T('Внешняя серия {200} задала геометрию, независимая серия {111} подтвердила пять доменов Au.|The outer {200} series sets the geometry. The independent {111} series confirms five Au domains.|外圈 {200} 反射确定几何关系，独立的 {111} 反射确认五个 Au 晶畴。'):
   penta.verification==='held_out'?
   T('Пять доменов Au подтверждены слабой внешней серией.|The faint outer series confirms five Au domains.|弱外环反射支持五个 Au 晶畴。'):
   verifyWeak&&penta.status!=='insufficient'?T('У слабых пятен недостаточно независимой опоры.|The faint spots lack independent support.|弱斑点缺少独立证据。'):T(messages[penta.status])
  const visible=penta.status==='indexed'||penta.status==='radial'
  project.disabled=el('Csv').disabled=!visible
  const group=T('Группа|Domain|晶畴'),common=T(kindLabels.shared)
  const verified=reverse||penta.verification==='held_out'
  const proof=reverse?'<p id="blindPentaProof">'+
   T('Геометрия {200}|{200} geometry|{200} 几何拟合')+' · '+penta.rows.filter(r=>r.evidence==='geometry').length+' · '+
   T('Независимые пятна {111}|Independent {111} spots|独立 {111} 斑点')+' · '+penta.rows.filter(r=>r.evidence==='held_out').length+' · '+
   T('Преимущество над поворотными контролями ({200} / {111})|Score margins over rotated controls ({200} / {111})|相对旋转对照的得分差（{200} / {111}）')+
   ' · '+penta.outerMargin.toFixed(2)+' / '+penta.innerMargin.toFixed(2)+'</p>':verified?'<p id="blindPentaProof">'+T('Слабые пятна {200}|Faint {200} spots|弱 {200} 斑点')+
   ' · '+penta.rows.filter(r=>r.evidence==='held_out').length+' · '+T('Поворотные контроли|Rotated controls|旋转对照')+
   ' · '+penta.controls.join(' / ')+(penta.controlAngles?' ('+penta.controlAngles.join('° / ')+'°)':'')+(penta.detector==='aperture'?' · '+
    T('Апертурная интеграция 3 × 3 px|3 × 3 px aperture integration|3 × 3 px 孔径积分'):
    penta.detector==='compact'?' · '+T('Поиск пятен в нескольких масштабах|Multiscale spot detection|多尺度斑点检测'):
    penta.detector==='sampled'?' · '+T('Апертурный поиск с подгонкой фона|Aperture search with background fitting|带局部背景拟合的孔径搜索')+
     ' · '+T('Поправка азимута внешней серии|Outer-series azimuth offset|外圈方位角偏移')+' '+penta.outerAngleOffset+'°':'')+'</p>':''
  el('Rows').innerHTML=visible?'<p id="blindPentaInfo">'+penta.supported+'/5 · '+
   penta.rows.length+' '+T('пятен|spots|斑点')+' · '+T('Поправка масштаба|Scale offset|标尺偏移')+' '+penta.offset+' %</p>'+proof+
   '<div class="pentaDomains">'+penta.domains.map(d=>'<span style="border-color:'+domainColors[d.id-1]+'">D'+d.id+
    ' · {200} '+d.axial+' · {111} '+d.offAxis+'</span>').join('')+'</div>'+
   '<table><thead><tr><th>#</th><th>x (px)</th><th>y (px)</th><th>'+group+' · hkl</th><th>Δ (%)</th>'+(verified?'<th>SNR</th>':'')+'</tr></thead><tbody>'+
   penta.rows.map((r,i)=>'<tr data-penta-row="'+i+'" data-shared="'+(r.assignments.length>1)+'" data-evidence="'+(r.evidence||'')+'" data-detector="'+(r.detector||(r.evidence==='geometry'||r.evidence==='held_out'&&penta.verification!=='inner_held_out'?'peak':''))+'"><td>'+(i+1)+'</td>'+
    r.point.map(x=>'<td>'+x.toFixed(2)+'</td>').join('')+'<td>'+r.assignments.map(a=>'D'+(a.domain+1)+' ('+a.hkl+')').join(' / ')+
    (r.assignments.length>1?' · '+common:'')+'</td><td>'+(r.error*100).toFixed(2)+'</td>'+(verified?'<td>'+(r.snr?.toFixed(1)??'—')+'</td>':'')+'</tr>').join('')+'</tbody></table>':''
  paint()
 }
 function clearProfile(){
  profileFile=null
  ++profileTicket
  appliedProfile=azimuthFit=null
  el('Profile').value=''
  el('RemoveProfile').disabled=true
  el('ProfileStatus').textContent=''
  delete el('ProfileStatus').dataset.state
 }
 function restoreGeometry(){
  if(!originalSource||!appliedProfile)return
  source=originalSource;starReference=originalReference
  clearProfile();detect()
 }
 function load(){
  ++ticket;originalFile=null;markerSource='reference';el('Background').checked=true;sample=BlindData[el('Example').value];size=sample.size;source=starReference=null
  originalSource=originalReference=null;clearProfile();el('Profile').disabled=true
  el('Shape').value='spot';el('Phase').value='';el('DiskRadius').parentElement.hidden=true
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
  const disks=el('Shape').value==='disk'
  // Preserve the observations across a geometry change. Interpolate the preview
  // separately so a weak or nearby disk does not appear or disappear on resampling.
  const detected=disks?TEMMarkers.fromImage(originalSource||source,undefined,val('DiskRadius')):TEMMarkers.fromImage(source)
  if(disks&&azimuthFit)detected.points=detected.points.map(point=>Rings.correct(point,azimuthFit))
  markerSource='automatic';reserve=detected.reserve;weak=detected.weak;cyclic=detected.cyclic
  writePoints(detected.points)
  invalidate()
  if(detected.status!=='marked')status('insufficient')
 }
 async function openImage(url,name,calibration){
  const id=++ticket,image=new Image()
  try{
   image.src=url;await image.decode()
   const dimensions=[image.naturalWidth,image.naturalHeight]
   const reference=AuStarReference.eligible(...dimensions)?await AuStarReference.load():null
   if(id!==ticket||!canvas.isConnected)return false
   originalFile=null;sample=null;source=image;starReference=reference;el('Background').checked=true;size=dimensions
   originalSource=calibration?null:image;originalReference=originalSource?reference:null
   if(calibration){el('Shape').value='spot';el('DiskRadius').parentElement.hidden=true}
   clearProfile();el('Profile').disabled=!originalSource
   el('Source').textContent=name
   el('Reference').hidden=true;el('Reveal').disabled=true;el('Detect').disabled=false
   for(const field of ['Scale','G','Pixels'])el(field).value=calibration?.[field]??''
   detect()
   return true
  }catch{if(id===ticket&&canvas.isConnected)status('imageError');return false}
 }
 el('File').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const url=URL.createObjectURL(file)
  try{if(await openImage(url,file.name))originalFile=file}finally{URL.revokeObjectURL(url)}
 }
 el('Profile').onchange=async e=>{
  const file=e.target.files[0],id=++profileTicket,raw=originalSource
  if(!file||!raw)return
  let value
  try{if(file.size<=8192)value=JSON.parse(await file.text())}catch{}
  if(id!==profileTicket||raw!==originalSource||!canvas.isConnected)return
  const fit=TEMAzimuth.readProfile(value,...size)
  if(!fit){
   restoreGeometry()
   el('Profile').value=''
   el('ProfileStatus').dataset.state='invalid'
   el('ProfileStatus').textContent=T('Проверьте формат профиля и размеры исходного изображения.|Check the profile format and source image dimensions.|请检查配置格式和原始图像尺寸。')
   return
  }
  source=TEMAzimuth.correctedCanvas(raw,fit)
  starReference=null;appliedProfile=value;profileFile=file;azimuthFit=fit
  el('RemoveProfile').disabled=false
  el('ProfileStatus').dataset.state='corrected'
  el('ProfileStatus').textContent=T('Пятна размечены в исправленной геометрии.|Spot coordinates use the corrected geometry.|斑点坐标采用校正后的几何。')
  detect()
 }
 el('RemoveProfile').onclick=restoreGeometry
 async function openStar(image,radius,caption){
  el('File').value=''
  el('U').value=200;el('L').value=500;el('Unc').value=2;el('Tolerance').value=3
  const g=Math.sqrt(3)/phases.Au[0]
  if(await openImage(image,caption,{G:10*g,Pixels:radius,Scale:B.cameraScale(g,radius,200,500)}))
   runPenta(true)
 }
 el('Star').onclick=()=>openStar(AuStarExample.image,24,'Zhang et al. · Fig. 1e')
 el('StarSmall').onclick=()=>openStar(AuStarExample.reduced,19.1,'Zhang et al. · Fig. 1e · 73 px')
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
 function download(lines,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8'}))
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 el('Csv').onclick=()=>{
  const extraHeader=appliedProfile?',azimuth_ratio,azimuth_angle_deg':''
  const extraValues=appliedProfile?[appliedProfile.ratio,appliedProfile.angle*180/Math.PI]:[]
  if(penta&&!el('Csv').disabled){
   const header='status,spot,x_px,y_px,domains,hkl,shared,relative_error_pct,center_x_px,center_y_px,mm_per_pixel,evidence,contrast_snr,rotated_controls,spot_detector,rotated_control_angles_deg,outer_azimuth_offset_deg,outer_score_margin,inner_score_margin,marker_source'+extraHeader
   const rows=penta.rows.map((r,i)=>[penta.status,i+1,...r.point,r.assignments.map(a=>a.domain+1).join('|'),
    r.assignments.map(a=>a.hkl).join('|'),r.assignments.length>1,100*r.error,...penta.origin,penta.fittedScale,r.evidence,r.snr,penta.controls?.join('|'),r.detector||(r.evidence==='geometry'||r.evidence==='held_out'&&penta.verification!=='inner_held_out'?'peak':''),penta.controlAngles?.join('|'),penta.outerAngleOffset,penta.outerMargin,penta.innerMargin,markerSource,...extraValues].join(','))
   return download([header,...rows],'TEM-Au-five-domains.csv')
  }
  if(!result?.candidates.length)return
  const {kv,L,scale,tolerance,uncertainty}=parameters
  const header='status,phase,zone,plausible,matches,total,directions,rms_pct,U_kV,L_mm,nominal_mm_per_px,scale_uncertainty_pct,spot_tolerance_pct,offset_pct,fitted_mm_per_px,spot,x_px,y_px,hkl,d_A,relative_error_pct,marker_source,domain,twin_status,twin_hkl,twin_d_A,twin_error_pct,twin_zone,twin_plane,twin_directions,twin_angle_deg,twin_held_out,twin_domains'+extraHeader
  const lines=result.candidates.flatMap(hit=>{
   const variant=['ambiguous','multiple'].includes(hit.twin?.status)?null:hit.twin?.best
   return reflections(hit).map(({point:[x,y],main:row,twin,kind},i)=>{
    return [result.status,hit.name,hit.axis.join(' '),result.plausible.includes(hit),hit.count,result.observed,hit.directions,hit.error,
     kv,L,scale,uncertainty,tolerance,hit.offset,hit.fittedScale,i,x,y,i?row?.hkl:'0 0 0',row?.d,row?row.err*100:'',markerSource,kind,hit.twin?.status,twin?.hkl,twin?.d,twin?twin.err*100:'',
     variant?.axis.join(' '),variant?.normal.join(' '),variant?.directions,variant?.angle,twin?!!twin.heldOut:'',twin?.domains?.join('|'),...extraValues].join(',')
   })
  })
  download([header,...lines],'TEM-blind.csv')
 }
 canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect(),[w,h]=size,scale=w/box.width
  const x=(e.clientX-box.left)*scale,y=(e.clientY-box.top)*h/box.height
  const i=points.findIndex(([a,b],n)=>n>0&&Math.hypot(a-x,b-y)<scale*8)
  const edited=points.slice()
  if(i<0)edited.push([x,y]);else edited.splice(i,1)
  markerSource='manual';writePoints(edited);invalidate()
 }
 el('Shape').onchange=()=>{
  el('DiskRadius').parentElement.hidden=el('Shape').value!=='disk'
  detect()
 }
 el('DiskRadius').onchange=detect
 el('Phase').onchange=invalidate
 el('Background').onchange=paint
 el('Points').oninput=()=>{markerSource='manual';invalidate()}
 for(const id of ['U','L','Scale','Tolerance','Unc'])el(id).oninput=invalidate
 el('Detect').onclick=detect;el('Run').onclick=run;el('Penta').onclick=()=>runPenta();el('PentaWeak').onclick=()=>runPenta(true);el('Reset').onclick=el('Example').onchange=load
 load()
}
