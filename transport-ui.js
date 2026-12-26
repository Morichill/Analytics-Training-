function transportUI(){
 const T=Transport,d=T.defaults,n=T.n
 const colors=['#8fe6fb','#ffc96a','#618bbc','#53d7bd','#fa917e','#ba9df6','#c9eb72']
 const names=['Ядро и оболочка|Core–shell|核壳球','Наностолбики|Pillars|纳米柱','Блоки|Blocks|方块','Поры|Pores|孔洞','Плёнка|Film|薄膜'].map(t)
 const field=(k,title)=>number('p'+k,t(title),d[k])
 const select=(k,title,list,value)=>'<label>'+t(title)+'<select id="p'+k+'">'+options(list,value)+'</select></label>'
 $('.toolbar').textContent='RBS / 3D · '+t('Связанные траектории|Connected trajectories|关联轨迹')
 left.innerHTML='<button id="backRBS">← RBS</button><h2>'+t('Образец|Target|样品')+'</h2>'+
 select('shape','Форма|Geometry|形状',names,names[0])+field('size','Δ (nm)')+field('radius','r (nm)')+field('height','h (nm)')+field('shell','δ (nm)')+
 '<h2>'+t('Рассеяние|Scattering|散射')+'</h2>'+select('beam','Пучок|Beam|离子束',['⁴He','¹H'],'⁴He')+
 field('E','E₀ (keV)')+field('theta','θ (°)')+field('omega','Ω (msr)')+field('cut','θ min (°)')+
 field('order','Столкновения (1–6)|Collisions (1–6)|碰撞次数 (1–6)')+field('count','Ионы|Ions|离子数')+field('seed','Зерно генератора|Random seed|随机种子')+
 '<button id="reset3">'+t('Сброс|Reset|重置')+'</button>'
 right.innerHTML=d.layers.map((l,i)=>'<h3 style="border-left:6px solid '+colors[i+1]+';padding-left:8px">'+t(['Структура|Structure|结构','Подложка|Substrate|衬底','Оболочка|Shell|壳层'][i])+'</h3>'+
 select('name'+i,'Материал|Material|材料',Object.keys(RBS.samples),l.name)+number('px'+i,'x',1)+number('pdensity'+i,'ρ (atoms/nm³)',l.density)+number('pS'+i,'S (keV/nm)',l.S)).join('')+
 '<p>'+t('Δ — шаг сетки 32³. Период 16Δ, подложка 10Δ. r — радиус или полуширина, h — высота, δ — толщина оболочки. Задайте ρ и S вручную для каждого материала.|32³ grid with spacing Δ, pitch 16Δ and substrate 10Δ. r is radius or half-width, h height and δ shell thickness. Enter ρ and S for each material.|网格为 32³，间距 Δ，周期 16Δ，衬底厚 10Δ。r 为半径或半宽，h 为高度，δ 为壳厚。请为各材料手动设置 ρ 和 S。')+'</p>'
 view.innerHTML='<div class="row"><button id="run3" class="primary">'+t('Рассчитать|Simulate|模拟')+'</button><strong id="status3" role="status"></strong><button id="save3">↓ CSV</button><button id="paths3">↓ JSON</button></div>'+
 '<canvas id="scene" width="920" height="420"></canvas><div class="row">'+
 [['rotation','Поворот|Rotation|旋转',360,36],['slice','Срез Y|Y cut|Y 切面',32,32],['track','Порядок|Order|阶数',6,3]].map(([k,title,max,value])=>'<label>'+t(title)+' <output></output><input type="range" min="'+(k==='rotation'?0:1)+'" max="'+max+'" id="'+k+'" value="'+value+'"></label>').join('')+'</div>'+
 '<canvas id="spectrum3" width="920" height="268"></canvas><p id="yield3"></p><details><summary>'+t('Сравнить с PowerMEIS или измерением|Compare with PowerMEIS or measured data|与 PowerMEIS 或实测谱比较')+'</summary><label>'+t('Энергия (кэВ) и интенсивность, два столбца|Energy (keV) and intensity, two columns|能量（keV）与强度，两列')+' <input id="reference3" type="file" accept=".dat,.csv,.txt"></label><button id="clear3">'+t('Очистить|Clear|清除')+'</button><output id="match3" role="status"></output></details><p>'+t('Линии показывают примеры путей выбранного порядка. Срез меняет только вид. Сравните спектры с порами и без них при одном зерне генератора.|Lines show sample paths of the selected order. The cut affects only the view. Compare porous and solid films with the same seed.|线条表示所选阶数的轨迹示例。切面仅影响显示。请用相同的随机种子比较多孔膜与致密膜的能谱。')+'</p><p>'+
 t('Учебная модель. Нормальное падение, конечный объём, постоянное торможение. Учитываются отдельные резерфордовские столкновения от θ min, остановка при 20 кэВ. Нет малоугловой диффузии и отклика детектора. Параметры условны.|Teaching model with normal incidence, finite volume and constant stopping. Discrete Rutherford events above θ min, tracking ends at 20 keV. Small-angle diffusion and detector response omitted. Illustrative parameters.|教学模型采用法向入射、有限体积和恒定阻止本领。仅模拟散射角达到 θ min 的离散卢瑟福碰撞，能量降至 20 keV 时终止。不含小角扩散及探测器响应。参数仅供演示。')+'</p>'
 const val=k=>+$('#p'+k).value
 let data,p,reference,referenceFile,referenceText,referenceTicket=0
 const project=projectCapture($('#save3').parentElement,'transportProject',()=>{
  if(!data)return null
  const params={config:p,experimental:referenceText??null}
  return ProjectAnalysis.capture('transport',names[p.shape],params,ProjectAnalysis.transport(params,data))
 },()=>referenceFile)
 const referenceInput=$('#reference3'),match=$('#match3')
 function scene(){
  if(!data)return
  const c=$('#scene').getContext('2d'),a=+$('#rotation').value*Math.PI/180,u=Math.cos(a),v=Math.sin(a),cut=+$('#slice').value,order=+$('#track').value
  for(const slider of view.querySelectorAll('input[type=range]'))slider.previousElementSibling.value=slider.value
  c.fillStyle='#102239';c.fillRect(0,0,920,420)
  const project=([x,y,z])=>[460+9*((x-16)*u-(y-16)*v),200+8*(z-16)+3.6*((x-16)*v+(y-16)*u)]
  const faces=[],cell=([x,y,z])=>x<0||x>=n||y<0||y>=cut||z<0||z>=n?0:data.g.cells[x+n*y+n*n*z]
  for(let x=0;x<n;x++)for(let y=0;y<cut;y++)for(let z=0;z<n;z++){
   const pos=[x,y,z],id=cell(pos)
   if(!id)continue
   ;[v,u,-1].forEach((sign,i)=>{
    const q=pos.slice();q[i]+=sign>0?1:-1
    if(cell(q))return
    const verts=[[0,0],[1,0],[1,1],[0,1]].map(([j,k])=>{
     const w=pos.slice();w[i]+=sign>0?1:0;w[(i+1)%3]+=j;w[(i+2)%3]+=k;return project(w)
    })
    faces.push({verts,id,i,depth:x*v+y*u-z*.45})
   })
  }
  for(const f of faces.sort((a,b)=>a.depth-b.depth)){
   c.globalAlpha=1;c.fillStyle=colors[f.id];c.beginPath();for(const q of f.verts)c.lineTo(...q)
   c.closePath();c.fill();c.globalAlpha=[.32,.16,.03][f.i];c.fillStyle='#001329';c.fill();c.strokeStyle='#102239';c.stroke()
  }
  c.globalAlpha=1;c.lineWidth=2
  for(const path of data.tracks.filter(x=>x.order===order)){
   const pts=path.points.map(project)
   c.strokeStyle='#fff';c.beginPath();for(const q of pts)c.lineTo(...q);c.stroke()
   c.fillStyle='#f33b67';for(const q of pts.slice(1,-1)){c.beginPath();c.arc(...q,4,0,7);c.fill()}
  }
  c.lineWidth=1;c.fillStyle='#fff';c.font='19px sans-serif';c.fillText(names[p.shape],22,32);c.fillText(n*p.size+' nm',22,398)
 }
 function spectrum(){
  const c=$('#spectrum3').getContext('2d'),sum=data.spectra[0].map((_,i)=>data.spectra.reduce((s,r)=>s+r[i],0)),peak=Math.max(...sum)||1
  c.fillStyle='#102239';c.fillRect(0,0,920,268);c.font='17px sans-serif'
  c.fillStyle='#ddd';c.fillText(peak.toExponential(2),6,26)
  for(let i=0;i<=5;i++){const x=90+155*i;c.fillText((p.E*i/5).toFixed(1),x-14,250);c.fillRect(x,220,1,6)}
  c.fillText('E (keV)',8,250)
  match.textContent=''
  if(reference){
   try{
    const energies=Array.from(sum,(_,i)=>(i+.5)*p.E/sum.length)
    const result=Ion.compare({energies,map:[{counts:sum}]},reference)
    if(!(result.scale>0))throw Error(t('Сигналы не перекрываются|Signals do not overlap|信号无重叠'))
    const factor=result.scale*peak
    c.strokeStyle='#ff74cf';c.lineWidth=2
    c.save();c.beginPath();c.rect(90,27,775,193);c.clip();c.beginPath()
    for(const [energy,,count] of result.pairs)c.lineTo(90+775*energy/p.E,220-190*count/factor)
    c.stroke();c.restore()
    match.textContent=t('Розовая кривая · эталон после масштабирования|Pink curve · scaled reference|粉色曲线 · 缩放后的参考谱')+' · '+t('Относит. СКО|Relative RMS error|相对均方根误差')+' '+(result.relative*100).toFixed(2)+' % · N = '+result.pairs.length
   }catch(e){match.textContent=e.message}
  }
  const labels=[]
  ;[sum,...data.spectra].forEach((arr,k)=>{
   c.strokeStyle=colors[k];c.lineWidth=k?1.8:4;c.beginPath()
   arr.forEach((y,i)=>c.lineTo(90+775*(i+.5)/arr.length,220-190*y/peak));c.stroke()
   labels.push('<span style="border-bottom:4px solid '+colors[k]+'">'+(k||'Σ')+' · '+arr.reduce((s,x)=>s+x,0).toExponential(3)+'</span>')
  })
  $('#yield3').innerHTML=t('Выход на ион|Yield per ion|每个入射离子的产额')+'　'+labels.join('　')
 }
 function dirty(){
  data=null
  match.textContent=''
  project.disabled=$('#save3').disabled=$('#paths3').disabled=true
  $('#status3').textContent=t('Обновите расчёт|Recalculate|请重新计算')
  const shape=$('#pshape').selectedIndex
  $('#pshell').parentElement.hidden=shape!==0
  $('#pheight').parentElement.hidden=shape===0
  $('#pradius').parentElement.hidden=shape===4
  for(let i=0;i<3;i++)$('#px'+i).parentElement.hidden=!$('#pname'+i).value.endsWith('x')
  for(const c of view.querySelectorAll('canvas'))c.getContext('2d').clearRect(0,0,c.width,c.height)
  $('#yield3').textContent=''
 }
 function calculate(){
  dirty()
  p={...d,shape:$('#pshape').selectedIndex,beam:$('#pbeam').selectedIndex?1:4,layers:d.layers.map((_,i)=>({name:$('#pname'+i).value,x:val('x'+i),S:val('S'+i),density:val('density'+i)}))}
  for(const k of Object.keys(d))if(!['shape','beam','layers'].includes(k))p[k]=val(k)
  if(p.shape!==0)p.shell=0
  if(p.shape===0)p.height=p.size
  if(p.shape===4)p.radius=p.size
  try{
   data=T.run(p)
   $('#track').max=p.order
   $('#track').value=p.order
   $('#status3').textContent=p.count+' × '+p.E+' keV · θ '+p.theta+'°'
   project.disabled=$('#save3').disabled=$('#paths3').disabled=false
   scene();spectrum()
  }catch(e){$('#status3').textContent=e.message}
 }
 function save(name,text){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('#save3').onclick=()=>save('RBS-3D.csv',['keV,'+data.spectra.map((_,i)=>'order_'+(i+1)).join(','),...Array.from(data.spectra[0],(_,i)=>[(i+.5)*p.E/data.spectra[0].length,...data.spectra.map(x=>x[i])].join(','))].join('\n'))
 $('#paths3').onclick=()=>save('RBS-3D.json',JSON.stringify({parameters:p,gridSize:n,pointUnit:'voxel',energyUnit:'keV',tracks:data.tracks}))
 for(const el of document.querySelectorAll('aside input,aside select'))el.oninput=dirty
 for(const el of view.querySelectorAll('input[type=range]'))el.oninput=scene
 referenceInput.onchange=async()=>{
  const file=referenceInput.files[0]
  if(!file)return
  const id=++referenceTicket
  try{
   const text=(await file.text()).replace(/^\uFEFF?\s*(?:keV|energy)[^\r\n]*\r?\n/i,'')
   if(id!==referenceTicket||!referenceInput.isConnected)return
   reference=Ion.parse(text);referenceText=text;referenceFile=file
   if(data)spectrum()
  }catch(e){
   if(id!==referenceTicket||!referenceInput.isConnected)return
   reference=referenceFile=referenceText=null
   if(data)spectrum()
   match.textContent=e.message
  }
 }
 $('#clear3').onclick=()=>{referenceTicket++;referenceInput.value='';reference=referenceFile=referenceText=null;match.textContent='';if(data)spectrum()}
 $('#run3').onclick=calculate;$('#reset3').onclick=transportUI;$('#backRBS').onclick=rbsUI
 calculate()
}
