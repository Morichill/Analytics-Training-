function measureUI(){
 const T=t,M=Measure
 const button=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const heading=T('Анализ изображений|Image analysis|图像分析')
 $('.toolbar').textContent=heading
 left.innerHTML='<h2>'+T('Изображения|Images|图像')+'</h2>'+
 '<label class="stacked">'+T('Открыть серию изображений|Open image sequence|打开图像序列')+'<input id="imFiles" type="file" accept=".png,.jpg,.jpeg,.webp,.bmp" multiple></label>'+
 button('imDemo','Учебный стек|Practice stack|练习图像栈')+
 '<label class="stacked">'+T('Срез Z|Z slice|Z 切片')+' <output id="imZLabel"></output><input id="imZ" type="range" min="1" value="1"></label>'+
 '<h2>'+T('Отрезок или прямоугольник|Line or rectangle|线段或矩形')+'</h2>'+
 '<div class="row">'+['x1','y1','x2','y2'].map(k=>'<label class="stacked">'+k+'<input id="im'+k+'" type="number" step="1" min="0"></label>').join('')+'</div>'+
 '<label>'+T('Режим|Mode|模式')+'<select id="imMode"><option value="line">'+T('Отрезок|Line|线段')+'</option><option value="roi">'+T('Область ROI|ROI|感兴趣区域')+'</option></select></label>'+
 '<label class="stacked">'+T('Известная длина отрезка|Known line length|已知线段长度')+'<input id="imKnown" type="number" min="0" step="any" value="50"></label>'+
 '<label>'+T('Единицы|Units|单位')+'<select id="imUnits"><option>nm</option><option>µm</option><option>mm</option></select></label>'+
 button('imCalibrate','Задать масштаб|Set scale|设置标尺')+button('imClearScale','Вернуть пиксели|Reset to pixels|恢复像素')
 right.innerHTML='<h2>'+T('Порог и частицы|Threshold and particles|阈值与颗粒')+'</h2>'+
 '<label>'+T('Порог яркости (0–255)|Gray threshold (0–255)|灰度阈值 (0–255)')+'<input id="imThreshold" type="number" min="0" max="255" value="160"></label>'+
 '<label>'+T('Мин. площадь (px²)|Min. area (px²)|最小面积 (px²)')+'<input id="imMin" type="number" min="1" value="10"></label>'+
 '<label>'+T('Тёмные частицы|Dark particles|暗色颗粒')+'<input id="imDark" type="checkbox"></label>'+
 button('imAnalyze','Найти частицы|Find particles|查找颗粒')+button('imClearMask','Скрыть маску|Hide mask|隐藏掩膜')+
 '<h2>'+T('Области ROI|Regions of interest|感兴趣区域')+'</h2><label class="stacked">'+T('Имя области|Region name|区域名称')+'<input id="imName" maxlength="80"></label>'+
 button('imAdd','Сохранить область текущего среза|Store region on this slice|保存当前切片的区域')+
 '<label class="stacked">'+T('Сохранённые области|Saved regions|已保存区域')+'<select id="imRegions" size="4"></select></label>'+
 button('imRecall','Перейти к области|Show region|转到区域')+button('imRemove','Убрать область|Remove region|移除区域')+
 button('imSave','↓ JSON · ROI')+'<label class="stacked">'+T('Загрузить области ROI|Load regions|加载区域')+'<input type="file" id="imLoad" accept=".json"></label>'
 view.innerHTML='<p>'+T('Выберите два пикселя на снимке или введите их координаты. Автономный учебный стек содержит пять синтетических срезов. Для калибровки нужен отрезок с известной физической длиной.|Pick two pixels in the image or enter their coordinates. The offline practice stack has five synthetic slices. Use a segment of known physical length for calibration.|在图像上选两个像素，或输入坐标。离线练习图像栈含五张合成切片。校准时使用物理长度已知的线段。')+'</p>'+
 '<canvas id="imCanvas" aria-label="'+heading+'"></canvas><p id="imMessage" role="status"></p><p id="imDetails"></p>'+
 '<h3>'+T('Профиль яркости|Intensity profile|灰度剖面')+'</h3><canvas id="imProfile" width="720" height="180"></canvas>'+
 '<div class="row">'+button('imExport','↓ CSV')+'</div>'+
 '<p>'+T('Яркость RGB взвешивается по каналам. Профиль интерполируется между центрами пикселей. Частицы объединяются по четырём соседям и могут касаться края кадра. Масштаб применяется ко всем срезам.|RGB is converted to weighted grayscale. The profile interpolates between pixel centers. Particles use four-neighbor connectivity and may touch the image boundary. Calibration applies to all slices.|RGB 按通道加权转换为灰度。剖面在像素中心之间插值。颗粒按四邻域连接，可能接触图像边缘。校准应用于所有切片。')+'</p>'
 const canvas=$('#imCanvas'),ctx=canvas.getContext('2d')
 const profileCanvas=$('#imProfile'),profileCtx=profileCanvas.getContext('2d')
 const message=$('#imMessage'),slider=$('#imZ'),list=$('#imRegions')
 const fields=['x1','y1','x2','y2'].map(k=>$('#im'+k))
 let stack=[],z=0,w=0,h=0,frame,gray,paths=[],scale={factor:1,units:'px'},result=null
 let coords=[0,0,0,0],nextPoint=0,loading=0,roiLoading=0,particleParams=null
 const project=projectCapture($('#imExport').parentElement,'imProject',()=>{
  const frames=[...new Set([z,...paths.map(r=>r.z)])]
  const grays=new Map(frames.map(i=>[i,i===z?gray:M.gray(stack[i].data.data)]))
  const params={w,h,slice:z,name:stack[z].name.slice(0,240),coords,scale,frames,rois:paths,particles:particleParams}
  const input=new File([...grays.values()],'measurement-grayscale.u8',{type:'application/octet-stream'})
  return ProjectAnalysis.capture('measure',params.name,params,ProjectAnalysis.measure(params,grays,result),input)
 },()=>stack[z]?.file)
 project.disabled=false
 const status=s=>{message.textContent=s}
 const errors={
  load:'Выберите PNG, JPEG, WebP или BMP одинакового размера. Лимит 8 Мп на кадр и 32 Мп на стек.|Use equal-size PNG, JPEG, WebP or BMP images. Limit 8 MP per frame and 32 MP per stack.|请选择尺寸相同的 PNG、JPEG、WebP 或 BMP。单帧上限 800 万像素，图像栈上限 3200 万像素。',
  roi:'Файл ROI должен соответствовать размерам и числу срезов текущего стека.|The ROI file must match this stack’s dimensions and slice count.|区域文件须与当前图像栈的尺寸和切片数一致。',
  calibration:'Задайте ненулевой отрезок и положительную известную длину.|Choose a nonzero line and a positive known length.|请选择长度非零的线段，并输入正的已知长度。',
  threshold:'Введите целый порог 0–255 и минимальную площадь от одного пикселя.|Enter an integer threshold from 0 to 255 and a minimum area of at least one pixel.|请输入 0–255 的整数阈值，最小面积至少为一个像素。'
 }
 function uploadText(s){return T(errors[s])}
 function regions(selected=-1){
  list.replaceChildren(...paths.map(({name,z},i)=>new Option((z+1)+' · '+name,i)))
  list.selectedIndex=selected
  for(const s of ['#imRecall','#imRemove','#imSave'])$(s).disabled=!paths.length
 }
 function showSlice(){
  frame=stack[z].data
  gray=M.gray(frame.data)
  result=null;particleParams=null
  slider.value=z+1
  $('#imZLabel').value=(z+1)+' / '+stack.length+' · '+stack[z].name
  status('')
  redraw()
 }
 function loadStack(images){
  stack=images
  z=0;w=images[0].data.width;h=images[0].data.height
  canvas.width=w;canvas.height=h
  slider.max=images.length
  slider.disabled=images.length===1
  scale={factor:1,units:'px'}
  paths=[]
  nextPoint=0
  coords=[Math.floor(w*.12),Math.floor(h*.55),Math.floor(w*.82),Math.floor(h*.55)]
  fields.forEach((f,i)=>{f.max=(i%2?h:w)-1})
  regions()
  showSlice()
 }
 function demo(){
  loading++;roiLoading++
  const title=T('Срез|Slice|切片')
  loadStack(Array.from({length:5},(_,z)=>{
   const data=new ImageData(320,220)
   for(let y=0;y<data.height;y++)for(let x=0;x<data.width;x++){
    let v=15+Math.floor(x/4)
    if((x-92)**2+(y-120)**2<=(12+z*2)**2)v=180
    if((x-213)**2+(y-120)**2<=(23-z*2)**2)v=235
    data.data.set([v,v,v,255],4*(y*320+x))
   }
   return {name:title+' '+(z+1),data}
  }))
 }
 function validPoints(){
  return fields.every((f,i)=>f.value!==''&&Number.isInteger(+f.value)&&+f.value>=0&&+f.value<(i%2?h:w))
 }
 function plot(rows){
  const c=profileCtx,W=profileCanvas.width,H=profileCanvas.height
  c.fillStyle='#102239';c.fillRect(0,0,W,H)
  c.fillStyle='#d5e8ff';c.font='15px sans-serif'
  c.fillText('255',8,20);c.fillText('0',20,H-29)
  c.fillText((rows.at(-1)[0]*scale.factor).toPrecision(4)+' '+scale.units,W-115,H-6)
  c.strokeStyle='#456184';c.beginPath();c.moveTo(40,15);c.lineTo(40,H-30);c.lineTo(W-20,H-30);c.stroke()
  c.strokeStyle='#8fe6fb';c.lineWidth=2;c.beginPath()
  rows.forEach(([distance,value])=>c.lineTo(40+distance/(rows.at(-1)[0]||1)*(W-60),H-30-value*(H-45)/255))
  c.stroke();c.lineWidth=1
 }
 function redraw(){
  if(result){
   const pixels=new Uint8ClampedArray(frame.data)
   result.mask.forEach((v,i)=>{
    if(v!==3)return
    pixels[4*i]=pixels[4*i]*.53+117.5
    pixels[4*i+1]=pixels[4*i+1]*.53+28.2
    pixels[4*i+2]=pixels[4*i+2]*.53+43.2
   })
   ctx.putImageData(new ImageData(pixels,w,h),0,0)
  }else ctx.putImageData(frame,0,0)
  const [x1,y1,x2,y2]=coords,region=$('#imMode').value==='roi'
  ctx.strokeStyle='#59edff';ctx.fillStyle='#59edff';ctx.lineWidth=Math.max(1,w/600)
  if(region){
   const [l,t,r,b]=M.bounds(coords)
   ctx.strokeRect(l,t,r-l+1,b-t+1)
  }else{
   ctx.beginPath();ctx.moveTo(x1+.5,y1+.5);ctx.lineTo(x2+.5,y2+.5);ctx.stroke()
  }
  for(const [x,y] of [[x1,y1],[x2,y2]]){
   ctx.beginPath();ctx.arc(x+.5,y+.5,Math.max(1.5,w/250),0,Math.PI*2);ctx.fill()
  }
  fields.forEach((f,i)=>{f.value=coords[i]})
  const stats=M.region(gray,w,coords)
  const text=region?T('Площадь ROI|ROI area|区域面积')+' '+(stats.pixels*scale.factor**2).toPrecision(5)+' '+scale.units+'² · '+T('Средняя яркость|Mean intensity|平均灰度')+' '+stats.mean.toFixed(2):
   T('Длина|Length|长度')+' '+(M.length(coords)*scale.factor).toPrecision(5)+' '+scale.units
  $('#imDetails').textContent=text+(result?' · '+T('Частиц|Particles|颗粒数')+' '+result.rows.length:'')
  plot(M.profile(gray,w,h,coords))
 }
 function download(name,text,type){
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a')
  a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 demo()
 $('#imDemo').onclick=demo
 slider.oninput=()=>{z=+slider.value-1;showSlice()}
 $('#imFiles').onchange=async e=>{
  const token=++loading
  const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
  e.target.value=''
  if(!files.length)return
  try{
   if(files.length>128)throw Error('stack')
   const images=[]
   for(const file of files){
    const bitmap=await createImageBitmap(file)
    try{
     if(token!==loading||!canvas.isConnected)return
     if(bitmap.width*bitmap.height>8e6||bitmap.width*bitmap.height*files.length>32e6||
       (images.length&&(bitmap.width!==images[0].data.width||bitmap.height!==images[0].data.height)))throw Error('stack')
     const scratch=document.createElement('canvas')
     scratch.width=bitmap.width;scratch.height=bitmap.height
     const c=scratch.getContext('2d',{willReadFrequently:true})
     c.fillStyle='#000';c.fillRect(0,0,bitmap.width,bitmap.height)
     c.drawImage(bitmap,0,0)
     images.push({name:file.name,file,data:c.getImageData(0,0,bitmap.width,bitmap.height)})
    }finally{bitmap.close()}
   }
   if(token===loading&&canvas.isConnected){roiLoading++;loadStack(images)}
  }catch{if(token===loading&&canvas.isConnected)status(uploadText('load'))}
 }
 canvas.onclick=e=>{
  const rect=canvas.getBoundingClientRect()
  coords[nextPoint*2]=Math.max(0,Math.min(w-1,Math.floor((e.clientX-rect.left)*w/rect.width)))
  coords[nextPoint*2+1]=Math.max(0,Math.min(h-1,Math.floor((e.clientY-rect.top)*h/rect.height)))
  nextPoint=1-nextPoint
  redraw()
 }
 for(const field of fields)field.onchange=()=>{
  if(validPoints()){coords=fields.map(f=>+f.value);redraw()}
  else{fields.forEach((f,i)=>{f.value=coords[i]});status(T('Координаты должны лежать в пределах кадра.|Coordinates must be within the frame.|坐标须位于图像范围内。'))}
 }
 $('#imMode').onchange=redraw
 $('#imCalibrate').onclick=()=>{
  const length=M.length(coords),known=+$('#imKnown').value
  if(!Number.isFinite(known)||known<=0||!length||known/length>1e12)return status(uploadText('calibration'))
  scale={factor:known/length,units:$('#imUnits').value};status('');redraw()
 }
 $('#imClearScale').onclick=()=>{scale={factor:1,units:'px'};status('');redraw()}
 $('#imAnalyze').onclick=()=>{
  const threshold=+$('#imThreshold').value,min=+$('#imMin').value
  if($('#imThreshold').value===''||!Number.isInteger(threshold)||threshold<0||threshold>255||!Number.isInteger(min)||min<1)return status(uploadText('threshold'))
  particleParams={threshold,min,dark:$('#imDark').checked}
  result=M.particles(gray,w,h,threshold,min,particleParams.dark)
  status('');redraw()
 }
 $('#imClearMask').onclick=()=>{result=null;particleParams=null;redraw()}
 $('#imAdd').onclick=()=>{
  if(paths.length>=500)return status('ROI ≤ 500')
  const name=$('#imName').value.trim()||'ROI '+(paths.length+1)
  paths.push({name,z,points:coords.slice()})
  $('#imMode').value='roi';regions(paths.length-1);redraw()
 }
 $('#imRecall').onclick=()=>{
  const roi=paths[list.selectedIndex]
  if(!roi)return
  z=roi.z;coords=roi.points.slice();$('#imMode').value='roi';showSlice()
 }
 $('#imRemove').onclick=()=>{
  if(list.selectedIndex<0)return
  paths.splice(list.selectedIndex,1);regions()
 }
 $('#imSave').onclick=()=>download('image-regions.json',JSON.stringify({version:1,width:w,height:h,slices:stack.length,scale,regions:paths,slice:z},null,2),'application/json')
 $('#imLoad').onchange=async e=>{
  const token=++roiLoading,file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
   if(file.size>500000)throw Error('session')
   const contents=JSON.parse(await file.text())
   if(token!==roiLoading||!canvas.isConnected)return
   const data=M.session(contents,w,h,stack.length)
   paths=data.regions;scale=data.scale;z=data.slice;regions(paths.findIndex(roi=>roi.z===z));showSlice()
  }catch{if(token===roiLoading&&canvas.isConnected)status(uploadText('roi'))}
 }
 $('#imExport').onclick=()=>{
  const rows=[['kind','slice','name','x1_px','y1_px','x2_px','y2_px','distance','area','value','units']]
  for(const [distance,intensity] of M.profile(gray,w,h,coords))
   rows.push(['profile',z+1,stack[z].name,...coords,distance*scale.factor,'',intensity,scale.units])
  for(const r of result?.rows??[])
   rows.push(['particle',z+1,stack[z].name,r.x,r.y,'','','',r.pixels*scale.factor**2,r.mean,scale.units])
  for(const r of paths){
   const source=r.z===z?gray:M.gray(stack[r.z].data.data),s=M.region(source,w,r.points)
   rows.push(['roi',r.z+1,r.name,...r.points,'',s.pixels*scale.factor**2,s.mean,scale.units])
  }
  download('image-measurements.csv',M.csv(rows),'text/csv;charset=utf-8')
 }
}
