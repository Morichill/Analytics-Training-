function ringsUI(){
 const T=t,R=Rings
 const numberField=(id,label)=>number(id,T(label),'')
 const btn=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const checkbox=(id,label)=>'<label>'+T(label)+'<input id="'+id+'" type="checkbox"></label>'
 const heading=label=>'<h2>'+T(label)+'</h2>'
 $('.toolbar').textContent=T('Эллиптичность колец TEM|TEM ring ellipticity|TEM 衍射环椭圆畸变')
 left.innerHTML=heading('Электронограмма|Diffraction pattern|电子衍射花样')+
  '<label class="stacked">'+T('Экспериментальный пример|Experimental example|实验示例')+
  '<select id="ringExample">'+Object.entries(RingData).map(([id,e])=>'<option value="'+id+'">'+T(e.name)+'</option>').join('')+'</select></label>'+
  btn('ringReset','Загрузить заново|Reload example|重新载入示例')+
  '<label class="grainFilePicker">'+T('Открыть файл изображения|Open image file|打开图像文件')+
  '<input id="ringFile" type="file" accept="image/*"></label>'+
  heading('Область поиска|Search region|搜索区域')+
  numberField('ringX','Центр X, пикс.|Center X, px|中心 X，像素')+numberField('ringY','Центр Y, пикс.|Center Y, px|中心 Y，像素')+
  numberField('ringRadius','Радиус, пикс.|Radius, px|半径，像素')+numberField('ringBand','Полуширина, пикс.|Half-width, px|半宽，像素')+
  numberField('ringCheck','Контрольный радиус, пикс.|Check radius, px|验证半径，像素')+
  checkbox('ringDark','Тёмные кольца|Dark rings|暗环')+checkbox('ringFixed','Фиксировать центр|Fix the center|固定中心')+
  btn('ringFit','Подогнать эллипс|Fit ellipse|拟合椭圆')
 view.innerHTML='<p id="ringSource"></p><canvas id="ringPlot" role="img"></canvas>'+
  checkbox('ringCorrected','Показать коррекцию|Show correction|显示校正')+btn('ringCsv','↓ CSV')
 right.innerHTML=heading('Результат|Result|结果')+'<p id="ringStatus" role="status"></p><div id="ringStats"></div>'+
  '<p>'+T('Укажите центр щелчком по изображению или по координатам. Для обрезанного кольца фиксируйте известный центр. Второе кольцо можно использовать для проверки той же коррекции.|Set the center by clicking the image or entering coordinates. Use a known fixed center for a cropped ring. A second ring can check the same correction.|点击图像或输入坐标设定中心。对于裁切的衍射环，使用已知固定中心。可用第二个环验证同一校正。')+'</p>'+
  '<p>'+T('Для калибровки прибора используйте материал с круглыми кольцами.|Use a material with circular rings to calibrate the instrument.|仪器标定应使用具有圆形衍射环的材料。')+'</p>'
 const canvas=$('#ringPlot'),ctx=canvas.getContext('2d'),src=document.createElement('canvas'),source=src.getContext('2d',{willReadFrequently:true})
 canvas.setAttribute('aria-label',T('Кольцо и подогнанный эллипс|Ring and fitted ellipse|衍射环及拟合椭圆'))
 const status=$('#ringStatus'),corrected=$('#ringCorrected'),download=$('#ringCsv')
 const val=id=>$('#'+id).valueAsNumber
 let data=null,fit=null,holdout=[],loadId=0
 function plot(){
  if(!data)return
  canvas.width=src.width;canvas.height=src.height
  const on=corrected.checked&&fit
  ctx.save()
  if(on){
   const [x,y]=fit.center
   ctx.translate(x,y);ctx.rotate(fit.angle);ctx.scale(fit.radius/fit.a,fit.radius/fit.b)
   ctx.rotate(-fit.angle);ctx.translate(-x,-y)
  }
  ctx.drawImage(src,0,0);ctx.restore()
  if(!fit)return
  ctx.strokeStyle='#55edc8';ctx.lineWidth=1.5;ctx.beginPath()
  ctx.ellipse(...fit.center,on?fit.radius:fit.a,on?fit.radius:fit.b,fit.angle,0,2*Math.PI);ctx.stroke()
  ctx.fillStyle='#ffcb6b'
  for(const p of fit.used){
   const [x,y]=on?R.correct(p,fit):p
   ctx.beginPath();ctx.arc(x,y,1.3,0,2*Math.PI);ctx.fill()
  }
 }
 function render(){
  corrected.disabled=download.disabled=!fit
  status.dataset.state=fit?'fit':'unresolved'
  status.textContent=fit?T('Эллипс подогнан|Ellipse fitted|已拟合椭圆')+' · '+fit.used.length+'/'+fit.total:
   T('Мало точек или недостаточно углового охвата. Проверьте центр и область поиска.|Too few points or insufficient angular coverage. Check the center and search region.|点数或角度覆盖不足。请检查中心和搜索区域。')
  const label=T('Радиальный RMS до и после, пикс.|Radial RMS before and after, px|校正前后径向均方根，像素')
  const rms=m=>m.before.toFixed(3)+' → '+m.after.toFixed(3)
  $('#ringStats').innerHTML=fit?'<p><strong>'+T('Эллиптичность|Ellipticity|椭圆畸变')+' · '+fit.distortion.toFixed(2)+' %</strong></p>'+
   '<p>a × b · '+fit.a.toFixed(2)+' × '+fit.b.toFixed(2)+' px<br>α · '+(fit.angle*180/Math.PI).toFixed(1)+'°</p>'+
   '<p>'+T('Центр|Center|中心')+' · '+fit.center.map(v=>v.toFixed(2)).join(', ')+'</p>'+
   '<p>'+label+'<br>'+rms(fit)+'</p>'+
   (holdout.length>=12&&R.spans(holdout,fit.center,$('#ringFixed').checked)?'<p>'+T('Второе кольцо|Second ring|第二衍射环')+' · '+holdout.length+'<br>'+rms(R.spread(holdout,fit))+'</p>':''):''
  plot()
 }
 function analyze(){
  if(!data)return
  const center=[val('ringX'),val('ringY')],band=val('ringBand'),radius=val('ringRadius')
  const dark=$('#ringDark').checked,fixed=$('#ringFixed').checked
  const points=center.every(Number.isFinite)&&band<=200?R.trace(data,center,radius,band,dark):[]
  fit=R.fit(points,center,fixed)
  holdout=fit&&Math.abs(val('ringCheck')-radius)>2*band?R.trace(data,fit.center,val('ringCheck'),band,dark):[]
  render()
 }
 async function load(url,name,params){
  const id=++loadId,im=new Image()
  try{
   im.src=url;await im.decode()
   if(id!==loadId||!canvas.isConnected)return
   const down=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight))
   src.width=Math.round(im.naturalWidth*down)||1;src.height=Math.round(im.naturalHeight*down)||1
   source.drawImage(im,0,0,src.width,src.height)
   data=source.getImageData(0,0,src.width,src.height)
   const r=Math.min(src.width,src.height)/4
   const e=params||{center:[src.width/2,src.height/2],radius:r,band:Math.max(4,r*.08),check:'',dark:false,fixed:false}
   for(const [key,value] of Object.entries({X:e.center[0],Y:e.center[1],Radius:e.radius,Band:e.band,Check:e.check}))$('#ring'+key).value=value
   $('#ringDark').checked=e.dark;$('#ringFixed').checked=e.fixed;corrected.checked=false
   $('#ringSource').textContent=name
   analyze()
  }catch{
   if(id===loadId&&canvas.isConnected){
    data=null;fit=null;holdout=[];render();ctx.clearRect(0,0,canvas.width,canvas.height)
    status.textContent=T('Изображение не прочитано.|Could not read the image.|无法读取图像。')
   }
  }
 }
 function example(){
  const e=RingData[$('#ringExample').value]
  $('#ringFile').value='';load(e.image,e.source,e)
 }
 $('#ringReset').onclick=$('#ringExample').onchange=example
 $('#ringFit').onclick=analyze;corrected.onchange=plot
 $('#ringFile').onchange=async()=>{
  const file=$('#ringFile').files[0]
  if(!file)return
  const url=URL.createObjectURL(file)
  try{await load(url,file.name)}finally{URL.revokeObjectURL(url)}
 }
 for(const id of ['ringX','ringY','ringRadius','ringBand','ringCheck','ringDark','ringFixed'])$('#'+id).oninput=()=>{
  fit=null;holdout=[];corrected.checked=false;render()
 }
 canvas.onclick=e=>{
  if(!data||corrected.checked)return
  const rect=canvas.getBoundingClientRect()
  $('#ringX').value=((e.clientX-rect.left)*canvas.width/rect.width).toFixed(2)
  $('#ringY').value=((e.clientY-rect.top)*canvas.height/rect.height).toFixed(2)
  analyze()
 }
 download.onclick=()=>{
  const header='ring,x_px,y_px,corrected_x_px,corrected_y_px,cx_px,cy_px,a_px,b_px,angle_deg,ellipticity_percent'
  const rows=[...fit.used.map(p=>['fit',p]),...holdout.map(p=>['check',p])].map(([label,p])=>
   [label,...p,...R.correct(p,fit),...fit.center,fit.a,fit.b,fit.angle*180/Math.PI,fit.distortion].join(','))
  const url=URL.createObjectURL(new Blob([[header,...rows].join('\n')+'\n'],{type:'text/csv'}))
  const link=document.createElement('a');link.href=url;link.download='tem-ring-correction.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 example()
}
