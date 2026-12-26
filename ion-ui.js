function ionUI(){
 $('.toolbar').textContent='RBS · '+t('Многослойная мишень|Multilayer target|多层靶')
 const T=t, names=[...Object.keys(RBS.samples),'custom']
 const select=(key,label,list)=>'<label>'+T(label)+'<select id="'+key+'">'+options(list)+'</select></label>'
 const btn=(id,label)=>'<button id="'+id+'">'+T(label)+'</button>'
 const num=(key,label,val)=>number(key,T(label),val)
 const basic={beam:4,E:2000,tilt:0,angle:165,span:20,angles:15,low:0,high:2000,bins:800,dose:1e12,omega:1,res:15,flight:1,tail:0,bohr:true,screening:'rutherford',astar:false,natural:false,method:'Σ',detector:'SSD',samples:160,seed:42,
  layers:[{name:'GaN',depth:80,density:88,stop:.35,x:1},{name:'Si',depth:300,density:50,stop:.2,x:1}]}
 left.innerHTML=btn('simple','← Базовая модель|← Basic model|← 基础模型')+
 btn('preset80','Au/Si · 80 keV')+btn('preset1500','Ni/Au/Si · 1.5 MeV')+
 '<h2>'+T('Спектрометр|Spectrometer|谱仪')+'</h2>'+select('beam','Пучок|Beam|束流',['⁴He','¹H'])+
 num('E','E₀ (keV)',2000)+num('tilt','α (°)',0)+num('angle','θ (°)',165)+num('span','Δθ (°)',20)+num('angles','Nθ',15)+
 num('dose','Ионов|Ions|离子数',1e12)+num('omega','Ω (msr)',1)+
 select('detector','Детектор|Detector|探测器',['SSD','TOF'])+
 num('res','FWHM',15)+num('flight','L (m)',1)+
 '<h3>'+T('Гистограмма|Histogram|直方图')+'</h3>'+num('low','E min (keV)',0)+num('high','E max (keV)',2000)+num('bins','Каналы|Bins|道数',800)+
 select('method','Расчёт|Integration|积分方式',['Σ','MC'])+
 num('samples','Nᵣ',160)+num('seed','Seed',42)+num('tail','τ (keV)',0)+
 '<label>'+T('Сечение|Cross section|散射截面')+'<select id="screening"><option value="rutherford">Rutherford</option><option value="lecuyer">L’Ecuyer</option><option value="moliere">Molière</option></select></label><label>ASTAR · ⁴He / Au, Si<input type="checkbox" id="astar"></label><label>'+T('Природные изотопы Ni, Si|Natural Ni and Si isotopes|Ni、Si 天然同位素')+'<input type="checkbox" id="natural"></label><label>Bohr<input type="checkbox" id="bohr" checked></label><p id="unit"></p>'
 view.innerHTML='<div class="row"><h2>RBS · '+T('Энергия и угол|Energy and angle|能量与角度')+'</h2>'+btn('go','▶ Рассчитать|▶ Run|▶ 计算')+btn('exportMap','↓ CSV')+'</div><p id="message" role="status"></p><canvas id="profile" width="900" height="345"></canvas><canvas id="anglemap" width="900" height="215"></canvas><p id="readout"></p><div id="bounds"></div>'
 right.innerHTML='<h2>'+T('От поверхности вглубь|Surface to bulk|从表面到内部')+'</h2><div id="layers"></div>'+btn('addLayer','＋ Слой|＋ Layer|＋ 添加层')+
 '<details><summary>'+T('Эксперимент · CSV|Experiment · CSV|实验数据 · CSV')+'</summary><p>'+T('Два столбца без заголовка. Энергия в кэВ по возрастанию и отсчёты. Разделитель — запятая, десятичная точка.|Two columns without headers. Increasing energy in keV and counts. Use comma separators and decimal points.|两列无表头数据。能量按升序排列（keV），第二列为计数。逗号分列，小数点用点。')+'</p><input type="file" id="expFile" accept=".csv,.txt"><textarea id="exp" rows="4" placeholder="100,12&#10;110,24"></textarea>'+btn('clearExp','Очистить|Clear|清除')+num('dmin','d min (nm)',20)+num('dmax','d max (nm)',140)+btn('fitDepth','Подобрать толщину плёнки|Fit film thickness|拟合膜厚')+'<p id="fitResult"></p></details><h3>'+T('Проект|Project|项目')+'</h3>'+btn('save','↓ JSON')+'<input type="file" id="load" accept=".json"><p>'+T('α от нормали, β = 180° − θ − α. Δθ — полный диапазон. Ω относится к каждой строке карты. ρ в атомах/нм³. S в кэВ/нм. Параметры демонстрационные. Однократное рассеяние. Для экранирования выберите L’Ecuyer или Мольера. ASTAR задаёт S(E) для He на Au и Si.|α from normal, β = 180° − θ − α. Δθ is full span. Ω per map row. ρ in atoms/nm³, S in keV/nm. Illustrative defaults. Single scattering with L’Ecuyer or Molière screening. ASTAR supplies S(E) for He in Au and Si.|α 相对法线，β = 180° − θ − α。Δθ 为总角宽，Ω 为每行立体角。ρ 单位为原子/nm³，S 为 keV/nm。默认值仅供演示。单次散射，可选 L’Ecuyer 或 Molière 屏蔽。ASTAR 提供 He 在 Au 和 Si 中的 S(E)。')+'</p>'
 const $id=k=>document.getElementById(k),layers=$('#layers')
 let result=null,selected=0,experiment=null,replayConfig,fitParams=null,fitResult=null,referenceFile,configFile
 const project=projectCapture($('#exportMap').parentElement,'ionProject',()=>{
  if(!result)return null
  const p={config:replayConfig,selected,experimental:$('#exp').value.trim()||null,fit:fitParams}
  const {map,...table}=ProjectAnalysis.ion(p,result,fitResult)
  const captured=ProjectAnalysis.capture('ion',p.config.layers.map(l=>l.name).join(' → '),p,table,configFile)
  return {...captured,evidenceFile:new File([map],'RBS-energy-angle.f64le',{type:'application/octet-stream'})}
 },()=>referenceFile)
 const fields=Object.keys(basic).filter(k=>!['layers','beam','screening','astar','natural','bohr','method','detector'].includes(k))
 function config(){
  return {...Object.fromEntries(fields.map(k=>[k,+$id(k).value])),beam:$('#beam').selectedIndex?1:4,method:$('#method').value,detector:$('#detector').value,screening:$('#screening').value,astar:$('#astar').checked,natural:$('#natural').checked,bohr:$('#bohr').checked,
   layers:[...layers.children].map(card=>Object.fromEntries([...card.querySelectorAll('[data-field]')].map(e=>[e.dataset.field,e.type==='number'?+e.value:e.value])))}
 }
 function layer(l){
  if(layers.children.length>=12)return
  const card=document.createElement('div')
  card.className='ionlayer'
  card.innerHTML='<div class="row"><select data-field="name">'+options(names)+'</select><button>↑</button><button>↓</button><button>×</button></div>'+
   [['depth','d (nm)'],['density','ρ'],['stop','S'],['x','x']].map(([k,label])=>'<label>'+label+'<input type="number" step="any" data-field="'+k+'"></label>').join('')+
   '<input data-field="mix" placeholder="Si:1 O:2"><details><summary>'+T('Таблица S(E)|S(E) table|S(E) 表')+'</summary><textarea rows="3" data-field="table" placeholder="0,0.12&#10;2000,0.2"></textarea></details>'
  for(const el of card.querySelectorAll('[data-field]'))el.value=l[el.dataset.field]??''
  const [up,down,del]=card.querySelectorAll('button')
  up.onclick=()=>{if(card.previousElementSibling)layers.insertBefore(card,card.previousElementSibling);dirty()}
  down.onclick=()=>{if(card.nextElementSibling)layers.insertBefore(card.nextElementSibling,card);dirty()}
  del.onclick=()=>{if(layers.children.length>1)card.remove();dirty()}
  layers.append(card)
 }
 function update(){
  const mc=$('#method').value==='MC',tof=$('#detector').value==='TOF'
  for(const key of ['tail','seed','flight'])$id(key).parentNode.style.display=(key==='flight'?tof:mc)?'':'none'
  $('#unit').textContent='FWHM · '+(tof?'ns':'keV')+' · '+(mc?T('Монте-Карло, τ — хвост потерь|Monte Carlo, τ is mean loss tail|蒙特卡洛，τ 为平均拖尾能损'):T('Σ · интегрирование по глубине|Σ · depth integration|Σ · 深度积分'))
  for(const card of layers.children){
   const name=card.querySelector('select').value
   card.querySelector('[data-field=x]').parentNode.style.display=name.endsWith('x')?'':'none'
   card.querySelector('[data-field=mix]').style.display=name==='custom'?'block':'none'
   card.querySelector('[data-field=stop]').disabled=!!card.querySelector('textarea').value.trim()||($('#astar').checked&&$('#beam').selectedIndex===0&&['Au','Si'].includes(card.querySelector('[data-field=name]').value))
  }
 }
 function dirty(){
  $('#fitResult').textContent='';fitParams=fitResult=null;result=null;project.disabled=$('#exportMap').disabled=true;$('#bounds').replaceChildren();$('#readout').textContent=''
  for(const c of view.querySelectorAll('canvas'))c.getContext('2d').clearRect(0,0,c.width,c.height)
  $('#message').textContent=T('Параметры изменены. Нажмите «Рассчитать».|Parameters changed. Press Run.|参数已更改，请点击计算。')
  update()
 }
 function paint(){
  const {map,energies}=result,n=energies.length,k=map.length,row=map[selected]
  const c=$('#profile').getContext('2d'),h=$('#anglemap').getContext('2d')
  c.clearRect(0,0,900,345);h.clearRect(0,0,900,215)
  const peak=Math.max(...row.counts,1e-12),max=Math.max(...map.map(r=>Math.max(...r.counts)),1e-12)
  const pos=i=>56+812*(i+.5)/n
  c.font=h.font='15px Segoe UI';c.fillStyle=h.fillStyle='#324e71'
  for(let i=0;i<=5;i++){
   let x=56+812*i/5
   c.fillText((+$('#low').value+($('#high').value-$('#low').value)*i/5).toFixed(0),x-12,329)
   c.fillStyle='#d8e2f2';c.fillRect(x,30,1,275);c.fillStyle='#324e71'
  }
  c.fillText('θ = '+row.theta.toFixed(2)+'°     '+T('Максимум|Peak|峰值')+' ≈ '+peak.toPrecision(4)+'     E (keV)',55,20)
  c.beginPath();c.strokeStyle='#1268ff';c.lineWidth=2
  row.counts.forEach((v,i)=>c.lineTo(pos(i),304-265*v/peak));c.stroke()
  let msg=T('Синий · модель|Blue · model|蓝色 · 模拟')
  if(experiment){
   const {pairs,relative,scale}=Ion.compare({...result,map:[row]},experiment)
   msg+=T('   Оранжевый · эксперимент|   Orange · measured|   橙色 · 实验')+' · ΔL₂ = '+(relative*100).toFixed(2)+'%'
   c.beginPath();c.strokeStyle='#d77318'
   if(scale>0)for(const [e,,y] of pairs)c.lineTo(56+812*(e-$('#low').value)/($('#high').value-$('#low').value),304-265*y/(peak*scale))
   c.stroke()
  }
  showEdges(row)
  $('#message').textContent=msg+(result.stopped?' · '+T('Есть остановленные ионы|Some ions stopped|部分离子停止'):'')
  for(let j=0;j<k;j++){
   const y=8+j*180/k
   map[j].counts.forEach((v,i)=>{
    const f=Math.log1p(1000*v/max)/Math.log(1001)
    h.fillStyle='rgb('+Math.round(13+231*f**4)+','+Math.round(34+182*f)+','+Math.round(74+154*Math.sin(f*2.7))+')'
    h.fillRect(56+i*812/n,y,Math.ceil(812/n),Math.ceil(180/k))
   })
  }
  h.strokeStyle='#ffae37';h.strokeRect(56,8+selected*180/k,812,180/k)
  h.fillStyle='#324e71';h.fillText(map[0].theta.toFixed(1)+'°',1,21);h.fillText(map[k-1].theta.toFixed(1)+'°',1,183)
  h.fillText(T('Щёлкните на карте, чтобы выбрать угол|Click the map to select an angle|单击热图选择角度')+' · log(1 + 1000 Y/Ymax)',56,209)
 }
 function showEdges(row){
  $('#bounds').innerHTML='<h3>'+T('Границы|Edges|能量边界')+' · '+row.theta.toFixed(2)+'°</h3><table><tr><th>№</th><th>'+T('Элемент|Element|元素')+'</th><th>K</th><th>min (keV)</th><th>max (keV)</th></tr>'+row.limits.map(r=>'<tr><td>'+r.layer+'</td><td>'+(r.number?'<sup>'+r.number+'</sup>':'')+r.symbol+'</td><td>'+r.K.toFixed(5)+'</td><td>'+r.low.toFixed(2)+'</td><td>'+r.high.toFixed(2)+'</td></tr>').join('')+'</table>'
 }
 function run(){
  dirty()
  try{
   experiment=$('#exp').value.trim()?Ion.parse($('#exp').value):null
   replayConfig=config();result=Ion.simulate(replayConfig);selected=Math.floor(result.map.length/2)
   paint()
   // Boundaries are updated with the selected map row.

   project.disabled=$('#exportMap').disabled=false
  }catch(e){result=null;$('#message').textContent=e.message}
 }
 function save(name,text){
  const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 function restore(p){
  if(!Array.isArray(p.layers)||!p.layers.length||p.layers.length>12||!p.layers.every(l=>l&&names.includes(l.name))||(p.screening!==undefined&&!['rutherford','lecuyer','moliere'].includes(p.screening))||!['MC','Σ'].includes(p.method)||!['SSD','TOF'].includes(p.detector)||![1,4].includes(p.beam))throw Error('JSON')
  for(const k of fields)$id(k).value=p[k]
  $('#beam').selectedIndex=p.beam===1?1:0;$('#method').value=p.method;$('#detector').value=p.detector;$('#bohr').checked=p.bohr;$('#screening').value=p.screening??(p.screen?'lecuyer':'rutherford');$('#astar').checked=!!p.astar;$('#natural').checked=!!p.natural
  layers.replaceChildren();p.layers.forEach(layer);run()
 }
 for(const [id,preset] of [['preset80',IonBenchmarks.au80],['preset1500',IonBenchmarks.niAu1500]])$id(id).onclick=()=>{
  $('#exp').value='';referenceFile=configFile=null
  restore(preset)
 }
 $('#go').onclick=run;$('#simple').onclick=()=>{left.oninput=right.oninput=null;rbsUI()}
 $('#addLayer').onclick=()=>{layer({...basic.layers[1]});dirty()}
 $('#save').onclick=()=>save('RBS.json',JSON.stringify(config(),null,2))
 $('#exportMap').onclick=()=>{if(result)save('RBS-map.csv',['keV,'+result.map.map(r=>r.theta.toFixed(5)+'deg').join(','),...result.energies.map((e,i)=>[e,...result.map.map(r=>r.counts[i])].join(','))].join('\n'))}
 $('#anglemap').onclick=e=>{
  if(!result)return
  const n=result.map.length
  selected=Math.max(0,Math.min(n-1,Math.floor((e.offsetY/e.target.clientHeight*215-8)*n/180)))
  try{paint()}catch(err){$('#message').textContent=err.message}
 }
 for(const id of ['expFile','load'])$id(id).onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  try{
   if(file.size>2e6)throw Error('> 2 MB')
   const text=await file.text()
   if(!layers.isConnected)return
   if(id==='load'){const p=JSON.parse(text);restore(p);configFile=file}
   else{$('#exp').value=text;referenceFile=file;run()}
  }catch(err){$('#message').textContent=err.message}
  e.target.value=''
 }
 $('#fitDepth').onclick=()=>{
  try{
   const p=config(),data=Ion.parse($('#exp').value)
   if(p.method==='MC')throw Error(T('Выберите Σ для подбора.|Select Σ for fitting.|拟合请选择 Σ。'))
   const best=Ion.fitDepth(p,data,+$('#dmin').value,+$('#dmax').value)
   layers.querySelector('[data-field=depth]').value=best.depth
   run()
   fitParams={before:p.layers[0].depth,min:+$('#dmin').value,max:+$('#dmax').value};fitResult=best
   $('#fitResult').textContent='d₁ = '+best.depth.toFixed(3)+' nm · ΔL₂ = '+(best.relative*100).toFixed(2)+' % · θ = '+p.angle+'°'
  }catch(e){$('#fitResult').textContent=e.message}
 }
 $('#clearExp').onclick=()=>{$('#exp').value='';referenceFile=null;run()}
 for(const root of [left,right])root.oninput=e=>{if(e.target.type!=='file'&&layers.isConnected){
  if(e.target.id==='exp')referenceFile=null
  dirty()
 }}
 restore(basic)
}
