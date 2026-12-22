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
 const ctx=screen.getContext('2d'),draw=ctx.drawImage.bind(ctx)
 ctx.drawImage=function(frame,...args){
  draw(frame,...args)
  if(!['smlm_10_1','smlm_10_5'].includes(frame.id))return
  const w=screen.width,h=screen.height
  ctx.save()
  ctx.setTransform(1,0,0,1,0,0)
  ctx.fillStyle='#111';ctx.fillRect(0,0,w*.215,h*.095)
  ctx.fillStyle='#fff';ctx.font=(w*.048)+'px sans-serif';ctx.textAlign='left'
  ctx.fillText(Math.floor(frame.currentTime*8)+(lang==='ru'?' с':' 秒'),w*.035,h*.071)
  ctx.restore()
 }
})
