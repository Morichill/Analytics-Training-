function tioxUI(){
 const T=t,M=TiOx,D=TiOxData
 const select=(id,label,options)=>'<label class="stacked">'+T(label)+'<select id="'+id+'">'+options+'</select></label>'
 const btn=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const num=(id,label,initial)=>number(id,T(label),initial)
 const phase=id=>T(D.phases[id].name)
 const colors={tio:'#1cc9a3',ti2o3:'#ffc85f',ti4o7:'#f79dbc',anatase:'#64c8ff',rutile:'#ffa077',brookite:'#b49af2'}
 $('.toolbar').textContent=T('Фазы TiOₓ · XRD|TiOₓ phases · XRD|TiOₓ 物相 · XRD')
 left.innerHTML='<h2>'+T('Данные XRD|XRD data|XRD 数据')+'</h2>'+
  select('tioxExample','Учебный пример|Practice example|练习示例',Object.entries(D.samples).map(([key,row])=>
   '<option value="'+key+'">'+T(row.name)+'</option>').join(''))+
  btn('tioxReset','Загрузить заново|Reload example|重新载入示例')+
  select('tioxMode','Формат|Format|格式',
   '<option value="peaks">'+T('Список пиков 2θ|2θ peak list|2θ 峰位列表')+'</option>'+
   '<option value="profile">'+T('Дифрактограмма XY|XY diffraction profile|XY 衍射谱')+'</option>')+
  '<label class="grainFilePicker">'+T('Открыть текстовый файл|Open text file|打开文本文件')+
   '<input id="tioxFile" type="file" accept=".csv,.txt,.xy,.dat,text/plain"></label>'+
  num('tioxWave','Длина волны, Å|Wavelength, Å|波长，Å',1.5406)+
  num('tioxTol','Допуск 2θ, °|2θ allowance, °|2θ 容差，°',.24)+
  num('tioxZero','Сдвиг нуля 2θ, °|2θ zero offset, °|2θ 零点偏移，°',0)+
  '<div id="tioxProminence">'+num('tioxThreshold','Выраженность пика, %|Peak prominence, %|峰显著度，%',3)+'</div>'+
  btn('tioxRun','Сопоставить фазы|Match phases|匹配物相')
 view.innerHTML='<p id="tioxOrigin"></p><label class="stacked">'+T('Входные данные|Input data|输入数据')+
  '<textarea id="tioxInput" rows="4" spellcheck="false"></textarea></label><p id="tioxHelp"></p>'+
  '<canvas id="tioxPlot" width="900" height="270" role="img"></canvas>'+
  '<div id="tioxLegend"></div><div id="tioxMatches"></div>'+btn('tioxCsv','↓ CSV')
 right.innerHTML='<h2>'+T('Результат|Result|结果')+'</h2><p id="tioxStatus" role="status"></p><div id="tioxCandidates"></div>'+
  '<p>'+T('Для фазы нужны два независимых пика, один из них диагностический. Общие линии не добавляют независимых подтверждений. Положения пиков не дают доли фаз и состав аморфной части.|A phase needs two independent peaks, including one diagnostic line. Shared lines add no independent evidence. Peak positions do not give phase fractions or the composition of amorphous material.|识别物相需要两个独立的峰，其中至少一个为诊断峰。共有谱线不提供独立证据。峰位无法给出物相含量或非晶部分的组成。')+'</p>'
 const input=$('#tioxInput'),picker=$('#tioxFile'),mode=$('#tioxMode'),canvas=$('#tioxPlot'),ctx=canvas.getContext('2d')
 const status=$('#tioxStatus'),download=$('#tioxCsv'),origin=$('#tioxOrigin')
 const saveProject=projectCapture(download.parentElement,'tioxProject',()=>snapshot(),()=>originalFile)
 let result=null,profile=null,request=0,source='',originalFile=null
 const read=id=>$('#'+id).valueAsNumber
 const messages={
  ready:'Нажмите «Сопоставить фазы».|Select Match phases.|请选择“匹配物相”。',
  invalid:'Проверьте входные данные и параметры.|Check the input and settings.|请检查输入和参数。',
  insufficient:'Одного пика недостаточно для различения фаз.|One peak cannot distinguish the phases.|仅一个峰不足以区分物相。',
  empty:'Введите пики или уменьшите порог для профиля.|Enter peaks or lower the profile threshold.|输入峰位或降低谱图阈值。',
  unresolved:'Нет набора независимых диагностических линий.|No set of independent diagnostic lines was found.|未找到一组独立的诊断峰。',
  ambiguous:'Подходят несколько наборов фаз. Нужны дополнительные линии.|Several phase sets fit. More lines are needed.|多组物相都可拟合，需要更多谱线。',
  partial:'Найдены кандидаты. Существенная часть пиков осталась без индекса.|Candidate phases found. Many peaks remain unassigned.|找到候选物相，仍有许多峰未标定。',
  single:'Пики согласуются с одной фазой из библиотеки.|The peaks fit one phase in the library.|峰位与库中的一个物相相容。',
  mixture:'Пики согласуются со смесью фаз.|The peaks fit a mixture of phases.|峰位与混合物相相容。'
 }
 const plotTitle=T('Дифрактограмма и совпадения пиков|Diffraction profile and peak matches|衍射谱与峰位匹配')
 canvas.setAttribute('aria-label',plotTitle)
 function plot(){
  const w=canvas.width,h=canvas.height,peaks=result?.observed||[]
  const xs=profile?[profile[0][0],profile.at(-1)[0]]:peaks
  const lo=Math.max(0,Math.floor((xs[0]??10)/5)*5-5),hi=Math.min(180,Math.ceil((xs.at(-1)??80)/5)*5+5)
  const map=x=>52+(w-76)*(x-lo)/(hi-lo)
  ctx.fillStyle='#102239';ctx.fillRect(0,0,w,h)
  ctx.font='15px sans-serif';ctx.lineWidth=1;ctx.textAlign='center'
  for(let n=lo;n<=hi;n+=hi-lo>95?20:10){
   const x=map(n)
   ctx.strokeStyle='#304c68';ctx.beginPath();ctx.moveTo(x,20);ctx.lineTo(x,223);ctx.stroke()
   ctx.fillStyle='#d9e7fa';ctx.fillText(n+'°',x,246)
  }
  ctx.fillStyle='#d9e7fa';ctx.fillText('2θ',w/2,265)
  if(profile){
   ctx.fillText('I',25,24)
   const [min,max]=profile.reduce((b,p)=>[Math.min(b[0],p[1]),Math.max(b[1],p[1])],[Infinity,-Infinity])
   ctx.strokeStyle='#dae5f4';ctx.beginPath()
   for(let i=0;i<profile.length;i++){
    const [x,y]=profile[i],height=223-175*(y-min)/(max-min||1)
    if(i===0)ctx.moveTo(map(x),height);else ctx.lineTo(map(x),height)
   }
   ctx.stroke()
  }
  const picked=new Map(result?.assignments?.map(r=>[r.angle,r.matches]))
  for(const angle of peaks){
   const matches=picked.get(angle)||[]
   const hues=matches.length?matches.map(r=>colors[r.phase]):['#a9b5c5']
   hues.forEach((color,i)=>{
    const x=map(angle)+i*4
    ctx.strokeStyle=color;ctx.lineWidth=2
    ctx.beginPath();ctx.moveTo(x,223);ctx.lineTo(x,profile?192:80);ctx.stroke()
   })
  }
 }
 function render(){
  const label=result?.status||'ready'
  status.dataset.state=label
  status.textContent=T(messages[label])+(result?.coverage!==undefined?' · '+result.coverage+'/'+result.observed.length:'')
  $('#tioxLegend').innerHTML=(result?.selected||[]).map(id=>'<span style="--marker:'+colors[id]+'">'+phase(id)+'</span>').join('')
  const candidates=result?.candidates||[]
  $('#tioxCandidates').innerHTML=candidates.length?'<h3>'+T('Совпадения по фазам|Matches by phase|分物相匹配')+'</h3>'+
   candidates.map(p=>'<p data-phase="'+p.id+'" data-selected="'+result.selected.includes(p.id)+'"><strong>'+phase(p.id)+
    '</strong> · '+p.matches.length+' · RMS '+p.error.toFixed(3)+'°</p>').join(''):''
  const headers=['2θ (°)',T('Фазы и отражения|Phases and lines|物相与谱线'),T('Остаток, °|Residual, °|残差，°')]
  $('#tioxMatches').innerHTML=result?.assignments?.length?'<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+
   '</tr></thead><tbody>'+result.assignments.map(row=>'<tr data-count="'+row.matches.length+'"><td>'+row.angle.toFixed(3)+'</td><td>'+
    (row.matches.map(m=>phase(m.phase)+' ('+m.hkl+')').join('<br>')||T('Без индекса|Unassigned|未标定'))+
    '</td><td>'+(row.matches.map(m=>m.error.toFixed(3)).join('<br>')||'—')+'</td></tr>').join('')+'</tbody></table>':''
  download.disabled=saveProject.disabled=!result?.observed?.length||result.status==='invalid'
  plot()
 }
 function analyze(){
  profile=null
  let peaks
  if(mode.value==='profile'){
   profile=M.parseProfile(input.value)
   peaks=profile&&M.detect(profile,read('tioxThreshold'))
   if(!(read('tioxThreshold')>=.5&&read('tioxThreshold')<=50))peaks=null
  }else{
   const text=input.value.trim()
   peaks=text?text.split(/[;,\s]+/).map(Number):[]
  }
  result=peaks?M.index(peaks,{wavelength:read('tioxWave'),tolerance:read('tioxTol'),zero:read('tioxZero')}):{status:'invalid'}
  if(peaks?.length===0&&result.status!=='invalid')result.status='empty'
  render()
 }
 function updateFormat(){
  const xy=mode.value==='profile'
  $('#tioxProminence').hidden=!xy
  $('#tioxHelp').textContent=xy?
   T('Две колонки 2θ и интенсивность. Строки идут по возрастанию угла.|Two columns, 2θ and intensity, in ascending angle order.|两列为 2θ 与强度，按角度递增排列。'):
   T('Введите 2θ через пробелы. Используйте точку для дробной части.|Enter space-separated 2θ values. Use decimal points.|输入以空格分隔的 2θ 数值，小数使用小数点。')
 }
 function load(){
  request++
  originalFile=null
  const item=D.samples[$('#tioxExample').value]
  source=$('#tioxExample').value
  picker.value=''
  mode.value=item.profile?'profile':'peaks'
  input.value=item.profile?'2theta,intensity\n'+TiOxProfile.map(p=>p.join(',')).join('\n'):item.peaks.join(' ')
  $('#tioxWave').value=item.wave;$('#tioxTol').value=item.tolerance;$('#tioxZero').value=0
  $('#tioxThreshold').value=item.threshold||3
  origin.textContent=item.source||T('Контрольный набор.|Control set.|对照数据。')
  updateFormat();analyze()
 }
 picker.onchange=async()=>{
  const selected=picker.files[0],id=++request
  if(!selected)return
  try{
   if(selected.size>3000000)throw Error('large file')
   const text=await selected.text()
   if(id!==request||!input.isConnected)return
   input.value=text
   originalFile=selected
   source='local_file';origin.textContent=selected.name
   if(M.parseProfile(text))mode.value='profile'
   else mode.value='peaks'
   updateFormat();analyze()
  }catch{
   if(id!==request||!input.isConnected)return
   originalFile=null;result={status:'invalid'};profile=null;render()
  }
 }
 function invalidate(){result=null;profile=null;render()}
 input.oninput=()=>{
  request++
  source='edited';origin.textContent=T('Введённые данные.|Entered data.|输入数据。')
  invalidate()
 }
 mode.onchange=()=>{updateFormat();invalidate()}
 for(const field of ['tioxWave','tioxTol','tioxZero','tioxThreshold'])$('#'+field).oninput=invalidate
 $('#tioxRun').onclick=analyze
 $('#tioxExample').onchange=load;$('#tioxReset').onclick=load
 function snapshot(){
  if(download.disabled)return
  const header='two_theta_deg,status,phase,hkl,reference_deg,residual_deg,wavelength_angstrom,allowance_deg,zero_offset_deg,source'
  const wavelength=read('tioxWave'),tolerance=read('tioxTol'),zero=read('tioxZero')
  const rows=result.observed.flatMap((angle,i)=>{
   const matches=result.assignments?.[i]?.matches
   const common=[wavelength,tolerance,zero,source]
   return matches?.length?matches.map(m=>[angle,result.status,m.phase,m.hkl,m.angle,m.error,...common]):
    [[angle,result.status,'','','','',...common]]
  })
  return {method:'xrd',source:(origin.textContent||source).slice(0,256),columns:header.split(','),rows}
 }
 download.onclick=()=>{
  const {columns,rows}=snapshot(),header=columns.join(',')
  const url=URL.createObjectURL(new Blob([[header,...rows.map(row=>row.join(','))].join('\n')+'\n'],{type:'text/csv'}))
  const link=document.createElement('a');link.href=url;link.download='tiox-xrd-phases.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 load()
}
