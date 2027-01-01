const cameraLink=location.hash==='#camera-calibration'
const $=q=>document.querySelector(q),left=$('aside'),right=$('aside:last-child'),view=$('section')
let page=location.hash==='#batch-reports'?17:location.hash==='#sample-project'?16:location.hash==='#tem-blind'?15:location.hash==='#tem-rings'?14:location.hash==='#gan-zones'?13:location.hash==='#tiox'?12:location.hash==='#tin'?11:location.hash==='#two-grains'?10:location.hash==='#sic'?9:location.hash==='#petrography'?8:location.hash==='#measurements'?7:0,method=cameraLink?'XRD':'SEM',photo=0,lang=$('#lang'),mat='Si',mode='angle'
const t=s=>s.split('|')[lang.selectedIndex]||s.split('|')[0]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const options=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+x+'</option>').join('')
const number=(id,title,value)=>'<label>'+title+'<input type="number" step="any" id="'+id+'" value="'+value+'"></label>'
const nav=['Практикум|Lab|实验','Атлас|Atlas|图谱','Дифракция|Diffraction|衍射','Поиск по снимку|Image matching|图像匹配','Монокристалл TEM|TEM spots|单晶衍射','RBS','Теория TEM|TEM theory|透射电镜理论','Измерения|Measurements|测量','Петрография|Petrography|岩相学','Политипы SiC|SiC polytypes|SiC 多型','Два зерна TEM|TEM two grains|双晶粒衍射','EDS и XRD · TiNₓ|EDS and XRD · TiNₓ|EDS 与 XRD · TiNₓ','Фазы TiOₓ|TiOₓ phases|TiOₓ 物相','Оси зоны GaN|GaN zone axes|GaN 晶带轴','Кольца TEM|TEM rings|TEM 衍射环','Неизвестная фаза TEM|Unknown TEM phase|TEM 未知物相','Проект образца|Sample project|样品项目','Очередь проектов|Batch reports|批量报告']
function sampleLabel(key){
 const [k,signal]=key.split('_')
 const labels={wood:'Древесина|Wood|木材',pollen:'Пыльца|Pollen|花粉',rock:'Порода|Rock|岩石',steel:'Сталь|Steel|钢',composite:'Совмещение|Composite|叠加',bse:'BSE'}
 return (labels[k]?t(labels[k]):k.replace('-map',''))+(signal?' · '+signal:'')
}
function render(){
 document.documentElement.lang=['ru','en','zh'][lang.selectedIndex];document.querySelector('footer a').textContent='MyScope / Microscopy Australia · CC BY 4.0 · '+t('Источники|Credits|来源')
 $('nav').innerHTML=nav.map((s,i)=>'<button '+(i===17?'id="batchNav" ':i===16?'id="projectNav" ':i===15?'id="blindNav" ':i===14?'id="ringsNav" ':i===13?'id="ganNav" ':i===12?'id="tioxNav" ':i===11?'id="tinNav" ':i===10?'id="grainsNav" ':i===9?'id="sicNav" ':i===8?'id="petroNav" ':i===7?'id="measurementsNav" ':'')+'class="'+(page===i?'on':'')+'" onclick="page='+i+';render()">'+t(s)+'</button>').join('')
 $('.toolbar').innerHTML='<strong>'+t(nav[page])+'</strong> / '+(page<2?method+' · '+t(lessons[method][0]):t('Фазы|Phases|物相')+' · '+Object.keys(phases).length)
 const sections=$('#sections')
 const sectionsTitle=t('Все разделы|All sections|所有模块')
 sections.setAttribute('aria-label',sectionsTitle)
 sections.replaceChildren(new Option(sectionsTitle,''))
 nav.forEach((label,index)=>sections.add(new Option(t(label),index)))
 sections.onchange=()=>{
  if(sections.value==='')return
  page=Number(sections.value)
  render()
  $('nav .on')?.focus()
 }
 const active=$('nav .on')
 if(active){
  active.setAttribute('aria-current','page')
  const strip=$('nav')
  const tab=active.getBoundingClientRect(),area=strip.getBoundingClientRect()
  if(tab.right>area.right)strip.scrollLeft+=tab.right-area.right
  else if(tab.left<area.left)strip.scrollLeft+=tab.left-area.left
 }
 if(page===17)return batchViewerUI()
 if(page===16){
  $('.toolbar').textContent=t(nav[page])
  const open=document.createElement('button')
  open.textContent=t(nav[17])
  open.onclick=()=>$('#batchNav').click()
  $('.toolbar').append(open)
  return projectUI()
 }
 if(page===15)return blindUI()
 if(page===14)return ringsUI()
 if(page===13)return ganUI()
 if(page===12)return tioxUI()
 if(page===11)return tinUI()
 if(page===10)return grainsUI()
 if(page===9)return sicUI()
 if(page===8)return petroUI()
 if(page===7)return measureUI()
 if(page>4){
  $('.toolbar').textContent=page===5?'RBS · '+t('Модель двух слоёв|Two-layer model|双层模型'):'DoITPoMS · '+t('Индексация дифракционных картин|Indexing diffraction patterns|衍射花样标定')
  return page===5?rbsUI():theoryUI()
 }
 if(page===4)return spotsUI()
 if(page>=2)return diffraction()
 left.innerHTML='<h2>'+t('Методики|Methods|方法')+'</h2>'+Object.keys(lessons).map(m=>'<button class="'+(m===method?'on':'')+'" data-key="'+m+'"><b>'+m+'</b> '+t(lessons[m][0])+'</button>').join('')
 left.querySelectorAll('button').forEach(b=>b.onclick=()=>{method=b.dataset.key;photo=0;render()})
 right.innerHTML='<h2>'+t('Справочник|Handbook|手册')+'</h2><p>'+t(lessons[method][1])+'</p><h3>'+t('Задание|Exercise|练习')+'</h3><p>'+t(lessons[method][2])+'</p>'
 if(page===1)return gallery()
 right.innerHTML+='<a href="scope/'+(method==='LM'?'LFM':method)+'_simulator.html?lang='+document.documentElement.lang+'" class="instrument" target="_blank">▶ '+t('Тренажёр|Simulator|模拟器')+'  · '+method+' ↗</a>'
 right.innerHTML+='<button id="videos">'+t('Покадровый просмотр|Frame inspection|逐帧查看')+' →</button>'
 $('#videos').onclick=videoLab
 quiz();if(method==='XRD')return scan();experiment()
 let root='scope/images/simulator/',files=method==='SEM'?['wood','rock','steel','pollen'].flatMap(x=>['SE','BSE'].map(y=>root+'SEM/'+x+'_'+y+'.jpg')):method==='EDS'?['bse','Ca-map','Si-map','Al-map','Fe-map','O-map','composite'].map(x=>root+'microanalysis/'+x+'.jpg'):atlas[method].map(x=>x.path)
 view.innerHTML='<h2>'+t(lessons[method][0])+'</h2><div id="film"><img></div><label><select id="sample">'+options(files.map((x,i)=>x.startsWith('scope')?sampleLabel(x.split('/').pop().split('.')[0]):String(i+1)))+'</select><button id="reset">'+t('Сброс|Reset|重置')+'</button></label>'
 if(!files.length)return
 let controls=['Масштаб|Zoom|缩放','Яркость|Brightness|亮度','Контраст|Contrast|对比度','Размытие|Blur|模糊']
 view.innerHTML+=controls.map((s,i)=>'<label>'+t(s)+'<input type="range" min="'+(i===0?100:0)+'" max="'+(i===3?10:300)+'" value="'+(i===3?0:100)+'"><output></output></label>').join('')+'<p class="muted" id="source"></p>'
 let sliders=[...view.querySelectorAll('input')]
 function adjust(){
 let [z,b,c,f]=sliders.map(x=>x.value)
 sliders.forEach(x=>x.nextSibling.value=x.value)
 $('#film img').style.cssText='transform:scale('+z/100+');filter:brightness('+b+'%) contrast('+c+'%) blur('+f+'px)'
 }
 $('#sample').onchange=()=>{
 let i=$('#sample').selectedIndex
 $('#film img').src=files[i]
 $('#source').textContent=files[i].startsWith('scope')?'MyScope · Microscopy Australia':localText(atlas[method][i].title)+' · '+atlas[method][i].id
 }
 sliders.forEach(x=>x.oninput=adjust)
 $('#reset').onclick=()=>{sliders.forEach(x=>x.value=x.defaultValue);adjust()}
 $('#sample').onchange();adjust()
}
function gallery(){
 let a=atlas[method],x=a[photo]
 view.innerHTML='<h2>'+method+' · '+(x?photo+1:0)+' / '+a.length+'</h2>'
 if(!x)return
 view.innerHTML+='<article><a target="_blank" href="'+x.path+'"><img src="'+x.path+'"></a><h3>'+esc(localText(x.title))+'</h3><p>'+esc(localText(x.cap))+'</p>'+(lang.selectedIndex===1?'':'<details><summary>'+t('Оригинал|Original|英文原文')+'</summary><h4>'+esc(x.title)+'</h4><p>'+esc(x.cap)+'</p></details>')+esc(x.authorString)+' · <a href="https://europepmc.org/articles/'+x.id+'">'+x.id+'</a> · <a href="https://'+x.license+'">CC BY</a></article><div id="list">'+a.map((y,i)=>'<button class="'+(photo===i?'on':'')+'" onclick="photo='+i+';render()"><img loading="lazy" src="'+y.path+'"></button>').join('')+'</div>'
}
function scan(){
 let samples=['ABS · 3D','316','Al','Cu','BN',t('Углеволокно|Carbon fibre|碳纤维'),t('Стекло|Glass|玻璃'),t('Стеклоуглерод|Glassy carbon|玻璃碳'),'HOPG','Ni WC',t('Бумага|Paper|纸'),'PE','PP','PS','NaCl',t('Песок|Sand|沙'),'Si',t('Сахар|Sugar|糖'),'TiC','TiO']
 const films=['3C-SiC','w-GaN','TiN','TiOx · S1017','TiOx · S1018','TiC','MgO','GaAs','InP','TiN₀.₇','TiN₀.₈','TiN₀.₉'].filter(k=>phases[k])
 const base=samples.length
 samples.push(...films.map(k=>t('Модель|Model|模型')+' · '+(k==='TiN'?'TiNₓ (x ≈ 1)':k)))
 view.innerHTML='<h2>MyScope · XRD</h2><select id="sample">'+options(samples,'Si')+'</select><canvas width="900" height="490"></canvas>'+number('lo','2θ min (°)',5)+number('hi','2θ max (°)',80)
 let snapshot
 const project=projectCapture(view,'scanProject',()=>snapshot)
 function update(){
 let low=+$('#lo').value,high=+$('#hi').value
 let selected=films[$('#sample').selectedIndex-base]
 const host=$('#paired')
 host.hidden=!selected
 if(selected){
  if(current!==selected){fault=false;current=selected;$('#strain').value=0;$('#mismatch').checked=false;$('#answer').textContent=''}
  const params={material:selected,sample:null,strain:+$('#strain').value,fault,low,high}
  const lines=ProjectAnalysis.scanLines(params)
  snapshot=ProjectAnalysis.capture('scan',selected,params,ProjectAnalysis.scan(params))
  project.disabled=!snapshot
  plot(lines.map(r=>[r.angle,1,r.hkl]),low,high,false)
  $('#strainout').textContent=$('#strain').value+' %'
  $('#pairedRows').innerHTML='<tr><th>h k l</th><th>2θ (°)</th><th>R (mm)</th></tr>'+lines.map(r=>'<tr><td>'+r.hkl+'</td><td>'+r.angle.toFixed(3)+'</td><td>'+(r.radius*(fault?1.05:1)).toFixed(4)+'</td></tr>').join('')
  $('#answer').textContent=''
  $('#reveal').onclick=()=>{
   if(!lines.length){$('#answer').textContent=t('Расширьте диапазон.|Widen the scan range.|请扩大扫描范围。');return}
   const r=lines[0],radius=r.radius*(fault?1.05:1)
   const {length:L}=cameraPair(r.angle,radius,1.5406,200)
   $('#answer').textContent=($('#mismatch').checked===fault?t('Верно|Correct|正确'):t('Проверьте ещё раз|Check again|请再检查'))+' · L = '+L.toFixed(1)+' mm · '+r.hkl
  }
  return
 }
 current=null
 const sample=$('#sample').selectedIndex
 const params={material:null,sample,strain:0,fault:false,low,high}
 const data=ProjectAnalysis.scan(params)
 snapshot=ProjectAnalysis.capture('scan',samples[sample],params,data)
 project.disabled=!snapshot
 plot(data.rows,low,high,true)
 }
 let current=null,fault=false
 view.insertAdjacentHTML('beforeend','<div id="paired" hidden><h3>'+t('Один образец · два прибора|One sample · two instruments|同一样品 · 两台仪器')+'</h3><p>'+t('Расчётные положения линий без интенсивностей. Cu Kα 1,5406 Å. Проверьте согласованность XRD и TEM при 200 кВ и L = 500 мм. Новое задание может содержать ошибку длины камеры. Ползунок меняет решётку изотропно, состав x не определяется.|Calculated positions only. Cu Kα 1.5406 Å. Check XRD against TEM at 200 kV and L = 500 mm. A new task may have a camera length error. Isotropic strain does not determine composition x.|仅模拟谱线位置。Cu Kα 1.5406 Å。检查 XRD 与 200 kV、L = 500 mm 下的 TEM 是否一致。新题可能含相机长度误差。各向同性应变不能确定组分 x。')+'</p><label>Δa/a<input type="range" min="-2" max="2" step="0.05" value="0" id="strain"><output id="strainout"></output></label><button id="randomize">'+t('Новое задание|New challenge|新题')+'</button><label><input id="mismatch" type="checkbox">'+t('Длина камеры неверна|Camera length is wrong|相机长度有误')+'</label><button id="reveal">'+t('Проверить|Check|检查')+'</button><strong id="answer"></strong><table id="pairedRows"></table></div>')
 $('#randomize').onclick=()=>{fault=Math.random()<.5;$('#mismatch').checked=false;update()}
 view.querySelectorAll('input:not([type=checkbox]),select').forEach(e=>e.oninput=update);update()
 cameraUI()
 if(cameraLink)$('#camera-calibration').open=true
}
function plot(data,low,high,line){
 let c=$('canvas').getContext('2d')
 c.clearRect(0,0,900,490)
 if(!(high>low))return
 c.font='16px Segoe UI';c.fillStyle='#324e71'
 for(let i=0;i<=8;i++){
 let x=45+i*100;c.fillText((low+(high-low)*i/8).toFixed(1),x-14,470)
 c.fillStyle='#d8e2f2';c.fillRect(x,25,1,420);c.fillStyle='#324e71'
 }
 let max=Math.max(...data.map(x=>x[1]),1)
 c.strokeStyle='#1268ff';c.lineWidth=2;c.beginPath()
 data.forEach(([v,y,s])=>{
 let x=45+800*(v-low)/(high-low)
 if(!line){c.moveTo(x,445);if(s){c.save();c.translate(x,90);c.rotate(-Math.PI/2);c.fillText(s,0,0);c.restore()}}
 c.lineTo(x,445-350*y/max)
 })
 c.stroke()
}
function localText(v){return (window[lang.selectedIndex===0?'ruText':lang.selectedIndex===2?'zhText':'enText']||{})[v.trim().replace(/\s+/g,' ')]||v}
lang.onchange=render
function diffraction(){
 let xrd=mode==='angle',unit=xrd?'2θ (°)':'R (mm)'
 left.innerHTML='<h2>'+t('Параметры|Parameters|参数')+'</h2><select id="mode">'+options(['XRD','TEM'],xrd?'XRD':'TEM')+'</select> <select id="material">'+options(Object.keys(phases),mat)+'</select><h3 id="cell"></h3>'+
 (xrd?number('lambda','λ (Å)',1.5406):number('kv','U (kV)',200)+number('length','L (mm)',500))
 right.innerHTML='<h2>'+t('Модель|Model|模型')+'</h2><p id="metric">'+(phases[mat][1]==='H'?'1/d² = 4(h² + hk + k²)/(3a²) + l²/c²':'d = a / √(h² + k² + l²)')+'</p><p>'+(xrd?'2θ = 2 asin(λ / 2d)':'R = L tan(2 asin(λₑ / 2d))')+'</p><p>'+t('Порошковая модель. Показаны положения линий без расчёта интенсивностей. Приближённые параметры решётки, abs(h,k,l) ≤ 10.|Powder model. Line positions only, no intensities. Approximate lattice constants, abs(h,k,l) ≤ 10.|粉末模型，仅计算谱线位置，不计算强度。晶格常数为近似值，abs(h,k,l) ≤ 10。')+'</p>'
 view.innerHTML='<h2>'+unit+'</h2>'
 if(page===2)view.innerHTML+='<canvas width="900" height="490"></canvas><div id="table"></div>'
 else{
 left.innerHTML+=number('tol',t('Допуск, %|Tolerance, %|容差 %'),1)+(xrd?number('min','2θ min',10)+number('max','2θ max',90):number('scale','mm / px',0.02))
 view.innerHTML+='<input type="file" accept="image/*" id="file"><button id="demo">'+t('Пример · Si|Example · Si|示例 · Si')+'</button><p>'+t(xrd?'Обрежьте график по границам осей и задайте диапазон 2θ. Щелчок добавляет или удаляет пик.|Crop to plot bounds and set the linear 2θ range. Click to add or remove a peak.|裁剪至绘图区，设置线性 2θ 范围。单击以添加或删除峰。':'Задайте масштаб детектора. Щелчок меняет разметку колец. Чтобы задать центр вручную, очистите разметку.|Set detector scale. Click to toggle rings. Clear first to mark the center manually.|输入探测器比例。单击可增删衍射环。先清除标记即可手动指定中心。')+'</p><div class="row"><button id="detect" class="primary">'+t('Распознать|Detect|自动识别')+'</button><label>'+t('Порог|Threshold|阈值')+' <input id="threshold" type="range" min="3" max="60" value="12"></label><strong id="feedback"></strong></div><canvas hidden></canvas><div class="row"><button id="back">↶ '+t('Отменить|Undo|撤销')+'</button><button id="clear">'+t('Очистить|Clear|清除')+'</button></div><h3>'+unit+' · '+t('через пробел|space separated|空格分隔')+'</h3><input id="manual" style="width:100%" placeholder="'+(xrd?'28.44 47.30 56.12':'4.00 6.53 7.66')+'">'
 if(!xrd)view.insertAdjacentHTML('beforeend','<label><input id="patternAzimuth" type="checkbox" disabled> '+
  t('Автопоправка по кольцам|Automatic ring correction|自动衍射环校正')+'</label><p id="patternAzimuthStatus" role="status"></p>')
 right.innerHTML='<h2>'+t('Кандидаты|Candidates|候选材料')+'</h2><div id="results"></div><p>'+t('Сортировка по числу совпадений, затем по средней относительной ошибке. Проверьте минимум три линии. Отсутствие других линий не штрафуется.|Ranked by matches then mean relative error. Check at least three lines. Missing lines incur no penalty.|按匹配数量及平均相对误差排序。请核对至少三条线。缺失谱线不扣分。')+'</p>'+right.innerHTML
 }
 right.insertAdjacentHTML('beforeend','<button id="openCamera">'+t('Калибровка длины камеры XRD–TEM|XRD–TEM camera length calibration|XRD–TEM 相机长度标定')+'</button>')
 $('#openCamera').onclick=()=>{
  page=0;method='XRD';render()
  const details=$('#camera-calibration')
  details.open=true
  details.scrollIntoView({block:'start'})
  details.querySelector('summary').focus()
 }
 let canvas=$('canvas'),img,marks=[],originalPattern,correctedPattern,uploadId=0,originalFile,snapshot
 const project=projectCapture(view,'diffractionProject',()=>snapshot,()=>originalFile)
 function measure(){
 if(!img)return
 let ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(img,0,0)
 let values=[]
 marks.forEach(([x,y],i)=>{
 ctx.beginPath();ctx.strokeStyle='#ff493c';ctx.lineWidth=Math.max(1,canvas.width/500)
 if(xrd){
 ctx.moveTo(x,0);ctx.lineTo(x,canvas.height)
 values.push(+$('#min').value+x/canvas.width*($('#max').value-$('#min').value))
 }else{
 let [cx,cy]=marks[0],r=Math.hypot(x-cx,y-cy)
 ctx.arc(cx,cy,i?r:3,0,2*Math.PI)
 if(i)values.push(r*$('#scale').value)
 }
 ctx.stroke()
 })
 $('#manual').value=values.map(x=>x.toFixed(5)).join(' ')
 }
 function update(){
 let p=xrd?[+$('#lambda').value,200,500]:[1.5406,+$('#kv').value,+$('#length').value]
 $('#cell').textContent=mat+' · '+phases[mat][1]+' · '+phases[mat][0]+' Å'+(phases[mat][2]?' · c = '+phases[mat][2]+' Å':'')
 $('#metric').textContent=phases[mat][1]==='H'?'1/d² = 4(h² + hk + k²)/(3a²) + l²/c²':'d = a / √(h² + k² + l²)'
 let ok=p.every(x=>x>0&&Number.isFinite(x))
 if(page===2){
 let rows=ok?reflections(mat,...p).filter(r=>isFinite(r[mode])):[]
 const params={material:mat,mode,lambda:p[0],kv:p[1],L:p[2]}
 snapshot=ProjectAnalysis.capture('powder',mat+' · '+(xrd?'XRD':'TEM'),params,ProjectAnalysis.powder(params,rows))
 project.disabled=!snapshot
 plot(rows.map(r=>[r[mode],1,r.hkl]),0,xrd?180:Math.max(...rows.map(r=>r.radius))*1.05,false)
 $('#table').innerHTML='<table><tr><th>h k l</th><th>d (Å)</th><th>'+unit+'</th></tr>'+rows.map(r=>'<tr><td>'+r.hkl+'</td><td>'+r.d.toFixed(4)+'</td><td>'+r[mode].toFixed(3)+'</td></tr>').join('')+'</table>'
 }else{
 let points=$('#manual').value.trim().split(/[;\s]+/).map(x=>Number(x.replace(',','.'))).filter(x=>x>0)
 const params={observed:points.filter(Number.isFinite),mode,lambda:p[0],kv:p[1],L:p[2],tolerance:+$('#tol').value}
 let hits=ok?rank(params.observed,mode,p,params.tolerance):[]
 snapshot=ProjectAnalysis.capture('pattern',originalFile?.name||(xrd?'XRD':'TEM'),params,ProjectAnalysis.pattern(params,hits))
 project.disabled=!snapshot
 $('#results').innerHTML=hits.slice(0,8).map(x=>'<button data-m="'+x.name+'">'+x.name+' · '+x.count+'/'+points.length+' · '+x.error.toFixed(2)+'%</button>').join('')||'—'
 $('#results').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#material').value=b.dataset.m;mat=b.dataset.m;update()})
 }
 }
 $('#mode').onchange=()=>{mode=xrd?'radius':'angle';diffraction()}
 $('#material').onchange=()=>{mat=$('#material').value;update()}
 document.querySelectorAll('main input:not([type=file])').forEach(e=>e.oninput=()=>{if(['scale','min','max'].includes(e.id))measure();update()})
 if(page===3){

 function analyze(){
  if(!img)return
  let ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0)
  marks=detectPattern(ctx.getImageData(0,0,canvas.width,canvas.height),xrd,+$('#threshold').value/100)
  $('#feedback').textContent=marks.length?t('Найдено|Detected|已检测')+' · '+(marks.length-(xrd?0:1)):t('Нет линий. Разметьте вручную.|No lines. Mark manually.|未找到，请手动标记。')
  measure();update()
 }
 $('#detect').onclick=analyze
 $('#threshold').onchange=analyze
 $('#demo').onclick=()=>{
  ++uploadId
  originalFile=null
  if(!xrd)setAzimuth(null)
  let src=document.createElement('canvas'),c=src.getContext('2d')
  src.width=1080;src.height=650
  c.fillStyle=xrd?'#fff':'#121b27';c.fillRect(0,0,1080,650)
  c.strokeStyle=xrd?'#155cb4':'#e0e9fa';c.lineWidth=3
  if(xrd){
   $('#min').value=10;$('#max').value=80;$('#lambda').value=1.5406
   let data=x_data.map((x,i)=>[x,y_data[16][i][0]]).filter(([x])=>x>=10&&x<=80)
   let max=Math.max(...data.map(x=>x[1]))
   c.beginPath()
   for(let [x,y] of data)c.lineTo((x-10)*1080/70,625-590*y/max)
   c.stroke()
  }else{
   $('#scale').value=.04;$('#kv').value=200;$('#length').value=500
   for(let {radius} of reflections('Si',1.5406,200,500).slice(0,6)){
    c.beginPath();c.arc(502,321,radius/.04,0,Math.PI*2);c.stroke()
   }
  }
  $('#file').value='';img=src;canvas.width=1080;canvas.height=650;canvas.hidden=false;analyze()
 }
 function setAzimuth(result){
  const toggle=$('#patternAzimuth'),message=$('#patternAzimuthStatus')
  correctedPattern=result?.fit?TEMAzimuth.correctedCanvas(originalPattern,result.fit):null
  toggle.checked=!!correctedPattern;toggle.disabled=!correctedPattern
  message.dataset.state=result?.status||''
  message.textContent=result?(result.fit?
   t('Эллиптичность|Ellipticity|椭圆畸变')+' · '+result.fit.distortion.toFixed(2)+' %':
   t('Два кольца не подтвердили поправку.|Two rings did not establish a correction.|两条衍射环未能验证校正。')):''
 }
 if(!xrd)$('#patternAzimuth').onchange=e=>{
  img=e.currentTarget.checked?correctedPattern:originalPattern
  analyze()
 }
 $('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  const id=++uploadId,url=URL.createObjectURL(file),im=new Image()
  im.src=url
  try{
   await im.decode()
   if(id!==uploadId||!canvas.isConnected)return
   originalPattern=im;originalFile=file
   if(!xrd)setAzimuth(TEMAzimuth.fromImage(im))
   img=xrd?im:correctedPattern||im
   canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;canvas.hidden=false;analyze()
  }catch{
   if(id===uploadId&&canvas.isConnected)alert(t('Ошибка чтения|Cannot read image|无法读取图像'))
  }finally{URL.revokeObjectURL(url)}
 }
 canvas.onclick=e=>{
  let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
  let close=marks.findIndex(([u,v],i)=>Math.abs(xrd?x-u:i===0?Infinity:Math.hypot(x-marks[0][0],y-marks[0][1])-Math.hypot(u-marks[0][0],v-marks[0][1]))<6*canvas.width/r.width)
  if(close<0)marks.push([x,y]);else marks.splice(close,1)
  $('#feedback').textContent='';measure();update()
 }
 $('#back').onclick=()=>{marks.pop();measure();update()}
 $('#clear').onclick=()=>{$('#feedback').textContent='';marks=[];$('#manual').value='';measure();update()}
 }
 update()
}
render()
window.addEventListener('load',()=>batchViewerUI.startup(),{once:true})

// Simplified teaching models for methods without the full original instrument.
function experiment(){
 const units={
 TEM:['U (kV)',80,300,200,'L (mm)',100,1000,500],
 LM:['NA',0.2,1.4,0.8,'λ (nm)',400,700,520],
 FIB:['I (pA)',1,500,40,'t (s)',1,300,60],
 APT:['U (kV)',2,15,5,'L (mm)',50,200,100]
 }[method]
 if(!units)return
 let block=document.createElement('div')
 block.innerHTML='<h3>'+t('Учебная модель|Teaching model|教学模型')+'</h3><canvas width="500" height="270"></canvas>'+[0,4].map(i=>'<label>'+units[i]+'<input type="range" min="'+units[i+1]+'" max="'+units[i+2]+'" step="'+(units[i]==='NA'?.01:1)+'" value="'+units[i+3]+'"><output></output></label>').join('')+'<p></p>'
 right.append(block)
 let ctx=block.querySelector('canvas').getContext('2d'),inputs=[...block.querySelectorAll('input')],snapshot
 const project=projectCapture(block,'labProject',()=>snapshot)
 function draw(){
 let [u,l]=inputs.map(i=>+i.value)
 const params={method,u,l},result=ProjectAnalysis.lab(params),rows=result.rows
 snapshot=ProjectAnalysis.capture('lab',method,params,result)
 project.disabled=!snapshot
 inputs.forEach(i=>i.nextSibling.value=i.value)
 ctx.fillStyle='#0b1c38';ctx.fillRect(0,0,500,270)
 ctx.strokeStyle='#50e6db';ctx.fillStyle='#50e6db';ctx.lineWidth=3;ctx.font='20px Segoe UI'
 let note=''
 if(method==='TEM'){
 for(const [,radius] of rows){
 ctx.beginPath();ctx.arc(250,135,radius*10,0,2*Math.PI);ctx.stroke()
 }
 note='Si · 10 px/mm · R₁₁₁ = '+rows[0][1].toFixed(2)+' mm'
 }else if(method==='APT'){
 for(const [i,[m,ns]] of rows.entries()){
 let x=25+ns*.18
 ctx.fillRect(x,50+i*25,3,185-i*25);ctx.fillText(m,x-9,43+i*25)
 if(m==='56')note='⁵⁶Fe⁺ · t = L√(m/2eU) = '+ns.toFixed(1)+' ns'
 }
 ctx.fillText('m/z (u/e) · 1 px ≈ 5.56 ns',15,260)
 }else if(method==='FIB'){
 const depth=rows[0][1]
 ctx.fillStyle='#6383ac';ctx.fillRect(0,55,500,215);ctx.fillStyle='#0b1c38';ctx.fillRect(150,55,200,Math.min(215,depth*5))
 ctx.fillStyle='#50e6db';ctx.fillRect(246,0,8,Math.min(270,55+depth*5))
 note=t('Si, площадь 1 мкм², условный выход 2 атома/ион. Глубина|Si, area 1 µm², assumed yield 2 atoms/ion. Depth|硅，面积 1 µm²，假设产额为每离子 2 个原子。深度')+' ≈ '+depth.toFixed(3)+' µm · 5 px/µm'
 }else{
 const d=rows[0][1]
 for(let x of [190,310]){
 let g=ctx.createRadialGradient(x,135,0,x,135,d*.32);g.addColorStop(0,'#83ffbd');g.addColorStop(1,'#10ed7700')
 ctx.fillStyle=g;ctx.fillRect(0,0,500,270)
 }
 note=t('Критерий Рэлея, схема|Rayleigh criterion, schematic|瑞利判据示意')+' · 0.61 λ/NA = '+d.toFixed(0)+' nm'
 }
 block.querySelector('p').textContent=note
 }
 inputs.forEach(i=>i.oninput=draw);draw()
}




