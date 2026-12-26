function ganUI(){
 const T=t,G=GaNZones
 const btn=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const heading=label=>'<h2>'+T(label)+'</h2>'
 const field=(id,label)=>'<label class="stacked">'+T(label)+'<input id="'+id+'" spellcheck="false"></label>'
 const fmt=(values,plane=false)=>(plane?'(':'[')+values.join(' ')+(plane?')':']')
 $('.toolbar').textContent=T('Оси зоны GaN|GaN zone axes|GaN 晶带轴')
 left.innerHTML=heading('Экспериментальные данные|Experimental data|实验数据')+
  '<label class="stacked">'+T('Электронограмма|Diffraction pattern|电子衍射花样')+
  '<select id="ganExample">'+Object.entries(G.examples).map(([id,e])=>'<option value="'+id+'">'+T(e.name)+'</option>').join('')+'</select></label>'+
  btn('ganReset','Загрузить заново|Reload example|重新载入示例')+
  field('ganDirection','Направление [uvw] или [UVTW]|Direction [uvw] or [UVTW]|方向 [uvw] 或 [UVTW]')+
  field('ganCompare','Второе направление|Second direction|第二方向')+
  '<p>'+T('Введите три или четыре целых числа через пробел. Для четырёх индексов U + V + T = 0.|Enter three or four integers separated by spaces. For four indices, U + V + T = 0.|输入三个或四个用空格分隔的整数。四指数满足 U + V + T = 0。')+'</p>'+
  heading('Проверка по отражениям|Check against reflections|用反射检验')+
  field('ganPlaneA','Первое отражение (hkl) или (hkil)|First reflection (hkl) or (hkil)|第一反射 (hkl) 或 (hkil)')+
  field('ganPlaneB','Второе отражение|Second reflection|第二反射')+
  btn('ganInfer','Вычислить ось по двум отражениям|Derive axis from two reflections|由两个反射求晶带轴')+
  btn('ganResetAxis','Ось из эксперимента|Axis from experiment|恢复实验晶带轴')
 view.innerHTML='<p id="ganSource"></p><canvas id="ganPlot" width="640" height="410" role="img"></canvas>'+
  '<p>'+T('Координаты пятен измерены на опубликованной электронограмме. Цвет выделяет принятые отражения.|Spot positions were measured on the published pattern. Color marks indexed reflections.|斑点坐标取自已发表的电子衍射花样。颜色标记已标定的反射。')+'</p>'+
  '<div id="ganRows"></div>'+btn('ganCsv','↓ CSV')
 right.innerHTML=heading('Сопоставление|Comparison|比较')+
  '<div id="ganResult" role="status"></div><div id="ganNote" role="status"></div>'+
  '<p>'+T('Квадратные скобки обозначают направления, круглые — отражения. При смене знака оба направления задают одну линию пучка.|Square brackets denote directions and parentheses denote reflections. Reversing all indices preserves the beam line.|方括号表示方向，圆括号表示反射。全部指数取反仍表示同一束轴直线。')+'</p>'
 const canvas=$('#ganPlot'),ctx=canvas.getContext('2d')
 canvas.setAttribute('aria-label',T('Оцифрованные пятна GaN|Digitized GaN reflections|GaN 数字化反射'))
 let sample,fit,exampleId
 const project=projectCapture($('#ganCsv').parentElement,'ganProject',()=>{
  const params={example:exampleId,fields:inputIds.map(fieldValue)}
  return ProjectAnalysis.capture('gan',sample.source,params,ProjectAnalysis.gan(params,fit))
 })
 const inputIds=['ganDirection','ganCompare','ganPlaneA','ganPlaneB']
 const fieldValue=id=>$('#'+id).value
 const code={
  format:T('Введите целые индексы по указанному формату.|Enter integer indices in the indicated format.|请按所示格式输入整数指数。'),
  closure:T('Сумма первых трёх индексов должна быть нулевой.|The first three indices must sum to zero.|前三个指数之和必须为零。'),
  same:T('Одно направление|Same direction|同一方向'),
  reverse:T('Обратные направления|Opposite directions|反向'),
  symmetry:T('Эквивалентны по симметрии или знаку оси|Equivalent by symmetry or axis sign|按对称性或轴向正负等价'),
  different:T('Разные оси|Different axes|不同晶带轴')
 }
 function plot(){
  const [w,h]=sample.size,[cx,cy]=sample.points[0],scale=Math.min(560/w,365/h)
  ctx.fillStyle='#102239';ctx.fillRect(0,0,640,410)
  const rows=new Map(fit.rows.map(r=>[r.id,r]))
  for(const [i,[x,y]] of sample.points.entries()){
   const match=rows.get(i-1),px=320+(x-w/2)*scale,py=205+(y-h/2)*scale
   ctx.fillStyle=i===0?'#fff':match?'#68d9ff':'#8e9db5'
   ctx.beginPath();ctx.arc(px,py,i===0?6:4,0,Math.PI*2);ctx.fill()
   if(match){
    ctx.font='13px sans-serif';ctx.fillText(String(i),px+7,py-5)
   }
  }
  ctx.strokeStyle='#46617b';ctx.strokeRect(320+(cx-w/2)*scale-10,205+(cy-h/2)*scale-10,20,20)
 }
 function update(){
  project.disabled=inputIds.some(id=>fieldValue(id).length>256)
  const axis=G.parse(fieldValue('ganDirection')),other=G.parse(fieldValue('ganCompare'))
  const check=axis.error||other.error?null:G.compare(axis.three,other.three)
  const badges=[axis,other].map(a=>a.error?'<p>'+code[a.error]+'</p>':'<p><strong>'+
   fmt(a.three)+' ↔ '+fmt(a.four)+'</strong></p>').join('')
  const angle=T('Угол между направлениями|Angle between directions|方向夹角')
  $('#ganResult').dataset.state=check?.status||axis.error||other.error
  $('#ganResult').innerHTML=badges+(check?'<p>'+code[check.status]+' · '+angle+' '+check.angle.toFixed(2)+'°</p>':'')
  const plates=['ganPlaneA','ganPlaneB'].map(id=>G.parse(fieldValue(id),true))
  const note=plates.map(p=>{
   if(p.error)return '<p>'+code[p.error]+'</p>'
   const z=axis.error?null:G.check(axis,p)
   const relation=z?' · Σ₃='+z.three+' · Σ₄='+z.four:''
   const forbidden=!p.allowed?' · '+T('Погасание в модели GaN|GaN model extinction|GaN 模型消光'):''
   return '<p>'+fmt(p.three,true)+' ↔ '+fmt(p.four,true)+' · d '+p.d.toFixed(3)+' Å'+relation+forbidden+'</p>'
  }).join('')
  $('#ganNote').innerHTML=note
 }
 function load(){
  exampleId=$('#ganExample').value
  sample=G.examples[exampleId];fit=G.measure(sample)
  $('#ganSource').textContent=sample.source+' · '+fit.count+'/'+(sample.points.length-1)+' · RMS '+fit.error.toFixed(2)+' %'
  $('#ganDirection').value=fit.axis.join(' ')
  $('#ganCompare').value=sample.expected
  const p=fit.rows[0].hkl,first=G.parse(p,true)
  const q=fit.rows.find(r=>G.fromPlanes(first,G.parse(r.hkl,true)))
  $('#ganPlaneA').value=p;$('#ganPlaneB').value=q.hkl
  const heads=['#','(h k l)','(h k i l)','d (Å)']
  $('#ganRows').innerHTML='<table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+
   '</tr></thead><tbody>'+fit.rows.slice().sort((a,b)=>a.id-b.id).map(r=>'<tr><td>'+(r.id+1)+'</td><td>'+
    r.hkl+'</td><td>'+G.parse(r.hkl,true).four.join(' ')+'</td><td>'+r.d.toFixed(4)+'</td></tr>').join('')+'</tbody></table>'
  plot();update()
 }
 $('#ganInfer').onclick=()=>{
  const a=G.parse(fieldValue('ganPlaneA'),true),b=G.parse(fieldValue('ganPlaneB'),true)
  if(a.error||b.error)return update()
  const direction=G.fromPlanes(a,b)
  if(!direction){
   $('#ganNote').textContent=T('Для расчёта нужны неколлинеарные отражения.|Use non-collinear reflections.|请使用不共线的反射。')
   return
  }
  $('#ganDirection').value=direction.three.join(' ')
  update()
 }
 $('#ganResetAxis').onclick=()=>{$('#ganDirection').value=fit.axis.join(' ');update()}
 $('#ganReset').onclick=$('#ganExample').onchange=load
 for(const id of ['ganDirection','ganCompare','ganPlaneA','ganPlaneB'])$('#'+id).oninput=update
 $('#ganCsv').onclick=()=>{
  const header='sample,spot,x_px,y_px,zone_3,zone_4,hkl,hkil,d_angstrom,residual_percent'
  const four=Crystal.millerBravais(fit.axis).join(' ')
  const rows=fit.rows.map(r=>[exampleId,r.id+1,...sample.points[r.id+1],fit.axis.join(' '),four,
   r.hkl,G.parse(r.hkl,true).four.join(' '),r.d,r.err*100].join(','))
  const url=URL.createObjectURL(new Blob([[header,...rows].join('\n')+'\n'],{type:'text/csv'}))
  const link=document.createElement('a');link.href=url;link.download='gan-zone-axes.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 load()
}
