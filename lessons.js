const lessons={
SEM:[
'Сканирующая электронная микроскопия|Scanning electron microscopy|扫描电子显微术',
'Вторичные электроны (SE) подчёркивают рельеф. В режиме BSE области с большим средним атомным номером часто светлее. Заряд и наклон тоже меняют яркость.|Secondary electrons (SE) highlight topography. In BSE, higher mean atomic number often gives brighter areas. Charging and tilt also affect brightness.|二次电子突出表面形貌。背散射模式下，平均原子序数较大的区域通常较亮。充电和倾角也会改变亮度。',
'Сравните SE и BSE одной области. Проверьте предполагаемый состав по EDS.|Compare SE and BSE at the same site. Check composition with EDS.|比较同一区域的 SE 和 BSE，用 EDS 核实成分。'],
TEM:[
'Просвечивающая электронная микроскопия|Transmission electron microscopy|透射电子显微术',
'В тонкой фольге контраст зависит от толщины и ориентации. В дифракции поликристалла множество ориентаций даёт кольца. При малых углах Rd ≈ Lλ.|Foil thickness and orientation affect contrast. Many crystallite orientations yield diffraction rings. At small angles Rd ≈ Lλ.|薄膜厚度和取向影响衬度。多晶的不同取向形成衍射环。小角度下 Rd ≈ Lλ。',
'Удвойте длину камеры L. Как изменится радиус одного и того же кольца?|Double camera length L. How does the radius of a given ring change?|相机长度加倍时，同一衍射环的半径如何变化？'],
XRD:[
'Рентгеновская дифракция|X-ray diffraction|X 射线衍射',
'Условие Брэгга 2d sin θ = λ связывает период плоскостей с углом. Ось сканирования показывает 2θ. Текстура меняет относительные интенсивности.|Bragg’s law 2d sin θ = λ relates plane spacing to angle. The scan axis shows 2θ. Texture changes relative intensities.|布拉格定律 2d sin θ = λ 描述晶面间距与角度的关系。横轴为 2θ。织构影响相对强度。',
'Сравните стекло и порошок Si. Найдите узкие пики и широкое гало.|Compare glass and Si powder. Locate sharp peaks and a broad halo.|比较玻璃和硅粉，找出尖峰和宽弥散峰。'],
EDS:[
'Энергодисперсионный анализ|Energy dispersive spectroscopy|能量色散谱',
'Энергия характеристических линий указывает на элемент. Перекрытие пиков и поглощение искажают оценку состава.|Characteristic line energies indicate elements. Peak overlap and absorption bias composition estimates.|特征谱线能量用于识别元素。峰重叠和吸收会影响定量结果。',
'Сравните карты Ca и Si. Где их сигнал совпадает? Проверьте спектр области.|Compare Ca and Si maps. Where do they overlap? Check the local spectrum.|比较钙和硅分布图，查看重叠区的局部能谱。'],
SPM:[
'Сканирующая зондовая микроскопия|Scanning probe microscopy|扫描探针显微术',
'В АСМ обратная связь меняет высоту зонда при сканировании. Конечный радиус острия расширяет узкие выступы.|AFM feedback adjusts probe height during scanning. Finite tip radius broadens narrow features.|原子力显微镜通过反馈调整探针高度，有限的针尖半径使窄凸起变宽。',
'Сопоставьте прямой и обратный ход. Сдвиг границ может указывать на запаздывание.|Compare trace and retrace. Edge shifts can reveal feedback lag.|比较正反扫描。边缘偏移可能说明反馈滞后。'],
FIB:[
'Сфокусированный ионный пучок|Focused ion beam|聚焦离子束',
'Ионы распыляют материал. При серийных срезах SEM регистрирует открывшуюся поверхность. Переосаждение скрывает границы.|Ions sputter material. In serial sectioning SEM records each exposed face. Redeposition can obscure boundaries.|离子溅射材料。连续切片时用 SEM 记录新表面，再沉积会掩盖边界。',
'Найдите полосы вдоль направления травления. Проследите их на соседних срезах.|Look for streaks along milling direction. Follow them across adjacent slices.|找出沿铣削方向的条纹，比较相邻切片。'],
APT:[
'Атомно-зондовая томография|Atom probe tomography|原子探针断层扫描',
'Время пролёта иона связано с отношением массы к заряду. Координаты детектора и порядок испарения используют для реконструкции.|Flight time depends on mass to charge ratio. Detector positions and evaporation order support reconstruction.|飞行时间取决于质荷比。利用探测位置和蒸发顺序重建结构。',
'Сопоставьте карту атомов с профилем концентрации через границу.|Compare the atom map with a concentration profile across an interface.|将原子图与穿过界面的浓度剖面比较。'],
LM:[
'Конфокальная микроскопия|Confocal microscopy|共聚焦显微术',
'Диафрагма подавляет внефокусный свет. При уменьшении отверстия оптический срез становится тоньше, а сигнал слабее.|The pinhole rejects out-of-focus light. A smaller aperture yields a thinner optical section and a weaker signal.|针孔抑制离焦光。缩小针孔使光学切片更薄，信号更弱。',
'Проверьте отдельные каналы перед интерпретацией совмещённого изображения.|Inspect individual channels before interpreting a merged view.|解读叠加图像之前检查各个通道。']}
const quizzes={
SEM:['Какой сигнал чаще используют для изучения рельефа?|Which signal is usually used for surface relief?|通常用哪种信号观察表面形貌？','SE','BSE',0],
TEM:['Если L увеличилась вдвое при том же напряжении, как изменился радиус кольца?|If L doubles at fixed voltage, what happens to ring radius?|电压不变，L 加倍，环半径如何变化？','× 0.5','× 2',1],
XRD:['На какой угол θ указывает пик при 2θ = 60°?|What is θ for a peak at 2θ = 60°?|当峰位 2θ = 60° 时，θ 是多少？','30°','60°',0],
EDS:['Что сравнивают с табличной энергией линии?|What is compared to the tabulated line energy?|将什么与标准谱线能量对比？','Высоту пика|Peak height|峰高','Положение пика|Peak position|峰位',1],
SPM:['Как более тупое остриё меняет видимую ширину выступа?|How does a blunter tip affect apparent feature width?|较钝的针尖如何影响凸起的表观宽度？','Увеличивает|Increases|增大','Уменьшает|Decreases|减小',0],
FIB:['Что происходит с числом ионов при удвоении времени и том же токе?|What happens to ion count if time doubles at fixed current?|电流不变，时间加倍，离子数如何变化？','× 1','× 2',1],
APT:['Какой ион прилетит раньше при одинаковых U и L?|Which ion arrives earlier at the same U and L?|相同电压和距离下哪种离子先到达？','¹²C⁺','⁵⁶Fe⁺',0],
LM:['Как изменится сигнал при уменьшении конфокальной диафрагмы?|What happens to signal as the pinhole shrinks?|缩小共聚焦针孔时信号如何变化？','Усилится|Stronger|增强','Ослабнет|Weaker|减弱',1]
}
function quiz(){
 const [question,a,b,answer]=quizzes[method]
 const box=document.createElement('div')
 box.innerHTML='<h3>'+t('Самопроверка|Quick check|自测')+'</h3><p>'+t(question)+'</p><button>'+t(a)+'</button><button>'+t(b)+'</button><strong aria-live="polite"></strong>'
 box.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>{
 box.querySelector('strong').textContent=t(i===answer?'Верно|Correct|正确':'Попробуйте ещё раз|Try again|请再试一次')
 })
 right.append(box)
}
