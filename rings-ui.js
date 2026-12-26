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
  btn('ringAuto','Автокоррекция по кольцам|Auto-correct from rings|根据衍射环自动校正')+
  btn('ringFit','Подогнать эллипс|Fit ellipse|拟合椭圆')
 view.innerHTML='<p id="ringSource"></p><canvas id="ringPlot" role="img"></canvas>'+
  checkbox('ringCorrected','Показать коррекцию|Show correction|显示校正')+btn('ringCsv','↓ CSV')+
  btn('ringPng','Сохранить PNG|Save corrected PNG|保存校正后的 PNG')+
  btn('ringProfile','Сохранить профиль|Save calibration profile|保存校正配置')
 right.innerHTML=heading('Результат|Result|结果')+'<p id="ringStatus" role="status"></p><div id="ringStats"></div>'+
  '<p>'+T('Укажите центр щелчком по изображению или по координатам. Для обрезанного кольца фиксируйте известный центр. Второе кольцо можно использовать для проверки той же коррекции.|Set the center by clicking the image or entering coordinates. Use a known fixed center for a cropped ring. A second ring can check the same correction.|点击图像或输入坐标设定中心。对于裁切的衍射环，使用已知固定中心。可用第二个环验证同一校正。')+'</p>'+
  '<p>'+T('Для калибровки прибора используйте материал с круглыми кольцами.|Use a material with circular rings to calibrate the instrument.|仪器标定应使用具有圆形衍射环的材料。')+'</p>'
 const canvas=$('#ringPlot'),ctx=canvas.getContext('2d'),src=document.createElement('canvas'),source=src.getContext('2d',{willReadFrequently:true})
 canvas.setAttribute('aria-label',T('Кольцо и подогнанный эллипс|Ring and fitted ellipse|衍射环及拟合椭圆'))
 const status=$('#ringStatus'),corrected=$('#ringCorrected'),download=$('#ringCsv')
 const saveProject=projectCapture(download.parentElement,'ringProject',()=>{
  if(!fit)return
  const {columns,rows}=snapshot()
  return {method:'rings',source:$('#ringSource').textContent.slice(0,256),columns:[...columns,'working_px_per_original_px'],rows:rows.map(row=>[...row,workingScale])}
 },()=>originalFile)
 const val=id=>$('#'+id).valueAsNumber
 let data=null,fit=null,holdout=[],automatic=null,loadId=0,original,originalFile,workingScale=1
 function plot(){
  if(!data)return
  canvas.width=src.width;canvas.height=src.height
  const on=corrected.checked&&fit
  if(on)TEMAzimuth.draw(ctx,src,fit)
  else ctx.drawImage(src,0,0)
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
  corrected.disabled=download.disabled=saveProject.disabled=$('#ringPng').disabled=!fit
  $('#ringProfile').disabled=automatic?.status!=='corrected'
  $('#ringAuto').disabled=!data
  status.dataset.state=fit?'fit':'unresolved'
  status.dataset.calibration=automatic?.status||'manual'
  status.textContent=automatic?.status==='corrected'?
   T('Автопоправка подтверждена другими кольцами|Automatic correction confirmed on other rings|其他衍射环已验证自动校正'):
   automatic?.status==='insufficient'?
    T('Для автопоправки нужно согласие двух колец. Можно задать область вручную.|Automatic correction needs two agreeing rings. You can set a region manually.|自动校正需要两个形状一致的衍射环。也可手动指定区域。'):
   fit?T('Эллипс подогнан|Ellipse fitted|已拟合椭圆')+' · '+fit.used.length+'/'+fit.total:
   T('Мало точек или недостаточно углового охвата. Проверьте центр и область поиска.|Too few points or insufficient angular coverage. Check the center and search region.|点数或角度覆盖不足。请检查中心和搜索区域。')
  const label=T('Радиальный RMS до и после, пикс.|Radial RMS before and after, px|校正前后径向均方根，像素')
  const rms=m=>m.before.toFixed(3)+' → '+m.after.toFixed(3)
  $('#ringStats').innerHTML=fit?'<p><strong>'+T('Эллиптичность|Ellipticity|椭圆畸变')+' · '+fit.distortion.toFixed(2)+' %</strong></p>'+
   '<p>a × b · '+fit.a.toFixed(2)+' × '+fit.b.toFixed(2)+' px<br>α · '+(fit.angle*180/Math.PI).toFixed(1)+'°</p>'+
   '<p>'+T('Центр|Center|中心')+' · '+fit.center.map(v=>v.toFixed(2)).join(', ')+'</p>'+
   '<p>'+label+'<br>'+rms(fit)+'</p>'+
   (automatic?.status==='corrected'?automatic.independent.map(ring=>'<p>'+T('Контрольное кольцо|Check ring|验证环')+' · '+
    ring.radius.toFixed(1)+' px<br>'+rms(ring)+'</p>').join(''):
    holdout.length>=12&&R.spans(holdout,fit.center,$('#ringFixed').checked)?'<p>'+T('Второе кольцо|Second ring|第二衍射环')+' · '+holdout.length+'<br>'+rms(R.spread(holdout,fit))+'</p>':''):''
  plot()
 }
 function analyze(){
  if(!data)return
  automatic=null
  const center=[val('ringX'),val('ringY')],band=val('ringBand'),radius=val('ringRadius')
  const dark=$('#ringDark').checked,fixed=$('#ringFixed').checked
  const points=center.every(Number.isFinite)&&band<=200?R.trace(data,center,radius,band,dark):[]
  fit=R.fit(points,center,fixed)
  holdout=fit&&Math.abs(val('ringCheck')-radius)>2*band?R.trace(data,fit.center,val('ringCheck'),band,dark):[]
  render()
 }
 function analyzeAutomatically(){
  if(!data)return
  automatic=TEMAzimuth.assess(data)
  fit=automatic.fit||null
  holdout=automatic.independent?.[0]?.points||[]
  corrected.checked=!!fit
  if(fit){
   for(const [key,value] of Object.entries({X:fit.center[0],Y:fit.center[1],Radius:fit.radius,Band:fit.band,Check:automatic.independent[0].radius}))
    $('#ring'+key).value=value.toFixed(3)
   $('#ringDark').checked=automatic.dark
   $('#ringFixed').checked=false
  }
  render()
 }
 async function load(url,name,params,file=null){
  const id=++loadId,im=new Image()
  try{
   im.src=url;await im.decode()
   if(id!==loadId||!canvas.isConnected)return
   original=im;originalFile=file
   const down=workingScale=Math.min(1,1024/Math.max(im.naturalWidth,im.naturalHeight))
   src.width=Math.round(im.naturalWidth*down)||1;src.height=Math.round(im.naturalHeight*down)||1
   source.drawImage(im,0,0,im.naturalWidth*down,im.naturalHeight*down)
   data=source.getImageData(0,0,src.width,src.height)
   const r=Math.min(src.width,src.height)/4
   const e=params||{center:[src.width/2,src.height/2],radius:r,band:Math.max(4,r*.08),check:'',dark:false,fixed:false}
   for(const [key,value] of Object.entries({X:e.center[0],Y:e.center[1],Radius:e.radius,Band:e.band,Check:e.check}))$('#ring'+key).value=value
   $('#ringDark').checked=e.dark;$('#ringFixed').checked=e.fixed;corrected.checked=false
   $('#ringSource').textContent=name
   if(params)analyze()
   else analyzeAutomatically()
  }catch{
   if(id===loadId&&canvas.isConnected){
    data=fit=automatic=original=originalFile=null;holdout=[];render();ctx.clearRect(0,0,canvas.width,canvas.height)
    status.textContent=T('Изображение не прочитано.|Could not read the image.|无法读取图像。')
   }
  }
 }
 function example(){
  const e=RingData[$('#ringExample').value]
  $('#ringFile').value='';load(e.image,e.source,e)
 }
 $('#ringReset').onclick=$('#ringExample').onchange=example
 $('#ringFit').onclick=analyze;$('#ringAuto').onclick=analyzeAutomatically;corrected.onchange=plot
 $('#ringFile').onchange=async()=>{
  const file=$('#ringFile').files[0]
  if(!file)return
  const url=URL.createObjectURL(file)
  try{await load(url,file.name,null,file)}finally{URL.revokeObjectURL(url)}
 }
 for(const id of ['ringX','ringY','ringRadius','ringBand','ringCheck','ringDark','ringFixed'])$('#'+id).oninput=()=>{
  fit=automatic=null;holdout=[];corrected.checked=false;render()
 }
 canvas.onclick=e=>{
  if(!data||corrected.checked)return
  const rect=canvas.getBoundingClientRect()
  $('#ringX').value=((e.clientX-rect.left)*canvas.width/rect.width).toFixed(2)
  $('#ringY').value=((e.clientY-rect.top)*canvas.height/rect.height).toFixed(2)
  analyze()
 }
 function snapshot(){
  const header='ring,x_px,y_px,corrected_x_px,corrected_y_px,cx_px,cy_px,a_px,b_px,angle_deg,ellipticity_percent'
  const checked=automatic?.independent?.flatMap((ring,i)=>ring.points.map(p=>['check'+(i+1),p]))||holdout.map(p=>['check',p])
  const rows=[...fit.used.map(p=>['fit',p]),...checked].map(([label,p])=>
   [label,...p,...R.correct(p,fit),...fit.center,fit.a,fit.b,fit.angle*180/Math.PI,fit.distortion])
  return {columns:header.split(','),rows}
 }
 download.onclick=()=>{
  const {columns,rows}=snapshot(),header=columns.join(',')
  save(new Blob([[header,...rows.map(row=>row.join(','))].join('\n')+'\n'],{type:'text/csv'}),'tem-ring-correction.csv')
 }
 function save(blob,name){
  if(!blob)return
  const url=URL.createObjectURL(blob)
  const link=document.createElement('a');link.href=url;link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 $('#ringPng').onclick=()=>{
  if(!fit||!original)return
  const fullFit={...fit,center:fit.center.map(value=>value/workingScale)}
  TEMAzimuth.correctedCanvas(original,fullFit).toBlob(blob=>save(blob,'TEM-corrected.png'),'image/png')
 }
 $('#ringProfile').onclick=()=>{
  if(automatic?.status!=='corrected')return
  const model=TEMAzimuth.profile(fit,original.naturalWidth,original.naturalHeight)
  save(new Blob([JSON.stringify(model,null,2)+'\n'],{type:'application/json'}),'TEM-azimuth.json')
 }
 example()
}
