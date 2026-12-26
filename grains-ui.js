function grainsUI(){
 const T=t,G=Grains
 const title=T('Два зерна TEM|TEM two grains|双晶粒衍射')
 const btn=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const heading=label=>'<h2>'+T(label)+'</h2>'
 const select=(id,label,items)=>'<label class="stacked">'+T(label)+'<select id="'+id+'">'+items+'</select></label>'
 const phasesList=options(Object.keys(phases),'Si')
 const colors={center:'#fff',a:'#68d9ff',b:'#ffc76c',shared:'#f7a5ed',double:'#36d799',unassigned:'#ddd'}
 const labels={a:'A',b:'B',shared:T('Общие|Shared|共有'),double:T('Кандидат двойной дифракции|Double-diffraction candidate|双重衍射候选'),unassigned:T('Без индекса|Unassigned|未标定')}
 $('.toolbar').textContent=title
 left.innerHTML=heading('Электронограмма|Diffraction pattern|电子衍射花样')+
  select('grainExample','Учебный пример|Practice example|练习示例',
   '<option value="same">'+T('Si / Si · разные зоны|Si / Si · different zones|Si / Si · 不同晶带')+'</option>'+
   '<option value="double">'+T('Si · расчётные суммы|Si · simulated vector sums|Si · 矢量和模拟')+'</option>'+
   '<option value="mixed">Si / Cu</option><option value="gan">Si / w-GaN</option><option value="si-wire">'+T('Si · электронограмма Cayron|Si · Cayron diffraction pattern|Si · Cayron 电子衍射图')+'</option>'+
   '<option value="si-film-dd">'+T('Si · тонкая плёнка Cayron|Si · Cayron thin film|Si · Cayron 薄膜')+'</option>'+
   '<option value="shared">'+T('Si / Si · общие пятна|Si / Si · shared spots|Si / Si · 共有斑点')+'</option>'+
   '<option value="single">'+T('Si · одно зерно|Si · one grain|Si · 单晶粒')+'</option>')+
  btn('grainReset','Загрузить пример заново|Reload example|重新载入示例')+
  '<label class="grainFilePicker">'+T('Открыть файл изображения|Open image file|打开图像文件')+'<input id="grainFile" type="file" accept="image/*"></label>'+
  heading('Калибровка|Calibration|标定参数')+
  number('grainKv',T('Напряжение, кВ|Voltage, kV|电压，kV'),G.energy.kv)+
  number('grainCamera',T('Длина камеры, мм|Camera length, mm|相机长度，mm'),G.energy.camera)+
  number('grainScale',T('Масштаб исходника, мм/пиксель|Source scale, mm/pixel|原图比例，mm/像素'),G.energy.scale)+
  select('grainPhaseA','Фаза A|Phase A|A 相',phasesList)+select('grainPhaseB','Фаза B|Phase B|B 相',phasesList)+
  '<label>'+T('Известный двойник Σ3 (куб.)|Known cubic Σ3 twin|已知立方 Σ3 孪晶')+'<input id="grainTwin" type="checkbox"></label>'+
  number('grainTolerance',T('Допуск, %|Tolerance, %|容差，%'),G.energy.tolerance)+
  '<label>'+T('Локальный контраст|Local contrast|局部对比度')+'<input id="grainLocal" type="checkbox"></label>'+
  number('grainThreshold',T('Порог контраста, %|Contrast threshold, %|对比度阈值，%'),12)+
  btn('grainDetect','Найти пятна|Detect spots|检测斑点')+
  btn('grainFit','Индексировать две зоны|Index two zones|标定两个晶带')+
  '<label>'+T('Проверять суммы для Si / Si|Check vector sums for Si / Si|检查 Si / Si 的矢量和')+'<input id="grainDouble" type="checkbox" checked></label>'
 view.innerHTML='<canvas id="grainCanvas" role="img" aria-label="'+title+'"></canvas>'+
  '<p id="grainSource"></p>'+
  '<div id="grainLegend">'+Object.keys(labels).map(k=>'<span style="--marker:'+colors[k]+'">'+labels[k]+'</span>').join('')+'</div>'+
  '<details><summary>'+T('Уточнить центр и пятна|Adjust center and spots|修正中心和斑点')+'</summary>'+
  '<p>'+T('Щёлкните на снимке или введите координаты в пикселях показанного изображения.|Click the pattern or enter coordinates in displayed image pixels.|点击衍射图，或输入以显示图像像素为单位的坐标。')+'</p>'+
  select('grainEdit','Действие|Action|操作',
    '<option value="toggle">'+T('Добавить или убрать пятно|Add or remove spot|添加或移除斑点')+'</option>'+
    '<option value="center">'+T('Указать прямой пучок|Set direct beam|设定直射束位置')+'</option>')+
  '<div class="row">'+number('grainX','X',0)+number('grainY','Y',0)+btn('grainApply','Применить|Apply|应用')+'</div></details>'+
  '<div id="grainFilterWrap" hidden>'+select('grainTableFilter','Строки таблицы|Table rows|表格行',
   '<option value="all">'+T('Все пятна|All spots|所有斑点')+'</option><option value="double">'+labels.double+'</option>')+'</div>'+
  '<div id="grainRows"></div>'+btn('grainCsv','↓ CSV')
 right.innerHTML=heading('Результат|Result|结果')+
  '<p id="grainStatus" role="status"></p><p id="grainDoubleStatus"></p><div id="grainZones"></div>'+
  '<p>'+T('Для каждого зерна нужны четыре собственных пятна как минимум в двух направлениях. Пятна, совпадающие в обеих решётках, получают два набора индексов.|Each grain requires four exclusive spots in at least two directions. Coincident spots retain both sets of indices.|每个晶粒至少需要四个独有斑点，且分布在至少两个方向上。两套点阵共有的斑点保留两套指数。')+'</p>'+
  '<p>'+T('Для своего снимка задайте масштаб и фазы, затем проверьте положение прямого пучка. В Si / Si проверьте, совпадает ли дополнительное пятно с суммой двух прямых отражений разных зёрен. По одному совпадению механизм установить нельзя.|For your image, set the scale and phases, then check the direct beam. In Si / Si, compare extra spots with sums of two direct reflections from different grains. A positional match alone cannot identify the mechanism.|分析自己的图像时，请设置比例和物相，再检查直射束位置。对于 Si / Si，比较额外斑点与不同晶粒两个直接反射的矢量和。仅凭位置吻合无法确定成因。')+'</p>'
 const canvas=$('#grainCanvas'),ctx=canvas.getContext('2d')
 const source=document.createElement('canvas'),src=source.getContext('2d',{willReadFrequently:true})
 const status=$('#grainStatus'),file=$('#grainFile'),csv=$('#grainCsv')
 const val=id=>Number($('#'+id).value)
 let points=[],result=null,sourceScale=1,loadId=0,centerOverride=null,replayParams,originalFile
 const project=projectCapture(csv.parentElement,'grainProject',()=>{
  return result?.rows?ProjectAnalysis.capture('grains',$('#grainSource').textContent,replayParams,ProjectAnalysis.grains(replayParams,result)):null
 },()=>originalFile)

 function show(){
  canvas.width=source.width;canvas.height=source.height
  ctx.drawImage(source,0,0)
  const groups=new Map(result?.rows?.map(row=>[row.id,row.group]))
  ctx.lineWidth=canvas.classList.contains('grainPublished') ? .45:Math.max(1.5,source.width/380)
  points.forEach(([x,y],i)=>{
   const group=i===0?'center':groups.get(i-1)||'unassigned'
   ctx.strokeStyle=colors[group]
   const dash=canvas.classList.contains('grainPublished')?1:4
   ctx.setLineDash(group==='double'?[dash,dash]:[])
   ctx.beginPath()
   const radius=canvas.classList.contains('grainPublished')?(i===0?3.5:1.55):Math.max(i===0?10:7,source.width/100)
   ctx.arc(x,y,radius,0,2*Math.PI)
   ctx.stroke()
  })
 }
 function report(){
  const messages={
   invalid:'Проверьте параметры калибровки и допуск от 0 до 4 %.|Check calibration and use a tolerance above 0 and up to 4%.|请检查标定参数，并将容差设为大于 0 且不超过 4%。',
   insufficient:'Нужно не менее восьми пятен помимо прямого пучка.|At least eight spots are needed in addition to the direct beam.|除直射束外，至少需要八个斑点。',
   unresolved:'Вторая зона не подтверждена.|A second zone could not be established.|无法确认第二个晶带。',
   partial:'Найдены кандидаты двух зон. Значительная часть пятен не индексирована.|Two candidate zones found. Many spots remain unassigned.|找到两个候选晶带，仍有较多斑点未标定。',
   ambiguous:'Две зоны поддерживаются данными. Есть альтернативное распределение пятен.|The spots support two zones. Another assignment fits nearly as well.|斑点支持两个晶带，但也存在拟合接近的另一种归属方案。',
   resolved:'Найдены две зоны.|Two zones found.|找到两个晶带。'
  }
  $('#grainDouble').disabled=$('#grainPhaseA').value!=='Si'||$('#grainPhaseB').value!=='Si'
  $('#grainTwin').disabled=$('#grainPhaseA').value!==$('#grainPhaseB').value||phases[$('#grainPhaseA').value][1]==='H'
  if($('#grainTwin').disabled)$('#grainTwin').checked=false
  status.dataset.state=result?.status||'ready'
  status.textContent=result?T(messages[result.status]):T('Пятен помимо прямого пучка|Spots excluding direct beam|斑点数（不含直射束）')+' · '+Math.max(0,points.length-1)
  if(result?.single!==undefined)status.textContent+=' '+T('Одна зона|One zone|单晶带')+' '+result.single+'/'+result.total+'.'
  if(result?.rows)status.textContent+=' '+T('Прямые отражения двух зон|Direct reflections in two zones|两个晶带的直接反射')+' '+result.covered+'/'+result.total+'.'
  $('#grainDoubleStatus').textContent=result?.rows&&result.status!=='ambiguous'&&$('#grainDouble').checked&&!$('#grainDouble').disabled?
   T('Кандидаты двойной дифракции|Double-diffraction candidates|双重衍射候选')+' · '+result.doubleCount:''
  $('#grainZones').innerHTML=result?.rows?[result.a,result.b].map((fit,i)=>{
   const letter=i?'B':'A',phase=$('#grainPhase'+letter).value
   const axis=phases[phase][1]==='H'?Crystal.millerBravais(fit.axis):fit.axis
   return '<p><strong>'+letter+' · '+esc(phase)+' ['+axis.join(' ')+']</strong><br>'+
    T('Собственных пятен|Exclusive spots|独有斑点')+' '+(i?result.onlyB:result.onlyA)+' · RMS '+(100*fit.error).toFixed(2)+' %</p>'
  }).join(''):''
  const headers=['#',T('Распределение|Assignment|归属'),'d (Å)','A (h k l)','B (h k l)']
  const showSum=result?.doubleCount>0
  $('#grainFilterWrap').hidden=!showSum
  if(!showSum)$('#grainTableFilter').value='all'
  const onlySums=$('#grainTableFilter').value==='double'
  if(showSum)headers.push(T('Сумма пятен A + B|Spot sum A + B|斑点矢量和 A + B'))
  $('#grainRows').innerHTML=result?.rows?'<table><thead><tr>'+headers.map(x=>'<th scope="col">'+x+'</th>').join('')+
    '</tr></thead><tbody>'+result.rows.filter(row=>!onlySums||row.double).map(row=>'<tr data-group="'+row.group+'"><td>'+(row.id+1)+'</td><td>'+labels[row.group]+
    '</td><td>'+(row.double?'—':row.d.toFixed(4))+'</td><td>'+(row.a?.hkl||'—')+'</td><td>'+(row.b?.hkl||'—')+'</td>'+
    (showSum?'<td>'+(row.double?'#'+row.double.a.spot+' + #'+row.double.b.spot+' · '+(100*row.double.fittedError).toFixed(2)+' %':'—')+'</td>':'')+'</tr>').join('')+
    '</tbody></table>':''
  project.disabled=csv.disabled=!result?.rows
  show()
 }
 function fit(){
  const options={kv:val('grainKv'),camera:val('grainCamera'),scale:val('grainScale')*sourceScale,
   tolerance:val('grainTolerance'),phaseA:$('#grainPhaseA').value,phaseB:$('#grainPhaseB').value,twin:$('#grainTwin').checked,double:$('#grainDouble').checked}
  replayParams={points,options}
  result=G.index(points,options)
  report()
 }
 function detect(){
  const threshold=val('grainThreshold')
  if(!(threshold>0&&threshold<100)){
   status.textContent=T('Введите порог контраста между 0 и 100 %.|Enter a contrast threshold between 0 and 100%.|请输入介于 0 和 100% 之间的对比度阈值。')
   return false
  }
  const pixels=src.getImageData(0,0,source.width,source.height)
  points=$('#grainLocal').checked?GrainPeaks.detect(pixels,threshold/100,centerOverride):Crystal.spots(pixels,threshold/100)
  result=null
  report()
  return true
 }
 function setParameters(e){
  $('#grainKv').value=e.kv;$('#grainCamera').value=e.camera;$('#grainScale').value=e.scale
  $('#grainTolerance').value=e.tolerance;$('#grainThreshold').value=12
  $('#grainPhaseA').value=e.phaseA;$('#grainPhaseB').value=e.phaseB;$('#grainTwin').checked=Boolean(e.twin)
  $('#grainLocal').checked=false;$('#grainDouble').checked=true;$('#grainTableFilter').value='all';centerOverride=null
 }
 async function published(id,film){
  const image=new Image(),e=film?GrainData.film011:GrainData.siWire
  image.src=film?e.image:GrainData.image
  try{await image.decode()}catch{
   if(id===loadId&&canvas.isConnected)status.textContent=T('Электронограмма не прочитана.|Could not load the diffraction pattern.|无法载入电子衍射图。')
   return
  }
  if(id!==loadId||!canvas.isConnected)return
  sourceScale=1
  source.width=image.naturalWidth;source.height=image.naturalHeight
  src.drawImage(image,0,0)
  canvas.classList.add('grainPublished')
  setParameters(e.parameters)
  if(film){
   $('#grainLocal').checked=true
   $('#grainThreshold').value=e.threshold
   detect()
  }else points=[e.center,...e.spots.map(([x,y])=>[x,y])]
  $('#grainSource').textContent=(film?T('Эксперимент · тонкая плёнка|Experiment · thin film|实验 · 薄膜'):
   T('Эксперимент · оцифрованные пятна|Experiment · digitized spots|实验 · 数字化斑点'))+
   ' · Cayron et al. · Fig. 12 · CC BY 2.0 UK'
  fit()
 }
 function example(){
  const id=++loadId;file.value='';originalFile=null
  const mode=$('#grainExample').value
  if(mode==='si-wire'||mode==='si-film-dd'){published(id,mode==='si-film-dd');return}
  canvas.classList.remove('grainPublished')
  const e=G.example(mode)
  source.width=e.width;source.height=e.height;sourceScale=1
  src.fillStyle='#15191f';src.fillRect(0,0,e.width,e.height)
  for(const {xy:[x,y],group} of e.points){
   const radius=group==='center'?6:group==='b'?3:group==='unassigned'?2.5:3.5
   src.fillStyle=group==='b'?'#9ca8b1':group==='unassigned'?'#6c7378':'#e5e9ec'
   src.beginPath();src.arc(x,y,radius,0,2*Math.PI);src.fill()
  }
  setParameters(e)
  $('#grainSource').textContent=T('Расчётное изображение|Synthetic image|模拟图像')
  detect();fit()
 }
 async function loadImage(){
  const selected=file.files[0]
  if(!selected)return
  const id=++loadId,objectUrl=URL.createObjectURL(selected),image=new Image()
  try{
   image.src=objectUrl
   await image.decode()
   if(id!==loadId||!canvas.isConnected)return
   canvas.classList.remove('grainPublished')
   originalFile=selected
   const down=Math.min(1,1400/Math.max(image.naturalWidth,image.naturalHeight))
   source.width=Math.max(1,Math.round(image.naturalWidth*down))
   source.height=Math.max(1,Math.round(image.naturalHeight*down))
   sourceScale=1/down;centerOverride=null
   src.fillStyle='#000';src.fillRect(0,0,source.width,source.height)
   src.drawImage(image,0,0,source.width,source.height)
   $('#grainSource').textContent=selected.name+' · '+image.naturalWidth+' × '+image.naturalHeight
   detect()
  }catch{
   if(id===loadId&&canvas.isConnected)status.textContent=T('Изображение не прочитано.|Could not read the image.|无法读取图像。')
  }finally{URL.revokeObjectURL(objectUrl)}
 }
 function adjust(x,y){
  if(!(x>=0&&y>=0&&x<source.width&&y<source.height))return
  const distance=([px,py])=>Math.hypot(x-px,y-py)
  if($('#grainEdit').value==='center'||!points.length){
   centerOverride=[x,y]
   points=[centerOverride,...points.slice(1).filter(p=>distance(p)>4)]
  }else if(distance(points[0])>4){
   const radius=canvas.classList.contains('grainPublished')?2:Math.max(5,source.width/150)
   const i=points.findIndex((p,i)=>i>0&&distance(p)<radius)
   if(i>0)points.splice(i,1)
   else if(points.length<=100)points.push([x,y])
  }
  result=null;report()
 }
 csv.onclick=()=>{
  const header='spot,x_display_px,y_display_px,d_angstrom,assignment,phase_a,hkl_a,error_a_percent,phase_b,hkl_b,error_b_percent,sum_parent_a,sum_hkl_a,sum_parent_b,sum_hkl_b,sum_fit_error_percent,sum_measured_error_percent,sum_paths'
  const rows=result.rows.map(row=>[
   row.id+1,...points[row.id+1].map(x=>x.toFixed(3)),row.double?'':row.d.toFixed(6),row.group,
   $('#grainPhaseA').value,row.a?.hkl||'',row.a?(row.a.err*100).toFixed(5):'',
   $('#grainPhaseB').value,row.b?.hkl||'',row.b?(row.b.err*100).toFixed(5):'',
   row.double?.a.spot,row.double?.a.hkl,row.double?.b.spot,row.double?.b.hkl,
   row.double?(row.double.fittedError*100).toFixed(5):'',row.double?(row.double.measuredError*100).toFixed(5):'',row.double?.paths
  ].join(','))
  const url=URL.createObjectURL(new Blob([[header,'0,'+points[0].join(',')+',,direct_beam'+','.repeat(13),...rows].join('\n')+'\n'],{type:'text/csv'}))
  const link=document.createElement('a');link.href=url;link.download='tem-grains.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 $('#grainExample').onchange=example;$('#grainReset').onclick=example
 $('#grainLocal').onchange=()=>{
  $('#grainThreshold').value=$('#grainLocal').checked?3.5:12
  detect()
 }
 $('#grainTableFilter').onchange=report
 $('#grainDouble').onchange=()=>{if(result)fit()}
 $('#grainDetect').onclick=detect;$('#grainFit').onclick=fit;file.onchange=loadImage
 $('#grainApply').onclick=()=>adjust(val('grainX'),val('grainY'))
 for(const name of ['Kv','Camera','Scale','Tolerance','PhaseA','PhaseB','Twin']){
  $('#grain'+name).onchange=()=>{result=null;report()}
 }
 canvas.onclick=event=>{
  const rect=canvas.getBoundingClientRect()
  const x=(event.clientX-rect.left)*canvas.width/rect.width,y=(event.clientY-rect.top)*canvas.height/rect.height
  $('#grainX').value=x.toFixed(2);$('#grainY').value=y.toFixed(2)
  adjust(x,y)
 }
 example()
}
