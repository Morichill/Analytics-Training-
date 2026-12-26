function petroUI(){
 const P=Petro,T=t
 const head=T('Петрография|Petrography|岩相学')
 const button=(id,label)=>'<button type="button" id="'+id+'">'+T(label)+'</button>'
 const pose=(id,label,max,value,step=1)=>'<label class="stacked" for="'+id+'">'+T(label)+' <output id="'+id+'Value"></output><input id="'+id+'" type="range" min="0" max="'+max+'" step="'+step+'" value="'+value+'"></label>'
 const labels={
  light:'Оба поля|Both fields|双视野',ppl:'Плоскополяризованный свет|Plane-polarized light|单偏光',xpl:'Скрещенные поляризаторы|Crossed polars|正交偏光'
 }
 $('.toolbar').textContent=head+' · UTSC27 / 1'
 left.innerHTML='<h2>'+T('Столик|Stage|载物台')+'</h2>'+
 pose('ptAngle','Поворот, шаг 10°|Rotation, 10° steps|旋转，步进 10°',350,0,10)+
 '<label class="stacked">'+T('Освещение|Illumination|照明')+'<select id="ptLight">'+Object.entries(labels).map(([v,s])=>'<option value="'+v+'">'+T(s)+'</option>').join('')+'</select></label>'+
 '<label class="stacked">'+T('Цифровое увеличение|Digital zoom|数字缩放')+'<select id="ptZoom"><option>1</option><option>2</option><option>4</option><option>8</option></select></label>'+
 pose('ptX','Центр X (µm)|Center X (µm)|中心 X (µm)',P.width,2500)+
 pose('ptY','Центр Y (µm)|Center Y (µm)|中心 Y (µm)',P.width,2500)+
 button('ptReset','Сбросить вид|Reset view|重置视图')+
 '<h2>'+T('Расстояние|Distance|距离')+'</h2>'+
 '<label class="stacked">'+T('Действие при щелчке|Click action|点击操作')+'<select id="ptPick"><option value="A">'+T('Установить точку A|Set point A|设置 A 点')+'</option><option value="B">'+T('Установить точку B|Set point B|设置 B 点')+'</option><option value="center">'+T('Переместить центр|Recenter|移动中心')+'</option></select></label>'+
 ['A','B'].map(k=>'<div class="row">'+['X','Y'].map((axis,i)=>'<label class="stacked">'+k+' '+axis+' (µm)<input id="pt'+k+axis+'" type="number" min="0" max="'+P.width+'" step="any" value="'+(i?2500:k==='A'?2000:3000)+'"></label>').join('')+'</div>').join('')+
 '<output id="ptDistance" aria-live="polite"></output>'
 view.innerHTML='<div class="petroFields">'+['ppl','xpl'].map(mode=>'<figure id="pt'+mode+'"><figcaption>'+mode.toUpperCase()+' · '+T(labels[mode])+'</figcaption><canvas id="pt'+mode+'Canvas" width="'+P.side+'" height="'+P.side+'" aria-label="'+T(labels[mode])+'"></canvas></figure>').join('')+'</div>'+
 '<p id="ptStatus" role="status"></p><p>'+T('Оба поля показывают один участок шлифа при одном угле столика. Щёлкните для выбора точки или введите координаты. Масштабная линейка относится к шлифу.|Both views show the same thin-section field at one stage angle. Click to place a point or enter its coordinates. The scale bar applies to the thin section.|两个视野显示载物台同一角度下薄片的同一区域。单击选点，或输入坐标。比例尺适用于薄片。')+'</p>'+
 '<h2>'+T('Ручной образец UTSC27|Hand specimen UTSC27|UTSC27 手标本')+'</h2>'+
 '<div class="row">'+[0,1,2,3].map(i=>button('ptHand'+i,T('Вид|View|视图')+' '+(i+1))).join('')+'</div>'+
 '<img id="ptMacro" src="petro-data/hand0.jpg" alt="'+T('Ручной образец UTSC27|Hand specimen UTSC27|UTSC27 手标本')+'">'+
 '<p>'+T('На фотографиях сопоставлен один образец. Точное положение микроскопического поля на ручном образце неизвестно.|The photographs are linked by specimen. The exact location of the microscopic field on the hand specimen is unknown.|照片通过标本编号对应。显微视野在手标本上的确切位置未知。')+'</p>'
 right.innerHTML='<h2>'+T('Метки на шлифе|Thin-section markers|薄片标记')+'</h2>'+
 '<label class="stacked">'+T('Имя метки|Marker name|标记名称')+'<input id="ptName" maxlength="60"></label>'+
 button('ptStore','Сохранить точку A|Save point A|保存 A 点')+
 '<label class="stacked">'+T('Сохранённые метки|Saved markers|已保存标记')+'<select id="ptMarks" size="5"></select></label>'+
 button('ptRecall','Открыть метку|Go to marker|转到标记')+button('ptDelete','Удалить метку|Remove marker|删除标记')+button('ptExport','↓ CSV')+
 '<p>'+T('Метка относится к одному углу съёмки. При открытии восстанавливаются угол и центр. Метки сохраняются в локальном профиле приложения.|A marker belongs to one captured angle. Opening it restores the angle and center. Markers are stored in the local app profile.|标记对应一个拍摄角度。打开时恢复角度与中心。标记保存在应用的本地配置中。')+'</p>'+
 '<p>Virtual Petrography Lab · University of Toronto Scarborough<br>CC BY 4.0 · <a href="petro-data/manifest.json" target="_blank">'+T('Источники снимков|Image sources|图像来源')+'</a></p>'
 const canvases=['ppl','xpl'].map(mode=>$('#pt'+mode+'Canvas'))
 const status=$('#ptStatus'),list=$('#ptMarks')
 const savedKey='studio.petro.UTSC27.1'
 const original=()=>({A:[2000,2500],B:[3000,2500]})
 let props=original(),frames=null,index=0,pending=0,marks=[]
 const project=projectCapture($('#ptExport').parentElement,'ptProject',()=>{
  const params={a:props.A,b:props.B,frame:index,marks}
  return ProjectAnalysis.capture('petro','UTSC27 / 1',params,ProjectAnalysis.petro(params))
 })
 project.disabled=false
 try{marks=P.readMarks(JSON.parse(localStorage.getItem(savedKey)))}catch{}
 const camera=()=>({x:+$('#ptX').value,y:+$('#ptY').value,zoom:+$('#ptZoom').value})
 function fields(){
  for(const name of ['X','Y'])$('#pt'+name+'Value').value=$('#pt'+name).value
  for(const k of ['A','B'])for(const [i,name] of ['X','Y'].entries())$('#pt'+k+name).value=Math.round(props[k][i]*100)/100
  $('#ptDistance').value='AB = '+P.distance(props.A,props.B).toFixed(2)+' µm'
 }
 function labelsForMarks(selected=-1){
  list.replaceChildren(...marks.map((m,i)=>new Option(m.name+' · '+m.frame*10+'°',i)))
  list.selectedIndex=selected
  $('#ptExport').disabled=!marks.length
  for(const id of ['ptRecall','ptDelete'])$('#'+id).disabled=list.selectedIndex<0
 }
 function persist(){
  try{localStorage.setItem(savedKey,JSON.stringify(marks))}
  catch{status.textContent=T('Не удалось сохранить в локальном профиле. Доступен CSV.|Local storage failed. You can export CSV.|无法写入本地存储。可导出 CSV。')}
 }
 function draw(){
  if(!canvases[0].isConnected)return
  fields()
  const cam=camera(),[x,y]=P.screen(cam,[0,0]),size=P.side*cam.zoom
  $('#ptAngleValue').value=index*10+'°'
  for(const [i,c] of canvases.entries()){
   const context=c.getContext('2d')
   context.fillStyle='#132237';context.fillRect(0,0,P.side,P.side)
   if(!frames)continue
   context.drawImage(frames[i],x,y,size,size)
   const a=P.screen(cam,props.A),b=P.screen(cam,props.B)
   context.strokeStyle='#71f7ff';context.lineWidth=2;context.beginPath()
   context.moveTo(...a);context.lineTo(...b);context.stroke()
   context.font='20px sans-serif';context.fillStyle='#71f7ff'
   for(const [n,p] of [['A',a],['B',b]]){
    context.beginPath();context.arc(...p,4,0,2*Math.PI);context.fill()
    context.fillText(n,p[0]+7,p[1]-6)
   }
   for(const m of marks)if(m.frame===index){
    const [px,py]=P.screen(cam,m.point)
    context.fillStyle='#ffdc7f';context.fillRect(px-3,py-3,6,6)
    context.fillText(m.name,px+7,py+18)
   }
   const length=P.scaleBar(cam.zoom),screenLength=length/P.width*size
   context.fillStyle='rgba(0,0,0,.7)';context.fillRect(10,P.side-61,Math.max(screenLength+20,108),51)
   context.fillStyle='white';context.fillText(length+' µm',20,P.side-35)
   context.fillRect(20,P.side-26,screenLength,3)
  }
  for(const id of ['ppl','xpl'])$('#pt'+id).hidden=$('#ptLight').value!=='light'&&$('#ptLight').value!==id
 }
 function load(mode,frame){
  return new Promise((resolve,reject)=>{
   const image=new Image()
   image.onload=()=>resolve(image);image.onerror=reject
   image.src='petro-data/'+mode+String(frame).padStart(2,'0')+'.jpg'
  })
 }
 async function rotate(next){
  const ticket=++pending
  status.textContent=T('Загрузка пары кадров…|Loading image pair…|正在加载配对图像…')
  $('#ptStore').disabled=true
  try{
   const nextFrames=await Promise.all(['ppl','xpl'].map(mode=>load(mode,next)))
   if(ticket!==pending||!canvases[0].isConnected)return
   index=next;frames=nextFrames
   status.textContent=''
   draw()
  }catch{
   if(ticket!==pending||!canvases[0].isConnected)return
   $('#ptAngle').value=index*10
   status.textContent=T('Пара снимков недоступна.|Image pair is unavailable.|无法加载配对图像。')
  }
  $('#ptStore').disabled=!frames
 }
 function position([x,y]){
  $('#ptX').value=Math.round(x);$('#ptY').value=Math.round(y)
 }
 for(const id of ['ptX','ptY','ptZoom','ptLight'])$('#'+id).oninput=draw
 $('#ptAngle').oninput=e=>rotate(P.frameIndex(+e.target.value))
 for(const canvas of canvases)canvas.onclick=e=>{
  if(!frames)return
  const rect=canvas.getBoundingClientRect()
  const coord=P.sample(camera(),[(e.clientX-rect.left)*P.side/rect.width,(e.clientY-rect.top)*P.side/rect.height])
  if(!P.validPoint(coord))return
  const target=$('#ptPick').value
  if(target==='center')position(coord)
  else props[target]=coord
  draw()
 }
 for(const k of ['A','B'])for(const name of ['X','Y'])$('#pt'+k+name).onchange=()=>{
  const values=['X','Y'].map(axis=>$('#pt'+k+axis).value)
  if(values.every(v=>v!=='')&&P.validPoint(values.map(Number)))props[k]=values.map(Number)
  draw()
 }
 $('#ptReset').onclick=()=>{
  props=original();position([2500,2500]);$('#ptZoom').value=1;$('#ptAngle').value=0
  $('#ptLight').value='light';$('#ptPick').value='A';rotate(0)
 }
 $('#ptStore').onclick=()=>{
  if(marks.length>=200)return
  const name=$('#ptName').value.trim()||'P'+(marks.length+1)
  marks.push({name,frame:index,point:props.A.slice()})
  $('#ptName').value='';labelsForMarks(marks.length-1);persist();draw()
 }
 $('#ptDelete').onclick=()=>{
  if(list.selectedIndex<0)return
  marks.splice(list.selectedIndex,1);labelsForMarks();persist();draw()
 }
 $('#ptRecall').onclick=()=>{
  const mark=marks[list.selectedIndex]
  if(!mark)return
  props.A=mark.point.slice();position(mark.point)
  $('#ptAngle').value=mark.frame*10;rotate(mark.frame)
 }
 $('#ptExport').onclick=()=>{
  const rows=[['specimen','field','angle_deg','name','x_um','y_um'],
   ...marks.map(m=>['UTSC27','27_1',m.frame*10,m.name,...m.point])]
  const url=URL.createObjectURL(new Blob([Measure.csv(rows)],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a');link.href=url;link.download='UTSC27-markers.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 for(let i=0;i<4;i++)$('#ptHand'+i).onclick=()=>{$('#ptMacro').src='petro-data/hand'+i+'.jpg'}
 list.onchange=()=>{for(const id of ['ptRecall','ptDelete'])$('#'+id).disabled=list.selectedIndex<0}
 labelsForMarks();draw();rotate(0)
}
