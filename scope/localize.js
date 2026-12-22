(()=>{
 const lang=new URLSearchParams(location.search).get('lang')
 if(lang!=='ru'&&lang!=='zh')return
 document.documentElement.lang=lang
 const phrases=lang==='ru'?window.ruText:window.zhText
 if(!phrases)return
 const common={
   'Shutter':['Затвор','快门'],'Closed':['Закрыт','已关闭'],'Standby/On':['Ожидание / вкл.','待机 / 开启'],'Full Power':['Полная мощность','全功率'],
   'Start Angle (2θ)':['От (2θ)','起始角 (2θ)'],'End Angle (2θ)':['До (2θ)','终止角 (2θ)'],'Doors':['Дверцы','舱门'],
   'Semi-Quant':['Полуколич.','半定量'],'Select an Imaging':['Выберите','请选择成像'],'to start.':['для начала работы.','开始。'],
   'You have destroyed':['Повреждён','已损坏'],"The cantilever's tip":['зонд кантилевера','悬臂探针'],
   'Field Evaporation Image':['Карта полевого испарения','场蒸发图像'],'Specimen holders':['Держатели образцов','样品杆'],
   'Sample holder & stage':['Держатель и столик','样品杆和载物台'],
   'In the diagram, remove the empty specimen holder so you can load your sample.':['На схеме извлеките пустой держатель для загрузки образца.','在示意图中取出空样品杆以装入样品。'],
   'to vent the chamber, load the samples onto the stage and shut the chamber door immediately.':['для напуска воздуха, установки образцов на столик и закрытия камеры.','向样品室通气，将样品装在载物台上并立即关闭舱门。'],
   'Drag and drop the sample H&E Kidney sample onto the microscope stage.':['Перетащите окрашенный срез почки на предметный столик.','将 H&E 染色的肾组织切片拖放到载物台上。'],
   'Drag and drop the H&E stained kidney sample onto the microscope stage.':['Перетащите окрашенный срез почки на предметный столик.','将 H&E 染色的肾组织切片拖放到载物台上。'],

   'On':['Вкл','开'],'Off':['Выкл','关'],'Set':['Задать','设置'],'Mode':['Режим','模式'],'Lens':['Линза','透镜'],
   'Spot':['Зонд','束斑'],'Maps':['Карты','分布图'],'Tilt':['Наклон','倾斜'],'Pump':['Откачка','抽气'],'Zoom':['Масштаб','缩放'],
   'Grey':['Серый','灰色'],'Save':['Сохранить','保存'],'Area':['Область','区域'],'Beam':['Пучок','束流'],'Range':['Диапазон','范围'],
   'Large':['Большой','大'],'Small':['Малый','小'],'Label':['Метка','标签'],'Gains':['Усиление','增益'],'Lenses':['Линзы','透镜'],
   'Tuning':['Настройка','调谐'],'Engage':['Подвод','接近'],'Medium':['Средний','中'],'Bottom':['Низ','底部'],
   'Loading...':['Загрузка…','加载中…'],'Low':['Низкий','低'],'High':['Высокий','高'],'Select a specimen':['Выберите образец','选择样品'],
   'Start again?':['Начать заново?','重新开始？'],'Image':['Изображение','图像'],'Scan speed':['Скорость развёртки','扫描速度'],
   'Electron beam':['Электронный пучок','电子束'],'Ion beam':['Ионный пучок','离子束'],'Vacuum':['Вакуум','真空'],
   'Press':['Нажмите','按下'],'Drag':['Перетащите','拖动'],'Adjust':['Настройте','调节'],'Choose':['Выберите','选择'],
   'Loading images...':['Загрузка изображений…','正在加载图像…'],'Diffraction':['Дифракция','衍射'],'Alignment':['Юстировка','对准'],
   'Close':['Закрыть','关闭'],'Back':['Назад','返回'],'Next':['Далее','下一步'],'Start':['Начать','开始'],'Stop':['Стоп','停止'],
   'Start again':['Начать заново','重新开始'],'Restart':['Заново','重启'],'Continue':['Продолжить','继续'],'Cancel':['Отмена','取消'],
   'Sample':['Образец','样品'],'Specimen':['Образец','样品'],'Select a sample':['Выберите образец','选择样品'],
   'Select a specimen from the drop down menu.':['Выберите образец в списке.','从下拉菜单选择样品。'],
   'Brightness':['Яркость','亮度'],'Contrast':['Контраст','对比度'],'Focus':['Фокус','焦距'],'Fine Focus':['Точная фокусировка','精调焦距'],
   'Coarse Focus':['Грубая фокусировка','粗调焦距'],'Magnification':['Увеличение','放大倍数'],'Detector':['Детектор','探测器'],
   'Working Distance':['Рабочее расстояние','工作距离'],'Accelerating Voltage':['Ускоряющее напряжение','加速电压'],
   'Voltage':['Напряжение','电压'],'Current':['Ток','电流'],'Spot Size':['Диаметр зонда','束斑直径'],
   'Save Image':['Сохранить','保存图像'],'Open':['Открыть','打开'],'Vent':['Напуск','通气'],'Evacuate':['Откачка','抽真空'],
   'Loading':['Загрузка','加载中'],'Instructions':['Инструкции','说明'],'Help':['Справка','帮助'],
   'Step Size':['Шаг','步长'],'Start Angle':['Начальный угол','起始角'],'End Angle':['Конечный угол','终止角'],
   'Scan Rate':['Скорость','扫描速度'],'Scan Time':['Время','扫描时间'],'Live View':['Просмотр','实时预览'],
   'Chamber':['Камера','样品室'],'Capture':['Снимок','采集'],'Exposure':['Экспозиция','曝光'],'Reset':['Сброс','重置'],
   'Silicon':['Кремний','硅'],'Aluminium':['Алюминий','铝'],'Steel':['Сталь','钢'],'Wood':['Древесина','木材'],'Pollen':['Пыльца','花粉'],
   'Rock':['Порода','岩石'],'Light':['Свет','光'],'Settings':['Настройки','设置'],'Power':['Питание','电源'],
   'Click':['Нажмите','点击'],'Scan':['Сканирование','扫描'],'Insert':['Установить','插入'],'Select':['Выберите','选择']
 }
 const terms=Object.fromEntries(Object.entries(common).map(([k,a])=>[k.toLowerCase(),a[lang==='ru'?0:1]]))
 const seen=new WeakMap()
 function replace(n){
  let raw=n.data
  if(!raw||seen.get(n)===raw||!n.parentElement||n.parentElement.closest('script,style,textarea,code,noscript'))return
  let key=raw.trim().replace(/\s+/g,' ')
  if(!/[a-zA-Z]{2}/.test(key))return
  if(/^(?:TEM|SE|SEM|SAD|DIC|EDS|BSE|ICF|FEI|FIB|LUT|FFT|AFM|EBL|EBSD|STEM|PALM|HOPG|SMLM|ESEM|STED|STORM|APT|SPM|XRD|LFM|Leica|HT|Z-POS|DIC 40|[A-Za-z]{1,2}|min|mm|nm|kV|keV|MHz|kHz|rpm)$/.test(key))return
  let v=terms[key.toLowerCase()]||phrases[key]
  if(typeof v!=='string'||!v||key===v)return
  let el=n.parentElement
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent
  if(el.childNodes.length===1&&!el.title)el.title=key
  const result=raw.replace(raw.trim(),()=>v)
  seen.set(n,result)
  n.data=result
 }
 function process(n){
  if(n.nodeType===3)return replace(n)
  if(n.nodeType!==1)return
  const walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT)
  while(walker.nextNode())replace(walker.currentNode)
 }
 addEventListener('DOMContentLoaded',()=>{
  process(document.body)
  new MutationObserver(list=>{
   for(let mutation of list){
    if(mutation.type==='characterData')replace(mutation.target)
    else for(let child of mutation.addedNodes)process(child)
   }
  }).observe(document.body,{subtree:true,characterData:true,childList:true})
 })
})()
