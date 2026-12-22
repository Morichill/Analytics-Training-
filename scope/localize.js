(()=>{
 const lang=new URLSearchParams(location.search).get('lang')
 if(lang!=='ru'&&lang!=='zh')return
 document.documentElement.lang=lang
 const phrases=lang==='ru'?window.ruText:window.zhText
 if(!phrases)return
 const common={
   "TV RATE":["Видеорежим","视频速率"],
   "SLOW SCAN 1":["Медленно 1","慢扫 1"],
   "SLOW SCAN 2":["Медленно 2","慢扫 2"],
   "OPTIMAL IMAGE":["Эталон","参考图像"],
   "OK, GOT IT!":["Понятно","明白"],
   "OPTIMAL MICROGRAPH":["Эталонный снимок","参考显微照片"],
   "REVEAL SETTINGS":["Показать настройки","显示参数"],
   "3D Printed ABS":["АБС, 3D-печать","3D 打印 ABS"],
   "316 Powder":["Порошок стали 316","316 钢粉"],
   "Aluminium":["Алюминий","铝"],
   "Arc Sprayed Copper":["Напылённая Cu","电弧喷涂铜"],
   "Boron Nitride":["Нитрид бора","氮化硼"],
   "Carbon Fibre":["Углеволокно","碳纤维"],
   "Glass":["Стекло","玻璃"],
   "Glassy Carbon":["Стеклоуглерод","玻璃碳"],
   "Ni WC Powder":["Порошок Ni–WC","Ni–WC 粉末"],
   "Paper":["Бумага","纸"],
   "Polyethylene":["Полиэтилен","聚乙烯"],
   "Polypropylene":["Полипропилен","聚丙烯"],
   "Polystyrene":["Полистирол","聚苯乙烯"],
   "Salt NaCl":["Соль NaCl","氯化钠"],
   "Sand":["Песок","沙"],
   "Silicon Powder":["Порошок Si","硅粉"],
   "Sugar":["Сахар","糖"],
   "TiC Powder":["Порошок TiC","碳化钛粉"],
   "TiO Powder":["Порошок TiO","一氧化钛粉"],
   "START SCAN":["Пуск","开始扫描"],
   "SAVE DIFFRACTOGRAM":["Сохранить график","保存衍射图"],
   "NANOPARTICLES":["Наночастицы","纳米颗粒"],
   "ZEBRAFISH":["Данио-рерио","斑马鱼"],
   "METAL":["Металл","金属"],
   "MINERAL":["Минерал","矿物"],
   "DIAGRAM":["Схема","示意图"],
   "ACC. VOLTAGE":["Ускор. напряжение","加速电压"],
   "STD FOCUS":["Станд. фокус","标准焦距"],
   "AIRLOCK":["Шлюз","气闸"],
   "VERY HIGH":["Очень высокий","极高"],
   "BEAM CURRENT":["Ток пучка","束流"],
   "APERTURE":["Диафрагма","光阑"],
   "CONDENSER":["Конденсор","聚光镜"],
   "OBJECTIVE":["Объектив","物镜"],
   "APERTURE SIZE":["Диаметр","光阑直径"],
   "SPECIMEN STAGE POSITION":["Положение столика","样品台位置"],
   "SPECIMEN TILT":["Наклон образца","样品倾角"],
   "IMAGING":["Изображение","成像"],
   "STEM IMAGING":["Режим STEM","STEM 成像"],
   "DARK FIELD":["Тёмное поле","暗场"],
   "BRIGHT FIELD":["Светлое поле","明场"],
   "RASTER":["Растр","光栅"],
   "OBJECTIVE LENS FOCUS":["Фокус объектива","物镜焦距"],
   "BEAM SHIFT":["Сдвиг пучка","束移"],
   "STIGMATOR":["Стигматор","消像散器"],
   "PROJECTOR":["Проектор","投影镜"],
   "WOBBLER":["Качание пучка","束摆动"],
   "CAMERA":["Камера","相机"],
   "ACQUIRE":["Съёмка","采集"],
   "RESTART SECTION":["Повторить раздел","重做本节"],
   "REMOVE":["Извлечь","移除"],
   "<< BACK":["Назад","返回"],
   "IMAGING SOFTWARE":["Съёмка","成像软件"],
   "TOP Z":["Верх Z","上限 Z"],
   "BOTTOM Z":["Низ Z","下限 Z"],
   "SLICES":["Срезы","切片"],
   "OPTIMAL":["Оптимум","最佳值"],
   "X Z IMAGE":["Сечение XZ","XZ 截面"],
   "LIGHT PATH":["Ход лучей","光路"],
   "ACTIVITIES MENU":["Задания","练习菜单"],
   "LOOK-UP TABLE":["Палитра","查色表"],
   "GREYSCALE":["Оттенки серого","灰度"],
   "UNDER/OVER":["Недо-/пересвет","欠曝/过曝"],
   "DEFAULT":["Исходная","默认"],
   "SCAN MODE":["Режим сканирования","扫描模式"],
   "SIMULTANEOUS":["Одновременно","同步"],
   "SEQUENTIAL":["Поочерёдно","顺序"],
   "IMAGE SIZE":["Размер кадра","图像尺寸"],
   "PIXEL DWELL":["Время на пиксель","像素驻留时间"],
   "PINHOLE":["Диафрагма","针孔"],
   "LINE ACCUMULATION":["Накопление строк","行累积"],
   "GLOW":["Свечение","辉光"],
   "FRAMES":["Кадры","帧数"],
   "DATA SET":["Набор данных","数据集"],
   "5000 frames, no activation":["5000 кадров без активации","5000 帧，无激活"],
   "20000 frames with activation":["20000 кадров с активацией","20000 帧，有激活"],
   "ALGORITHM":["Алгоритм","算法"],
   "Gaussian with Least Squares":["Гаусс, МНК","最小二乘高斯拟合"],
   "Gaussian with Maximum Likelihood":["Гаусс, макс. правдоподобие","最大似然高斯拟合"],
   "Overlapping Gaussian":["Перекрытие гауссиан","重叠高斯"],
   "Radial Symmetry":["Радиальная симметрия","径向对称"],
   "DISPLAY":["Вид","显示"],
   "Histogram":["Гистограмма","直方图"],
   "Gaussian":["Гауссиана","高斯"],
   "Dot":["Точка","点"],
   "Averaged shifted histograms":["Усреднение со сдвигом","平均移位直方图"],
   "WHITE BALANCE":["Баланс белого","白平衡"],
   "OVERLAY":["Наложение","叠加"],
   "zoom in":["Увеличить","放大"],
   "zoom out":["Уменьшить","缩小"],
   "CAPTURE LIGHT PATH":["Сохранить схему","保存光路"],
   "Al Stub":["Держатель Al","铝样品台"],
   "Si Wafer":["Пластина Si","硅片"],
   "ACC VOLTAGE":["Ускор. напряжение","加速电压"],
   "PATTERN":["Шаблон","图案"],
   "Rectangular Si milling":["Прямоугольник в Si","硅矩形铣削"],
   "Rectangular Al milling":["Прямоугольник в Al","铝矩形铣削"],
   "Pt_Deposition":["Осаждение Pt","沉积铂"],
   "Cross-section cutting":["Поперечный срез","切割截面"],
   "Cleaning cross-section cutting":["Очистка среза","截面精修"],
   "CONTACT":["Контактный","接触"],
   "TAPPING":["Полуконтактный","轻敲"],
   "DISENGAGE":["Отвод","退针"],
   "OPTIC":["Оптика","光学"],
   "PROFILE":["Профиль","剖面"],
   "FROM":["От","起点"],
   "AUTO TUNE":["Автонастройка","自动调谐"],
   "SCAN SIZE":["Поле сканирования","扫描范围"],
   "ELEMENTS OF INTEREST":["Выбор элементов","目标元素"],
   "COMPOSITE":["Совмещение","合成"],
   "Point":["Точка","点"],
   "K FACTOR":["Коэффициент K","K 因子"],
   "STEEL (VOLT)":["Сталь (напряжение)","钢（电压）"],
   "STEEL (LASER)":["Сталь (лазер)","钢（激光）"],
   "SPECIMEN TEMPERATURE":["Температура образца","样品温度"],
   "DETECTION RATE":["Скорость регистрации","探测率"],
   "VOLTAGE PULSE FREQUENCY":["Частота импульсов","电压脉冲频率"],
   "VOLTAGE PULSE":["Импульс напряжения","电压脉冲"],
   "LASER PULSE ENERGY":["Энергия импульса лазера","激光脉冲能量"],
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

// The original site menu includes server routes which do not exist offline.
addEventListener('DOMContentLoaded',()=>{
 const lang=new URLSearchParams(location.search).get('lang')||'en'
 const i={ru:0,en:1,zh:2}[lang]??1
 const panel=document.querySelector('#sitemap-content')
 if(panel){
  let menu=document.createElement('nav')
  menu.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1em;padding:3em;width:100%;font-size:1.15vw;line-height:1.4'
  const methods={
   SEM:['Сканирующая электронная микроскопия','Scanning electron microscopy','扫描电子显微术'],
   TEM:['Просвечивающая электронная микроскопия','Transmission electron microscopy','透射电子显微术'],
   XRD:['Рентгеновская дифракция','X-ray diffraction','X 射线衍射'],
   EDS:['Энергодисперсионный анализ','Energy dispersive spectroscopy','能量色散谱'],
   SPM:['Сканирующая зондовая микроскопия','Scanning probe microscopy','扫描探针显微术'],
   FIB:['Сфокусированный ионный пучок','Focused ion beam','聚焦离子束'],
   APT:['Атомно-зондовая томография','Atom probe tomography','原子探针断层扫描'],
   LFM:['Световая и флуоресцентная микроскопия','Light and fluorescence microscopy','光学与荧光显微术']
  }
  for(const [m,names] of Object.entries(methods)){
   let a=document.createElement('a')
   a.href=m+'_simulator.html?lang='+lang
   a.textContent=m+' · '+names[i]
   a.style.cssText='background:#edf3fa;color:#10264a;padding:1em;border-radius:6px;display:block'
   menu.append(a)
  }
  panel.replaceChildren(menu)
 }
})
