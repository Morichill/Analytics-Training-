// Labels use the original panel coordinate systems, independent of display scale.
(()=>{
 const language=new URLSearchParams(location.search).get('lang')
 if(!['ru','zh'].includes(language))return
 const tr=(r,z)=>language==='ru'?r:z
 const m=location.pathname.split('/').pop().split('_')[0]
 const style=document.createElement('style')
 function layer(selector,file,w,h,labels){
  let body=labels.map(([x,y,width,height,ru,zh,bg='#e3e3e3',size=11,rot=0])=>{
   const value=tr(ru,zh),fit=Math.min(size,width/(value.length*(language==='ru'?.69:1.04)))
   return '<g transform="translate('+x+' '+y+') rotate('+rot+')"><rect x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'" rx="2" fill="'+bg+'"/><text y="'+fit*.35+'" font-size="'+fit+'">'+value+'</text></g>'
  }).join('')
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" text-anchor="middle" font-family="Arial,Microsoft YaHei,sans-serif" font-weight="bold" fill="#19283c">'+body+'</svg>'
  style.textContent+=selector+'{background-image:url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'")'+(file?',url("images/simulator/'+file+'")':'')+'!important;background-size:100% 100%!important;}'
 }
 const title=[154,18,150,22,'ТРЕНАЖЁР '+m,m+' 模拟器','#f2f1f0',13]
 if(m!=='SEM')layer('#top-bar','top_bar_'+m.toLowerCase()+'.svg',800,36,[title])
 if(m==='SEM'){
  layer('#simulator-base','SEM/sem_bkgw.svg',800,512,[title])
  layer('.instructionsPanel',null,800,568,[
   [400,45,740,52,'Выберите детектор вторичных (SE) или обратно рассеянных (BSE) электронов.','选择二次电子（SE）或背散射电子（BSE）探测器。','#ecf6fe',18],
   [400,124,740,52,'Напряжение задаёт энергию электронов, диаметр зонда — размер пятна.','加速电压决定电子能量，探针直径决定束斑大小。','#ecf6fe',18],
   [400,189,740,52,'Рабочее расстояние измеряется от образца до полюсного наконечника.','工作距离为样品到物镜极靴的距离。','#ecf6fe',18],
   [400,268,740,52,'Начните с малого увеличения. Настройте яркость и контраст.','从低倍开始，调节亮度和对比度。','#ecf6fe',18],
   [400,333,740,52,'В видеорежиме выполните грубую фокусировку.','在视频模式下进行粗调焦。','#ecf6fe',18],
   [400,398,740,52,'В режиме «Медленно 1» уточните фокус и устраните астигматизм.','在慢扫 1 模式下精调焦距并校正像散。','#ecf6fe',18],
   [400,463,740,52,'В режиме «Медленно 2» проверьте изображение перед сохранением.','保存前请使用慢扫 2 检查图像。','#ecf6fe',18]])
 }
 if(m==='XRD')layer('#simulator-base','XRD/XRD_UI.jpg',800,470,[
  [165,42,172,16,'ОБРАЗЕЦ','样品','#cecbca',12],[427,37,151,15,'СОСТОЯНИЕ ПРИБОРА','仪器状态','#cfcdcc',11],
  [165,163,195,17,'РЕНТГЕНОВСКАЯ ТРУБКА','X 射线管','#dfdddc',11],[165,275,208,17,'ПАРАМЕТРЫ СКАНИРОВАНИЯ','扫描参数','#dedcdc',11],
  [467,155,62,20,'ВНИМАНИЕ','注意','#ffef00',9]])
 if(m==='SPM')layer('#simulator-base','SPM/SPM_bgw.svg',800,474,[
  [143,26,249,21,'ЮСТИРОВКА ЛАЗЕРА И ПОДВОД ЗОНДА','激光对准与进针','#b8b8b8',10],
  [530,26,234,21,'ПАРАМЕТРЫ ИЗОБРАЖЕНИЯ','图像控制','#b8b8b8',10]])
 if(m==='FIB'){
  layer('#controls-left','FIB/controls_left.svg',400,1010,[[192,182,356,30,'ЭЛЕКТРОННЫЙ ПУЧОК','电子束控制','#e2e2e2',21]])
  layer('#controls-right','FIB/controls_right.svg',400,1010,[[200,15,356,28,'ИОННЫЙ ПУЧОК','离子束控制','#e2e2e2',21]])
 }
 if(m==='EDS'){
  layer('.screen-1','microanalysis/microanalisys_bkgw_01.svg',800,457,[
   [57,37,43,12,'Откачка','抽气','#c5c2c0',8],[103,37,35,12,'Напуск','通气','#c5c2c0',8],
   [78,74,101,12,'Напряжение','加速电压','#c6c2bf',8],[72,122,89,11,'Диаметр зонда','束斑直径','#c6c2bf',8],
   [54,289,50,11,'Яркость','亮度','#b4afac',8],[116,289,51,11,'Контраст','对比度','#b4afac',8],[179,289,60,11,'Увеличение','放大倍数','#b4afac',8],
   [54,363,44,10,'Грубо','粗调','#b0aba8',7],[94,399,40,9,'Точно','精调','#b0aba8',7],
   [585,31,42,12,'Видео','视频','#c9c7c5',8],[661,31,61,12,'Медленно 1','慢扫 1','#c9c7c5',8],[736,31,61,12,'Медленно 2','慢扫 2','#c9c7c5',8]])
  layer('.screen-2','microanalysis/microanalisys_bkgw_02.svg',800,457,[[138,15,80,11,'Спектр','能谱','#dbd9d9',8],[530,15,124,11,'Подробности карты','元素图详情','#dbd9d9',8]])
 }
 if(m==='APT')layer('.screen-1','APT/APTbackw.svg',800,457,[
  [77,134,103,10,'Детектор Y (мм)','探测器 Y (mm)','#eee',9,-90],[199,248,105,11,'Детектор X (мм)','探测器 X (mm)','#eee',9],
  [395,72,93,11,'Регистрация (%)','探测率 (%)','#eee',8,-90],[514,124,75,10,'Время (с)','时间 (s)','#eee',8],
  [395,196,85,11,'Напряжение (В)','电压 (V)','#eee',8,-90],[514,250,81,10,'Импульс','脉冲','#eee',8],
  [22,326,60,11,'Отсчёты','计数','#eee',8,-90],[344,375,212,11,'Масса / заряд (Да)','质荷比 (Da)','#eee',8]])
 document.head.append(style)
 addEventListener('DOMContentLoaded',()=>{
  document.title=tr('Тренажёр ','模拟器 · ')+m
  if(m!=='XRD')return
  const chart=document.querySelector('#svg-curve'),diagram=document.querySelector('#svg-diagram')
  function label(parent,x,y,w,h,angle,text,fill='#d8d8d8'){
   const ns='http://www.w3.org/2000/svg'
   let g=document.createElementNS(ns,'g')
   g.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')')
   g.setAttribute('class','axis-translation')
   g.innerHTML='<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/><text fill="black" text-anchor="middle" style="font-size:'+h*.57+'px" y="'+h*.2+'">'+text+'</text>'
   parent.append(g)
  }
  function apply(){
   if(chart.children.length&&!chart.querySelector('.axis-translation')){
    label(chart,430,620,304,36,0,tr('Угол 2θ (градусы)','角度 2θ (°)'))
    label(chart,-5,278,316,29,-90,tr('Интенсивность (отсчёты)','强度（计数）'))
   }
   const source=document.getElementById('x-raysource')
   if(source&&!source.parentNode.querySelector('.axis-translation')){
    const b=source.getBBox()
    source.style.visibility='hidden'
    label(source.parentNode,b.x+b.width/2,b.y+b.height/2,b.width*1.35,b.height,0,tr('Источник','射线源'),'#eee')
   }
  }
  for(const node of [chart,diagram])if(node)new MutationObserver(apply).observe(node,{childList:true})
  apply()
 })
})()


// Only these two source movies contain an elapsed acquisition counter.
// Playback is accelerated eightfold. Keep all source pixels intact on disk.
addEventListener('DOMContentLoaded',()=>{
 const lang=new URLSearchParams(location.search).get('lang')
 const screen=document.getElementById('smlm-canvas-left')
 if(!screen||!['ru','zh'].includes(lang))return
 const times=new WeakMap()
 const active=new WeakSet()
 function follow(video){
  if(active.has(video)||!video.requestVideoFrameCallback)return
  active.add(video)
  function presented(now,meta){
   times.set(video,meta.mediaTime)
   video.requestVideoFrameCallback(presented)
  }
  video.addEventListener('seeking',()=>times.delete(video))
  video.requestVideoFrameCallback(presented)
 }
 const ctx=screen.getContext('2d'),draw=ctx.drawImage.bind(ctx)
 ctx.drawImage=function(frame,...args){
  draw(frame,...args)
  if(!['smlm_10_1','smlm_10_5'].includes(frame.id))return
  follow(frame)
  const time=times.get(frame)
  const index=Math.abs(time-frame.currentTime)<.08?Math.round(time*30):Math.floor(frame.currentTime*30)
  acquisitionLabel(ctx,frame.id,index,lang)
 }
})
// Localized UI layers. The underlying scientific image files remain unchanged.
addEventListener('DOMContentLoaded',()=>{
 const language=new URLSearchParams(location.search).get('lang')
 if(!['ru','zh'].includes(language))return
 const tr=(ru,zh)=>language==='ru'?ru:zh
 const wrap=(ctx,paint)=>{
  if(!ctx)return
  const draw=ctx.drawImage.bind(ctx)
  ctx.drawImage=function(img,...a){
   draw(img,...a)
   if(!img.src)return
   const [sx,sy,sw,sh,x,y,w,h]=a.length===8?a:[0,0,img.naturalWidth,img.naturalHeight,a[0],a[1],a[2]||img.naturalWidth,a[3]||img.naturalHeight]
   if(!w||!h||!sw||!sh)return
   ctx.save()
   ctx.translate(x,y);ctx.scale(w/sw,h/sh)
   const clip=new Path2D();clip.rect(0,0,sw,sh);ctx.clip(clip)
   const label=(x,y,w,h,txt,size=11,bg='#fff',fg='#222')=>{
    ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.fillStyle=fg
    ctx.font=size+'px Arial, Microsoft YaHei';ctx.textBaseline='middle';ctx.textAlign='center'
    ctx.fillText(txt,x+w/2,y+h/2,w-2)
   }
   try{paint(img.src.split('/').pop(),label,sx,sy,sw,sh,ctx)}finally{ctx.restore()}
  }
 }
 if(document.getElementById('top-canvas')&&location.pathname.includes('APT_')){
  const controls=(file,label,sx,sy,sw)=>{
   const m=file.match(/^(sample_align2?|laser_align)_(\d+)\.jpg$/)
   if(!m||sw!==144)return
   const i=+m[2],bottom=sy>300,laser=m[1]==='laser_align',first=m[1]==='sample_align'
   const moving=laser?bottom&&[2,5,8,15,27].includes(i):first?bottom&&i>0:
    bottom?((i>=34&&i<=37)||(i>=46&&i<=53)||(i>=55&&i<=58)||i===63):
    ((i>=1&&i<=5)||(i>=7&&i<=11)||(i>=15&&i<=32)||(i>=40&&i<=42))
   label(0,0,115,16,tr('Скорость столика','样品台速度'))
   label(58,44,84,17,tr('мкм/с','微米/秒'))
   label(0,63,118,16,tr('Управление столиком','样品台控制'))
   label(38,111,29,15,tr('Ноль','原点'),10)
   if(!moving)label(29,162,100,17,tr('Ожидание','待机'))
   if(bottom&&!first){
    label(0,185,118,17,tr('Фокус камеры','相机调焦'))
    label(78,225,47,15,laser?tr('Медл.','慢速'):tr('Сред.','中速'))
   }
  }
  wrap(bufferCtx_01,controls);wrap(bufferCtx_02,controls)
 }
 function svg(w,h,entries){
  const tags=entries.map(([x,y,a,b,text,size=18,bg='#fff',angle=0])=>
   '<g transform="translate('+x+' '+y+') rotate('+angle+')"><rect width="'+a+'" height="'+b+'" fill="'+bg+'"/><text x="'+a/2+'" y="'+(b/2+size*.33)+'" font-size="'+Math.min(size,a/(text.length*(language==='ru'?.59:1.04)))+'">'+text+'</text></g>').join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" text-anchor="middle" fill="#162844" font-family="Arial,Microsoft YaHei">'+tags+'</svg>'
 }
 const maps=document.getElementById('minimaps-div')
 if(maps){
  const legend=document.createElement('div')
  legend.style='position:absolute;inset:0;pointer-events:none;z-index:3'
  maps.appendChild(legend)
  function change(){
   const bg=maps.style.backgroundImage
   let entries=[]
   if(bg.includes('semiquant_')){
    const cols=[tr('Элемент','元素'),tr('Масс. %','质量百分比'),tr('σ (масс. %)','质量百分比 σ'),tr('Ат. %','原子百分比')]
    entries=cols.map((s,i)=>[30+400*i,43,388,44,s,29,'#ddd8d6'])
    entries.push([85,591,265,50,tr('Всего','合计'),28,'#eeebeb'])
   }else if(/interest.jpg|minimaps(-composite)?.jpg/.test(bg)){
    entries.push([1405,13,220,25,tr('Снимок BSE','背散射图像'),21,'#ddd'])
    if(bg.includes('composite'))entries.push([1405,455,220,26,tr('Совмещение','合成图'),21,'#ddd'])
   }
   legend.innerHTML=svg(1652,678,entries)
  }
  new MutationObserver(change).observe(maps,{attributes:true,attributeFilter:['style']});change()
 }
 if(!location.pathname.includes('LFM_'))return
 function overlay(id,content){
  const im=document.getElementById(id)
  if(!im)return
  const box=document.createElement('div')
  im.after(box)
  const update=()=>{
   box.style='pointer-events:none;position:absolute;z-index:2;left:'+im.offsetLeft+'px;top:'+im.offsetTop+'px;width:'+im.offsetWidth+'px;height:'+im.offsetHeight+'px'
   box.innerHTML=content(im.src)
  }
  new ResizeObserver(update).observe(im);im.addEventListener('load',update);update()
 }
 overlay('fluograph-img',()=>svg(510,510,[
  [63,17,243,38,tr('Окрашенный образец','染色样品'),19],[4,145,151,64,tr('Спектры','光谱'),25],
  [165,278,188,23,tr('Пропускание, %','透过率 %'),16,'#fff',-90],
  [220,296,274,35,tr('Длина волны','波长'),23],
  [0,350,195,43,tr('Диаграмма','雅布隆斯基'),25],[0,395,192,43,tr('Яблонского','能级图'),25],
  [153,440,65,30,tr('Возб.','激发'),19],[417,440,62,30,tr('Изл.','发射'),19]
 ]))
 overlay('zstacks-img',src=>!src.includes('conf_common_6')?'':svg(1000,700,[
  [0,0,1000,700,' ',1],
  ...[
   tr('Шаг по Z и осевое разрешение','Z 步长与轴向分辨率'),
   tr('Разделите толщину оптического среза на 2,3 (критерий Найквиста).','按奈奎斯特采样要求，将光学切片厚度除以 2.3。'),
   tr('Пример для среза 1,45 мкм','切片厚度 1.45 µm 时'),
   '1.45 µm / 2.3 ≈ 0.63 µm',
   tr('Если толщина неизвестна, оцените её по осевому разрешению.','若切片厚度未知，可用轴向分辨率估计。'),
   'r ≈ 1.4 λ n / NA²',
   tr('Сухой объектив 40×, NA = 0,95, n = 1, λ = 600 нм','40× 干镜，NA = 0.95，n = 1，λ = 600 nm'),
   'r ≈ 0.93 µm     →     Δz ≈ 0.40 µm',
   tr('Формула рассчитана для предельно малого отверстия.','公式假设针孔无限小。'),
   tr('При 1 AU световой поток растёт, а разрешение снижается.','针孔增至 1 AU 时，通光量增加，分辨率降低。'),
   tr('Поэтому оценка шага может оказаться заниженной.','因此估计的步长可能偏小。')
  ].map((text,i)=>[18,12+61*i,964,59,text,i?26:36])
 ]))
 const warning=(file,label,sx,sy,sw,sh,ctx)=>{
  const hit=file.match(/^sted_(8[89]|9[0-5])\.jpg$/)
  if(hit){
   ctx.translate(-sx,-sy)
   const overload=[88,90,94,95].includes(+hit[1])
   const lines=overload?[tr('Детектор отключён защитой','探测器过载保护已触发'),tr('от перегрузки. Уменьшите','探测器已自动关闭'),tr('мощность возбуждения.','请降低激发激光功率。')]:
    [tr('Превышен диапазон 0–255.','超过八位范围（0–255）。'),tr('Уменьшите накопление строк.','请减少行累加次数。')]
   lines.forEach((s,i)=>label(overload?164:290,(overload?526:487)+i*(overload?87:69),696,overload?88:70,s,39,'#504948','#fff'))
  }else if(/^(multichannel_[1-8]|pinhole_[1-5]|objective_40|zstacks_LUT_(1|20)|sted_8[67])\.jpg$/.test(file)){
   ctx.translate(-sx,-sy)
   label(0,0,1024,1024,tr('Снимок отсутствует в источнике','原始资料未提供此图像'),49,'#000','#fff')
   label(0,144,1024,92,file.replace('.jpg','').replace('multichannel',tr('Каналы','多通道')).replace('objective',tr('Объектив','物镜')).replace('pinhole',tr('Диафрагма','针孔')).replace('zstacks',tr('Серия Z','Z 层扫')),41,'#000','#eee')
  }
 }
 for(const ctx of [window.ctx_l,window.ctx_r,window.ctx_f,window.sted_ctx_l,window.bufferCtx_LM_01,window.bufferCtx_LM_02])wrap(ctx,warning)
})


