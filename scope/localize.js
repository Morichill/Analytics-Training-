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
 Object.assign(common,{
 "X STIGMATOR": [
  "Стигматор X",
  "X 消像散器"
 ],
 "Y STIGMATOR": [
  "Стигматор Y",
  "Y 消像散器"
 ],
 "YOU HAVE DESTROYED THE SAMPLE STAGE": [
  "Столик образца повреждён",
  "样品台已损坏"
 ],
 "Please wait while the image scans": [
  "Дождитесь завершения сканирования",
  "请等待扫描完成"
 ],
 "For an optimal experience:": [
  "Рекомендуемые условия работы",
  "建议使用环境"
 ],
 "Simulators are not designed to be used on phones.": [
  "Используйте компьютер, на телефоне тренажёры недоступны.",
  "请使用电脑，模拟器不支持手机。"
 ],
 "Loading resources": [
  "Загрузка данных",
  "正在加载数据"
 ],
 "IMAGING MODE": [
  "Режим наблюдения",
  "成像模式"
 ],
 "LENS ALIGNMENT": [
  "Юстировка линз",
  "透镜对中"
 ],
 "When ready, you can choose to either:": [
  "Выберите следующее действие.",
  "请选择下一步。"
 ],
 "Select another sample and repeat the process.": [
  "Повторить с другим образцом",
  "选择其他样品并重复操作"
 ],
 "Move on to the diffraction activity.": [
  "Перейти к дифракции",
  "进入衍射实验"
 ],
 "Would you like to?": [
  "Выберите действие",
  "请选择"
 ],
 "Return to Basic Imaging": [
  "Вернуться к основам съёмки",
  "返回基础成像"
 ],
 "Move to the High Resolution activity.": [
  "Перейти к съёмке высокого разрешения",
  "进入高分辨成像"
 ],
 "MICROSCOPE MODE": [
  "Режим микроскопа",
  "显微镜模式"
 ],
 "SETUP & BRIGHTFIELD": [
  "Настройка и светлое поле",
  "设置与明场"
 ],
 "Fluorescence": [
  "Флуоресценция",
  "荧光"
 ],
 "PHASE CONTRAST": [
  "Фазовый контраст",
  "相衬"
 ],
 "POLARISED LIGHT": [
  "Поляризация",
  "偏振光"
 ],
 "DARKFIELD": [
  "Тёмное поле",
  "暗场"
 ],
 "CONFOCAL": [
  "Конфокальный режим",
  "共聚焦"
 ],
 "SUPER-RES – STED": [
  "Сверхразрешение STED",
  "STED 超分辨"
 ],
 "SUPER-RES – SMLM": [
  "Сверхразрешение SMLM",
  "SMLM 超分辨"
 ],
 "PHASE": [
  "Фаза",
  "相位"
 ],
 "DIC FILTER": [
  "Фильтр DIC",
  "DIC 滤片"
 ],
 "POLARISER/ANALYSER": [
  "Поляризатор / анализатор",
  "起偏器 / 检偏器"
 ],
 "DARKFIELD RING": [
  "Кольцо тёмного поля",
  "暗场环"
 ],
 "HALOGEN LAMP": [
  "Галогенная лампа",
  "卤素灯"
 ],
 "MERCURY LAMP": [
  "Ртутная лампа",
  "汞灯"
 ],
 "FIELD DIAPHRAGM": [
  "Полевая диафрагма",
  "视场光阑"
 ],
 "RIGHT EYEPIECE": [
  "Правый окуляр",
  "右目镜"
 ],
 "OBJECTIVES": [
  "Объективы",
  "物镜"
 ],
 "MOVE SLIDE": [
  "Сдвиг препарата",
  "移动载玻片"
 ],
 "LIGHT INTENSITY": [
  "Интенсивность света",
  "光强"
 ],
 "CONDENSER POSITIONING": [
  "Центровка конденсора",
  "聚光镜对中"
 ],
 "CONDENSER FOCUS": [
  "Фокус конденсора",
  "聚光镜调焦"
 ],
 "CONDENSER APERTURE": [
  "Апертура конденсора",
  "聚光镜孔径"
 ],
 "Laser": [
  "Лазер",
  "激光"
 ],
 "GAIN (HV)": [
  "Усиление (ВН)",
  "增益（高压）"
 ],
 "OFFSET": [
  "Смещение",
  "偏置"
 ],
 "Z-STACK & PINHOLE": [
  "Серия по Z и диафрагма",
  "Z 层扫与针孔"
 ],
 "TOP Z-POS": [
  "Верхняя граница Z",
  "Z 上限"
 ],
 "no set": [
  "Не задано",
  "未设置"
 ],
 "OPTIMISED": [
  "Оптимально",
  "已优化"
 ],
 "OPTICAL SECTION THICKNESS": [
  "Толщина оптического среза",
  "光学切片厚度"
 ],
 "CAPTURE IMAGE": [
  "Снять кадр",
  "采集图像"
 ],
 "CAPTURE Z-STACK": [
  "Снять серию Z",
  "采集 Z 序列"
 ],
 "SCAN RATE (FRAMES/SEC)": [
  "Скорость (кадр/с)",
  "扫描速度（帧/秒）"
 ],
 "STED Laser": [
  "Лазер STED",
  "STED 激光器"
 ],
 "Excitation Laser": [
  "Лазер возбуждения",
  "激发激光器"
 ],
 "Phaseplate": [
  "Фазовая пластинка",
  "相位板"
 ],
 "Mirror": [
  "Зеркало",
  "反射镜"
 ],
 "Dichroic / Beamsplitters": [
  "Дихроичные делители",
  "二向色分束器"
 ],
 "AUTOSCALE": [
  "Автомасштаб",
  "自动缩放"
 ],
 "DECONVOLUTION": [
  "Деконволюция",
  "反卷积"
 ],
 "PIXEL SIZE": [
  "Размер пикселя",
  "像素尺寸"
 ],
 "CAMERA SETTINGS": [
  "Настройки камеры",
  "相机设置"
 ],
 "DATA ACQUISITION": [
  "Сбор данных",
  "数据采集"
 ],
 "ACTIVATION LASER": [
  "Лазер активации",
  "激活激光器"
 ],
 "DURATION": [
  "Длительность",
  "持续时间"
 ],
 "MS": [
  "мс",
  "毫秒"
 ],
 "EVERY": [
  "Каждые",
  "每隔"
 ],
 "CAPTURE SMLM IMAGE": [
  "Снять SMLM",
  "采集 SMLM 图像"
 ],
 "DATA PROCESSING": [
  "Обработка данных",
  "数据处理"
 ],
 "INTENSITY THRESHOLD": [
  "Порог интенсивности",
  "强度阈值"
 ],
 "PROCESS SMLM IMAGE": [
  "Обработать SMLM",
  "处理 SMLM 图像"
 ],
 "DRIFT CORRECTION": [
  "Коррекция дрейфа",
  "漂移校正"
 ],
 "EXPOSURE TIME": [
  "Выдержка",
  "曝光时间"
 ],
 "VISUALISING YOUR SAMPLE": [
  "Просмотр образца",
  "观察样品"
 ],
 "OBJECTIVE LENS": [
  "Объектив",
  "物镜"
 ],
 "PIXEL ARRAYS": [
  "Матрицы пикселей",
  "像素阵列"
 ],
 "MULTICHANNEL IMAGES": [
  "Многоканальные снимки",
  "多通道图像"
 ],
 "Excitation–emission: example for viewing GFP": [
  "Возбуждение и излучение GFP",
  "GFP 激发与发射示例"
 ],
 "RFP FILTER": [
  "Фильтр RFP",
  "RFP 滤片"
 ],
 "PINHOLE = 1.0 AU": [
  "Диафрагма 1,0 AU",
  "针孔 1.0 AU"
 ],
 "PINHOLE = OPEN": [
  "Диафрагма открыта",
  "针孔全开"
 ],
 "PINHOLE = 0.4 AU (closed)": [
  "Диафрагма 0,4 AU",
  "针孔 0.4 AU"
 ],
 "When ready close this window to continue.": [
  "Закройте это окно для продолжения.",
  "关闭此窗口继续。"
 ],
 "Lower (6%) STED laser intensity": [
  "Малая мощность STED (6%)",
  "低 STED 激光强度（6%）"
 ],
 "Higher (35%) STED laser intensity": [
  "Высокая мощность STED (35%)",
  "高 STED 激光强度（35%）"
 ],
 "(with autoscale)": [
  "(автомасштаб)",
  "（自动缩放）"
 ],
 "Channel 3 3D image projection and rotation.": [
  "Канал 3. Проекция и вращение объёмного изображения.",
  "通道 3 三维图像投影与旋转。"
 ],
 "Important Points:": [
  "Обратите внимание",
  "注意事项"
 ],
 "The plane of the optical section is the x,y plane.": [
  "Плоскость оптического среза совпадает с плоскостью XY.",
  "光学切片位于 XY 平面。"
 ],
 "SNAPSHOT": [
  "Снимок",
  "快照"
 ],
 "AUTO BRIGHTNESS": [
  "Автояркость",
  "自动亮度"
 ],
 "& CONTRAST": [
  "и контраст",
  "与对比度"
 ],
 "IMAGE TILT CORRECTION": [
  "Коррекция наклона",
  "图像倾斜校正"
 ],
 "SURFACE": [
  "Поверхность",
  "表面"
 ],
 "CROSS SECTION": [
  "Сечение",
  "截面"
 ],
 "DYNAMIC FOCUS": [
  "Динамич. фокус",
  "动态聚焦"
 ],
 "TILT CORRECTION": [
  "Коррекция наклона",
  "倾斜校正"
 ],
 "CENTRE STAGE": [
  "В центр столика",
  "样品台居中"
 ],
 "CENTRE FEATURE": [
  "В центр объекта",
  "目标居中"
 ],
 "ROTATION": [
  "Поворот",
  "旋转"
 ],
 "STAGE Z": [
  "Столик Z",
  "样品台 Z"
 ],
 "e beam view": [
  "Электронный пучок",
  "电子束视图"
 ],
 "navigation photo": [
  "Обзорный снимок",
  "导航照片"
 ],
 "ion beam view": [
  "Ионный пучок",
  "离子束视图"
 ],
 "CCD view": [
  "Камера ПЗС",
  "CCD 视图"
 ],
 "AUTO BRIGHTNESS & CONTRAST": [
  "Автояркость и контраст",
  "自动亮度与对比度"
 ],
 "DELETE PATTERN": [
  "Убрать шаблон",
  "删除图案"
 ],
 "hr": [
  "ч",
  "小时"
 ],
 "sec": [
  "с",
  "秒"
 ],
 "REMAINING TIME": [
  "Осталось",
  "剩余时间"
 ],
 "Pt Needle": [
  "Игла Pt",
  "铂沉积针"
 ],
 "PATTERN CONTROL": [
  "Обработка по шаблону",
  "图案控制"
 ],
 "SUM SIGNAL": [
  "Суммарный сигнал",
  "总信号"
 ],
 "PHOTODIODE": [
  "Фотодиод",
  "光电二极管"
 ],
 "MOTOR": [
  "Привод",
  "电机"
 ],
 "Image cross section": [
  "Профиль сечения",
  "图像截面"
 ],
 "FREQUENCY": [
  "Частота",
  "频率"
 ],
 "TO": [
  "До",
  "至"
 ],
 "INTEGRAL GAIN": [
  "Интегральное усиление",
  "积分增益"
 ],
 "SET POINT": [
  "Уставка",
  "设定值"
 ],
 "TARGET AMPLITUDE": [
  "Заданная амплитуда",
  "目标振幅"
 ],
 "Close this window and set an initial value.": [
  "Закройте окно и задайте начальное значение.",
  "关闭窗口并设置初值。"
 ],
 "Well done!": [
  "Готово!",
  "完成！"
 ],
 "You finished the AFM's": [
  "Вы завершили задание АСМ",
  "已完成原子力显微镜实验"
 ],
 "When ready, you can:": [
  "Дальнейшие действия",
  "下一步"
 ],
 "Close this window and continue collecting images.": [
  "Закрыть окно и продолжить съёмку.",
  "关闭此窗口并继续采集图像。"
 ],
 "Retake the activity.": [
  "Повторить задание",
  "重新练习"
 ],
 "Go back to My Scope": [
  "Вернуться в MyScope",
  "返回 MyScope"
 ],
 "Minimised Maps": [
  "Миниатюры карт",
  "元素图缩略图"
 ],
 "BSE Image": [
  "Снимок BSE",
  "背散射图像"
 ],
 "Choose and insert sample": [
  "Выберите и установите образец",
  "选择并装入样品"
 ],
 "Detection Rate History": [
  "Скорость регистрации во времени",
  "探测率变化"
 ],
 "Voltage History": [
  "Напряжение во времени",
  "电压变化"
 ],
 "Pulse Voltage": [
  "Амплитуда импульса",
  "脉冲电压"
 ],
 "Mass Spectrum": [
  "Масс-спектр",
  "质谱"
 ],
 "LOAD LOCK": [
  "Шлюз",
  "进样室"
 ],
 "BUFFER": [
  "Буферная камера",
  "缓冲室"
 ],
 "ANALYSIS": [
  "Анализ",
  "分析"
 ],
 "FLIGHT LENGTH": [
  "Длина пролёта",
  "飞行距离"
 ],
 "ELAPSED TIME": [
  "Прошло времени",
  "已用时间"
 ],
 "HOURS MIN": [
  "Часы Минуты",
  "小时 分钟"
 ],
 "TOTAL IONS": [
  "Всего ионов",
  "离子总数"
 ],
 "DETECTOR EFFICIENCY": [
  "Эффективность детектора",
  "探测效率"
 ],
 "ALIGN SAMPLE": [
  "Юстировка образца",
  "样品对中"
 ],
 "ALIGN LASER": [
  "Юстировка лазера",
  "激光对中"
 ],
 "RECONSTRUCT": [
  "Реконструкция",
  "重建"
 ],
 "FINISH": [
  "Завершить",
  "结束"
 ],
 "Congratulations, you have completed the APT simulator!": [
  "Практикум по атомно-зондовой томографии завершён.",
  "已完成原子探针断层扫描练习。"
 ],
 "Go to MyScope": [
  "В MyScope",
  "前往 MyScope"
 ],
 "Close this popup and proceed to Reconstruction.": [
  "Закройте окно и перейдите к реконструкции.",
  "关闭弹窗，开始重建。"
 ],
 "Select an ICF and a K Factor to visualise.": [
  "Для просмотра выберите коэффициенты ICF и K.",
  "选择 ICF 和 K 系数以查看重建结果。"
 ]
})
 Object.assign(common,{
 "Light and Fluorescence microscopy includes a complex series of operational modes that you can select from the panel at the lower left. We suggest that you start with Set-up and Brightfield, but you are able to choose whichever mode you wish to explore. Samples and microscope structure will change to reflect the different applications of the various modes.": [
  "Выберите режим микроскопии на панели слева внизу. Рекомендуем начать с настройки микроскопа в светлом поле. При переключении режима меняются образец и оптическая схема.",
  "在左下方的面板选择观察模式。建议先练习明场显微镜的调节。切换模式时，样品和光路也会随之改变。"
 ],
 "This is a sample from an igneous rock made up of predominantly silicate minerals, with accessory oxide and sulphide minerals.": [
  "В этом образце магматической породы преобладают силикаты. В небольших количествах встречаются оксиды и сульфиды.",
  "该火成岩样品以硅酸盐矿物为主，含少量氧化物和硫化物。"
 ],
 "A backscattered compositional image has been acquired as the first step in the mapping process.": [
  "Перед картированием получено изображение в обратнорассеянных электронах. Контраст отражает различия в составе.",
  "开始元素面扫描前，已获取反映成分差异的背散射电子图像。"
 ],
 "mode to identify the elements of an area/region of analytical interest in the sample.": [
  ", чтобы определить элементный состав выбранного участка образца.",
  "模式，分析样品所选区域的元素组成。"
 ],
 "to choose a point of analytical interest in the sample and begin the microanalysis.": [
  ", чтобы указать точку на образце и начать микроанализ.",
  "模式，指定样品上的分析点并开始微区分析。"
 ],
 "to vent the chamber, load the samples onto the stage and shut the chamber door immediately.": [
  ", чтобы впустить воздух в камеру. Установите образцы на столик и сразу закройте дверцу.",
  "，向样品室通气。将样品放到样品台上，随即关好舱门。"
 ]
})
 const terms=Object.fromEntries(Object.entries(common).map(([k,a])=>[k.toLowerCase(),a[lang==='ru'?0:1]]))
 const optical={
 "camera": [
  "Камера",
  "相机"
 ],
 "halogen lamp": [
  "Галогенная лампа",
  "卤素灯"
 ],
 "mirror": [
  "Зеркало",
  "反射镜"
 ],
 "stage": [
  "Столик",
  "载物台"
 ],
 "field diaphragm": [
  "Полевая диафрагма",
  "视场光阑"
 ],
 "50/50 beam splitter": [
  "Светоделитель 50/50",
  "分束镜 50/50"
 ],
 "condenser": [
  "Конденсор",
  "聚光镜"
 ],
 "with lens": [
  "с линзой",
  "含透镜"
 ],
 "and aperture": [
  "и диафрагмой",
  "和光阑"
 ],
 "objective turret": [
  "Револьвер объективов",
  "物镜转换器"
 ],
 "eyepiece": [
  "Окуляр",
  "目镜"
 ],
 "polariser": [
  "Поляризатор",
  "起偏器"
 ],
 "analyser": [
  "Анализатор",
  "检偏器"
 ],
 "dichroic mirror": [
  "Дихроичное зеркало",
  "二向色镜"
 ],
 "mercury lamp or led": [
  "Ртутная лампа или LED",
  "汞灯或 LED"
 ],
 "filter": [
  "Фильтр",
  "滤光片"
 ],
 "h&e kidney sample": [
  "Срез почки (ГЭ)",
  "肾切片（HE 染色）"
 ],
 "cells": [
  "Клетки",
  "细胞"
 ],
 "rock": [
  "Порода",
  "岩石"
 ],
 "specimen": [
  "Образец",
  "样品"
 ],
 "fluorescence": [
  "Флуоресценция",
  "荧光"
 ],
 "objective": [
  "Объектив",
  "物镜"
 ],
 "excitation laser": [
  "Лазер возбуждения",
  "激发激光器"
 ],
 "sted laser": [
  "Лазер STED",
  "STED 激光器"
 ],
 "phaseplate": [
  "Фазовая пластинка",
  "相板"
 ],
 "dichroic / beamsplitters": [
  "Дихроичные делители",
  "二向色分束镜"
 ],
 "pinhole": [
  "Диафрагма",
  "针孔"
 ],
 "detector": [
  "Детектор",
  "探测器"
 ],
 "dic prisms": [
  "Призмы DIC",
  "DIC 棱镜"
 ],
 "dic prism": [
  "Призма DIC",
  "DIC 棱镜"
 ],
 "ring stop": [
  "Кольцевая диафрагма",
  "环形光阑"
 ],
 "lamp": [
  "Лампа",
  "光源"
 ],
 "beam splitter": [
  "Светоделитель",
  "分束镜"
 ],
 "unstained cultured cells": [
  "Клетки без окраски",
  "未染色培养细胞"
 ],
 "unstained cells": [
  "Неокрашенные клетки",
  "未染色细胞"
 ],
 "unstained cultured cells in glass dish": [
  "Неокрашенные клетки в чашке",
  "玻璃皿中的未染色培养细胞"
 ],
 "channel 3 3d image projection and rotation.": [
  "Канал 3. Поверните объёмную реконструкцию.",
  "通道 3。旋转三维重建图像。"
 ],
 "all channels 3d image projection and rotation.": [
  "Все каналы. Поверните объёмную реконструкцию.",
  "全部通道。旋转三维重建图像。"
 ]
}
 const seen=new WeakMap()
 function replace(n){
  let raw=n.data
  if(!raw||seen.get(n)===raw||!n.parentElement||n.parentElement.closest('script,style,textarea,code,noscript'))return
  let key=raw.trim().replace(/\s+/g,' ')
  if(!/[a-zA-Z]{2}/.test(key))return
  if(/^(?:TEM|SE|SEM|SAD|DIC|EDS|BSE|ICF|FEI|FIB|LUT|FFT|AFM|EBL|EBSD|STEM|PALM|HOPG|SMLM|ESEM|STED|STORM|APT|SPM|XRD|LFM|Leica|HT|Z-POS|DIC 40|min|mm|nm|kV|keV|MHz|kHz|rpm)$/.test(key))return
  let v=terms[key.toLowerCase()]
  const optic=optical[key.toLowerCase()]
  if(optic&&(n.parentElement.ownerSVGElement||key.endsWith('rotation.')))v=optic[lang==='ru'?0:1]
  const channel=key.match(/^CHANNEL (\d+)$/i),objective=key.match(/^(\d+x) (dry|oil) (NA .+)$/i)
  if(channel)v=(lang==='ru'?'Канал ':'通道 ')+channel[1]
  else if(objective)v=objective[1]+' '+(objective[2]==='oil'?(lang==='ru'?'масло':'油镜'):(lang==='ru'?'сух.':'干镜'))+' '+objective[3]
  else if(/^Ex \d+ Em/.test(key))v=key.replace('Ex',lang==='ru'?'Возб.':'激发').replace('Em',lang==='ru'?'Изл.':'发射')
  else if(/deg\/sec/.test(key))v=key.replace('deg/sec',lang==='ru'?'°/с':'°/秒')
  else if(/^(RFP|GFP|DAPI) \(/.test(key)||/^\d+(?:\.\d+)? ?[kµμ]?Hz/i.test(key))return
  else if(!v)v=phrases[key]
  if(typeof v!=='string'||!v||key===v)return
  let el=n.parentElement
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent
  if(el.childNodes.length===1&&!el.title)el.title=v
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
