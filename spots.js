function spotsUI(){
 const T=t
 left.innerHTML='<h2>'+T('Условия съёмки|Acquisition|采集参数')+'</h2>'+
 number('voltage','U (kV)',200)+number('camera','L (mm)',500)+number('pixel','mm / px',.04)+
 number('tolerance',T('Допуск, %|Tolerance, %|容差 %'),1.5)+
 '<h3>'+T('Фильтр по фазе|Phase filter|物相筛选')+'</h3><select id="phase"><option value="">'+T('Все фазы|All phases|全部物相')+'</option>'+options(Object.keys(phases).sort())+'</select>'+
 '<h3>'+T('Разметка|Markers|标注')+'</h3><label>'+T('Порог|Threshold|阈值')+'<input id="cut" type="range" min="5" max="90" value="35"></label>'+
 '<button id="recognize" class="primary">'+T('Найти пятна|Detect spots|检测斑点')+'</button><button id="recenter">'+T('Указать центр|Set center|标记中心')+'</button><button id="remove">'+T('Очистить|Clear|清除')+'</button>'+
 '<p>'+T('Сверьте центр (000). При нескольких решениях проверьте альтернативы. Щелчок добавляет или удаляет пятно. Для индексации нужны хотя бы два неколлинеарных рефлекса.|Verify the center (000) and any alternatives. Click to add or remove a spot. At least two non-collinear reflections are required.|请核对中心 (000) 和其他候选中心。单击增删斑点。至少需要两个不共线的衍射斑点。')+'</p>'
 view.innerHTML='<h2>'+T('Электронная дифракция · монокристалл|Single-crystal electron diffraction|单晶电子衍射')+'</h2><div class="row"><input type="file" id="spotfile" accept="image/*"><button id="example">'+T('Пример · Si|Example · Si|示例 · Si')+'</button><button id="hex">GaN [001]</button></div><p id="stateText"></p><canvas id="spotmap"></canvas><h3 id="zone"></h3><div id="indexed"></div>'
 right.innerHTML='<h2>'+T('Кандидаты|Candidates|候选物相')+'</h2><div id="results"></div><p>'+T('Указаны ось зоны [uvw], доля совпадений и среднеквадратичная относительная ошибка векторов. Симметрично эквивалентные индексы и обратная ось возможны.|Zone axis [uvw], matches and relative vector RMS error. Symmetry-equivalent indices and the reverse axis are possible.|显示晶带轴 [uvw]、匹配数与矢量相对均方根误差。可能存在对称等价指数及反向晶带轴。')+'</p><p>'+T('Проверьте масштаб и независимые отражения. Одна проекция не доказывает состав.|Check the scale and independent reflections. A single projection cannot establish composition.|请核对标定和独立反射。单一投影不能确定成分。')+'</p>'
 view.insertAdjacentHTML('beforeend','<button id="report">↓ CSV · '+T('Все отметки|All markers|所有标记')+'</button>')
 right.insertAdjacentHTML('beforeend','<div id="hexaxis"></div>'+number('uncertainty',T('Погрешность масштаба, %|Scale uncertainty, %|标尺误差 %'),1)+'<p id="spread"></p>')
 right.insertAdjacentHTML('beforeend','<button id="openGrains">'+T('Распознать два зерна|Index two grains|标定两个晶粒')+'</button>')
 right.insertAdjacentHTML('beforeend','<button id="openGaN">'+T('Сравнить оси зоны GaN|Compare GaN zone axes|比较 GaN 晶带轴')+'</button>')
 right.insertAdjacentHTML('beforeend','<button id="openBlind">'+T('Искать без подсказки состава|Search without a composition hint|在无成分提示下搜索')+'</button>')
 $('#openBlind').onclick=()=>{page=15;render()}
 $('#openGaN').onclick=()=>{page=13;render()}
 $('#openGrains').onclick=()=>{page=10;render()}
 let active=null
 $('#uncertainty').oninput=()=>show(active)
 $('#uncertainty').onchange=()=>{if(uploaded&&!$('#phase').value)solve()}
 $('#report').onclick=()=>{
  const header='phase,zone,zone4,U_kV,L_mm,mm_per_pixel,x_px,y_px,hkl,d_A,error_pct,d_min_A,d_max_A,scale_error_pct'
  const lines=points.map(([x,y],i)=>{
   const row=active?.rows.find(r=>r.id===i-1),u=+$('#uncertainty').value
   const range=row?Crystal.bounds(row.d,+$('#voltage').value,u):null
   return [active?.name,active?.axis.join(' '),active&&phases[active.name][1]==='H'?Crystal.millerBravais(active.axis).join(' '):'',$('#voltage').value,$('#camera').value,$('#pixel').value,x,y,i?row?.hkl:'0 0 0',row?.d,row?100*row.err:'',range?.[0],range?.[1],u].join(',')
  })
  const a=document.createElement('a');a.download='SAED.csv'
  a.href=URL.createObjectURL(new Blob([[header,...lines].join('\n')],{type:'text/csv;charset=utf-8'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const canvas=$('#spotmap'),ctx=canvas.getContext('2d')
 let source,points=[],solutions=[],center=false,example='',uploaded=false,originalFile,replayParams
 const project=projectCapture(view,'spotsProject',()=>{
  const params={...replayParams,uncertainty:+$('#uncertainty').value,selected:active?solutions.indexOf(active):0}
  return ProjectAnalysis.capture('spots',example,params,ProjectAnalysis.spots(params,active??null))
 },()=>originalFile)
 function show(hit){
  canvas.dataset.origin=JSON.stringify(points[0]||null)
  active=hit;project.disabled=!points.length||solutions.indexOf(hit)>9;$('#report').disabled=!points.length
  $('#hexaxis').textContent=hit&&phases[hit.name][1]==='H'?'[uvw] → [UVTW] · ['+Crystal.millerBravais(hit.axis).join(' ')+']':''
  const row=hit?.rows[0],range=row&&Crystal.bounds(row.d,+$('#voltage').value,+$('#uncertainty').value)
  $('#spread').textContent=!hit?'':range?'('+row.hkl+') · d = '+range.map(x=>x.toFixed(4)).join(' … ')+' Å · '+T('только вклад масштаба|scale contribution only|仅考虑标尺误差'):'0 ≤ Δ < 100 %'
  ctx.drawImage(source,0,0)
  const size=Math.max(9,canvas.width/65)
  ctx.font='bold '+size+'px Segoe UI';ctx.lineWidth=size*.14
  points.forEach(([x,y],i)=>{
   const row=hit?.rows.find(r=>r.id===i-1)
   ctx.strokeStyle=i===0?'#ffc355':row?'#44f5d3':'#ff7167'
   ctx.beginPath();ctx.arc(x,y,size*.76,0,Math.PI*2);ctx.stroke()
   const label=i===0?'000':row?row.hkl:'?'
   let w=ctx.measureText(label).width+8,tx=Math.max(0,Math.min(x+size,canvas.width-w)),ty=y<size*1.6?y+size*2:y-size*.5
   ctx.fillStyle='#07172ce6';ctx.fillRect(tx,ty-size,w,size*1.3);ctx.fillStyle=ctx.strokeStyle;ctx.fillText(label,tx+4,ty)
  })
  $('#zone').textContent=hit?hit.name+' · ['+hit.axis.join(' ')+'] · '+hit.count+'/'+(points.length-1):T('Нет решения. Проверьте разметку и калибровку.|No solution. Check markers and calibration.|无解。请检查标记和标定。')
  $('#indexed').innerHTML=hit?'<table><tr><th>h k l</th><th>x (px)</th><th>y (px)</th><th>d (Å)</th><th>Δ (%)</th></tr>'+hit.rows.map(r=>'<tr><td>'+r.hkl+'</td><td>'+points[r.id+1][0].toFixed(1)+'</td><td>'+points[r.id+1][1].toFixed(1)+'</td><td>'+r.d.toFixed(4)+'</td><td>'+(r.err*100).toFixed(2)+'</td></tr>').join('')+'</table>':''
  $('#results').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',solutions[i]===hit))
 }
 let robust=false,alternatives=[],choice=0
 const cycle=document.createElement('button')
 $('#recenter').before(cycle)
 function refresh(){
  cycle.id='cycle';cycle.style.display=alternatives.length<2?'none':''
  cycle.textContent=T('Сменить центр|Cycle centers|切换中心')+' · '+(choice+1)+'/'+alternatives.length
 }
 function resetChoices(){alternatives=[];choice=0;refresh()}
 cycle.onclick=()=>{if(!alternatives.length)return;choice=(choice+1)%alternatives.length;points=alternatives[choice].slice();refresh();solve()}
 function solve(){
  center=false
  $('#stateText').textContent=example+' · '+T('Рефлексы|Spots|斑点')+' '+Math.max(0,points.length-1)
  const [kv,L,scale,tolerance,phase]=acquisition()
  replayParams={points,kv,L,scale,tolerance,phase,robust,uploaded,uncertainty:+$('#uncertainty').value}
  solutions=ProjectAnalysis.solveSpots(replayParams)
  $('#results').innerHTML=solutions.slice(0,10).map(h=>'<button>'+h.name+' ['+h.axis.join(' ')+'] · '+h.count+'/'+(points.length-1)+' · '+h.error.toFixed(2)+'%</button>').join('')
  $('#results').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(solutions[i]))
  show(solutions[0])
 }
 const acquisition=()=>[+$('#voltage').value,+$('#camera').value,+$('#pixel').value,+$('#tolerance').value,$('#phase').value]
 function detect(){
  canvas.width=source.naturalWidth||source.width;canvas.height=source.naturalHeight||source.height
  ctx.drawImage(source,0,0)
  resetChoices();robust=!!$('#phase').value
  if(uploaded){
   points=TEMMarkers.fromImage(source,7*+$('#cut').value/35).points
  }else{
   points=Crystal.spots(ctx.getImageData(0,0,canvas.width,canvas.height),+$('#cut').value/100,acquisition(),alternatives).slice()
  }
  refresh()
  solve()
 }
 let loadId=0
 const real=document.createElement('div')
 real.innerHTML='<h3>'+T('Из публикаций · SAED|Published SAED|文献选区电子衍射')+'</h3>'+published.map((p,i)=>'<button data-paper="'+i+'">'+p.phase+' '+p.axis+'</button>').join('')+'<p id="paperInfo"></p>'
 left.append(real)
 for(const button of real.querySelectorAll('button'))button.onclick=async()=>{
  const ticket=++loadId,p=published[+button.dataset.paper],im=new Image()
  im.src='atlas/SAED-'+p.figure+'.jpg'
  await im.decode()
  if(ticket!==loadId)return
  uploaded=false;originalFile=null
  const [x,y,w,h]=p.crop,zoom=7
  source=document.createElement('canvas');source.width=w*zoom;source.height=h*zoom
  source.getContext('2d').drawImage(im,x,y,w,h,0,0,w*zoom,h*zoom)
  canvas.width=source.width;canvas.height=source.height
  resetChoices();robust=false;$('#cut').value=35
  points=p.points.map(pair=>pair.map(v=>(v+.5)*zoom))
  $('#phase').value=p.phase;$('#pixel').value=referenceScale(p)/zoom
  $('#voltage').value=200;$('#camera').value=500;$('#tolerance').value=6
  $('#spotfile').value=''
  example=(p.figure==='CuSi'?'Cemin et al. · Fig. 5a':'Kim & Ra · Fig. 1d')+' · '+p.phase
  $('#paperInfo').textContent=T('Ручные метки. Эквивалентные U и L. Калибровка по |Manual markers. Equivalent U and L. Calibrated on |手动标记，等效电压和相机长度。标定反射 ')+p.ref
  solve()
 }
 const film=document.createElement('button')
 film.textContent=T('Модель [001] для выбранной фазы|Model [001] for selected phase|所选物相的 [001] 模型')
 $('#phase').after(film)
 film.onclick=()=>demo(false,$('#phase').value||'Si')
 function demo(hex,material=hex?'w-GaN':'Si'){
  ++loadId;uploaded=false;originalFile=null;$('#paperInfo').textContent=''
  source=document.createElement('canvas');source.width=960;source.height=650
  let c=source.getContext('2d')
  c.fillStyle='#091627';c.fillRect(0,0,960,650)
  let cell=phases[material]
  for(let h=-6;h<=6;h++)for(let k=-6;k<=6;k++){
   if(!allowed(cell[1],h,k,0))continue
   let [u,v]=reciprocal(cell,h,k,0),g=Math.hypot(u,v),r=500*Math.tan(2*Math.asin(g*wavelength(200)/2))/.04
   if(r>302)continue
   let theta=Math.atan2(v,u)+.24,x=463+r*Math.cos(theta),y=329-r*Math.sin(theta)
   let glow=c.createRadialGradient(x,y,0,x,y,g?12:19)
   glow.addColorStop(0,'#fff');glow.addColorStop(.33,'#bdeeff');glow.addColorStop(1,'#73bcff00')
   c.fillStyle=glow;c.fillRect(x-20,y-20,40,40)
  }
  $('#voltage').value=200;$('#camera').value=500;$('#pixel').value=.04;$('#phase').value=arguments.length>1?material:'';$('#cut').value=35;$('#tolerance').value=1.5
  $('#spotfile').value='';example=T('Расчётная картина|Simulated pattern|模拟衍射图')+' · '+material+' [001]'
  detect()
 }
 $('#spotfile').onchange=async e=>{
  let file=e.target.files[0];if(!file)return
  let img=new Image(),url=URL.createObjectURL(file)
  const ticket=++loadId;try{img.src=url;await img.decode();if(ticket!==loadId||!canvas.isConnected)return;originalFile=file;$('#paperInfo').textContent='';source=img;uploaded=true;example=file.name;$('#phase').value='';detect()}catch{$('#stateText').textContent=T('Ошибка чтения|Cannot read image|无法读取图像')}finally{URL.revokeObjectURL(url)}
 }
 canvas.onclick=e=>{
  resetChoices()
  let box=canvas.getBoundingClientRect(),s=canvas.width/box.width,x=(e.clientX-box.left)*s,y=(e.clientY-box.top)*s
  if(center||!points.length)points[0]=[x,y]
  else{
   let n=points.findIndex(([a,b],i)=>i&&Math.hypot(a-x,b-y)<s*10)
   if(n<0)points.push([x,y]);else points.splice(n,1)
  }
  solve()
 }
 $('#recenter').onclick=()=>{center=true;$('#stateText').textContent=T('Щёлкните в центре прямого пучка.|Click the direct beam center.|点击透射斑中心。')}
 $('#remove').onclick=()=>{resetChoices();points=[];solve();$('#recenter').click()}
 $('#recognize').onclick=$('#cut').onchange=detect
 left.querySelectorAll('input[type=number],select').forEach(x=>x.onchange=()=>{resetChoices();solve()})
 $('#example').onclick=()=>demo(false);$('#hex').onclick=()=>demo(true);demo(false)
}
