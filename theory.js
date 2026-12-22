function theoryUI(){
 const chapters=[
 ['Геометрия SAED|SAED geometry|选区衍射几何','В задней фокальной плоскости объектива собираются пучки, рассеянные под одинаковым углом. Дифракционная линза переносит картину на детектор. Прямому пучку соответствует начало координат 000. Измерьте расстояние R до выбранного пятна. Увеличение эффективной длины камеры L раздвигает пятна, хотя структура образца остаётся прежней.|The back focal plane brings together rays scattered at the same angle. The diffraction lens projects this pattern onto the detector. Measure R from the direct beam 000 to a reflection. Increasing effective camera length L moves spots apart without changing the crystal.|物镜后焦面汇聚沿相同方向散射的电子。衍射透镜将图样投影到探测器上。从透射斑 000 量出反射斑半径 R。增大有效相机长度 L 会拉开斑点间距，晶体结构并未改变。'],
 ['Обратная решётка|Reciprocal lattice|倒易点阵','Векторы обратной решётки перпендикулярны соответствующим семействам плоскостей. В соглашении без 2π длина g равна 1/d. Для кубической ячейки отношение радиусов приближённо равно отношению корней из сумм квадратов индексов. Проверьте также углы и систематические погасания.|A reciprocal vector is normal to its family of planes. Without the 2π convention its length is 1/d. For cubic crystals, radii approximately scale with the square root of the sum of squared indices. Check angles and systematic absences too.|倒易矢量垂直于对应晶面族。采用无 2π 的约定时，其长度为 1/d。立方晶体的斑点半径近似正比于指数平方和的平方根。还需核对夹角与系统消光。'],
 ['Ось зоны|Zone axis|晶带轴','Для известной оси [uvw] отберите отражения нулевой зоны по закону hu + kv + lw = 0. Для неизвестной оси проиндексируйте два неколлинеарных пятна по длинам и углу между ними. Векторное произведение двух троек индексов даёт индексы оси с точностью до множителя. Проверьте результат на третьем пятне.|For a known axis [uvw], retain zero-order reflections satisfying hu + kv + lw = 0. For an unknown axis, index two non-collinear spots using lengths and their angle. The cross product of the two index triples gives zone indices up to a common factor. Test a third spot.|已知晶带轴 [uvw] 时，零级反射满足 hu + kv + lw = 0。未知晶带轴时，根据长度和夹角标定两个不共线的斑点，对两组指数作叉积并约去公因子。用第三个斑点验证。'],
 ['Зоны Лауэ|Laue zones|劳厄区','Нулевая зона содержит узлы плоскости обратной решётки, проходящей через начало координат перпендикулярно пучку. Соседние слои дают зоны высших порядков. Если на снимке видны дуги дополнительных отражений, отделите их перед индексацией плоской сетки.|The zero-order zone contains reciprocal points in the plane through the origin normal to the beam. Neighbouring layers produce higher-order zones. Separate any arcs of extra spots before fitting a planar lattice.|零级劳厄区由通过原点且垂直于入射束的倒易平面上的点构成。相邻层产生高级劳厄区。拟合平面点阵前，请分离额外反射形成的弧线。'],
 ['Линии Кикучи|Kikuchi lines|菊池线','После диффузного рассеяния часть электронов удовлетворяет условию Брэгга. Возникают пары линий, связанные с плоскостями кристалла. При наклоне следите за пересечениями полос для поиска ориентации. Эти линии не следует отмечать как точечные рефлексы.|Some diffusely scattered electrons satisfy Bragg conditions, giving pairs of lines associated with crystal planes. Follow band intersections during tilt to locate an orientation. Exclude these lines from spot detection.|部分漫散射电子满足布拉格条件，形成与晶面对应的成对线条。倾转时可根据带的交点寻找取向。不要将这些线当作衍射斑点。'],
 ['Кольца и калибровка|Rings and calibration|衍射环与标定','Множество случайно ориентированных зёрен даёт кольца. Для эталона измерьте несколько радиусов и вычислите R·d. При малых углах значения должны быть близки. Проверьте эллиптичность и положение центра. Для неизвестного образца сохраните условия съёмки эталона.|Many randomly oriented grains form rings. Multiply several reference radii by their d spacings. At small angles R·d should be nearly constant. Inspect ellipticity and centering. Keep acquisition settings fixed for the unknown.|大量随机取向晶粒形成衍射环。用标样各环半径乘以对应晶面间距。小角度时 R·d 应近似恒定。检查椭圆畸变和中心位置，测量未知样品时保持采集条件不变。'],
 ['Сходящийся пучок|Convergent beam|会聚束衍射','В CBED диапазон направлений падающих электронов превращает пятна в диски. Внутренний рисунок дисков чувствителен к симметрии, толщине и динамическому рассеянию. Для автоматической разметки используйте снимок с разделёнными точками SAED.|In CBED the range of incident directions spreads spots into discs. Their internal structure depends on symmetry, thickness and dynamical scattering. Use a pattern with isolated SAED spots for automatic marking.|会聚束电子衍射中，入射方向的角度范围使斑点展宽为圆盘。盘内结构与对称性、厚度和动力学散射有关。自动标记请使用斑点分离的选区衍射图。'],
 ['Проверка состава|Cross-checking composition|成分核验','При близких параметрах ячейки разные материалы дают почти одинаковую геометрию. Сравните состав по EDS или RBS, проверьте фазовый состав по XRD. Учитывайте, что методы могут зондировать разные объёмы образца.|Different materials with similar unit cells can produce nearly identical geometries. Check elements with EDS or RBS and phases with XRD. These methods may sample different volumes.|晶胞参数接近的材料可产生几乎相同的衍射几何。用 EDS 或 RBS 核验元素组成，用 XRD 核验物相。注意各方法的取样体积可能不同。']
 ]
 left.innerHTML='<h2>'+t('Электронография|Electron diffraction|电子衍射')+'</h2>'+chapters.map(([name],i)=>'<button data-ch="'+i+'">'+(i+1)+' · '+t(name)+'</button>').join('')+'<p>DoITPoMS · University of Cambridge</p><a target="_blank" href="https://www.doitpoms.ac.uk/tlplib/diffraction-patterns/printall.php">'+t('Оригинал в сети ↗|Online source ↗|在线原文 ↗')+'</a>'
 view.innerHTML='<h2 id="lesson"></h2><p id="body"></p><canvas width="900" height="355"></canvas><h3>2θ = atan(R/L) · d = λₑ / (2 sin θ)</h3><p id="exact"></p><h3>R · d ≈ λₑ · L</h3><p id="small"></p>'
 right.innerHTML='<h2>'+t('Измерение пятна|Spot measurement|斑点测量')+'</h2>'+number('volts','U (kV)',200)+number('len','L (mm)',500)+number('rad','R (mm)',4)+'<h3>'+t('Два отражения|Two reflections|两个反射')+'</h3><label>h k l<input id="a1" value="1 1 1"></label><label>h k l<input id="a2" value="1 1 -1"></label><p id="axis"></p><button class="primary" id="practice">'+t('К электронограммам|Open patterns|查看衍射图')+'</button><p>'+t('Введите целые индексы через пробел. Полученная ось определена с точностью до знака.|Separate integer indices with spaces. The zone axis is defined up to sign.|用空格分隔整数指数。晶带轴方向可取反。')+'</p>'
 function open(i){
  $('#lesson').textContent=t(chapters[i][0]);$('#body').textContent=t(chapters[i][1])
  left.querySelectorAll('button').forEach((el,j)=>el.classList.toggle('on',j===i))
 }
 left.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>open(i))
 $('#practice').onclick=()=>{page=4;render()}
 function update(){
  const U=+$('#volts').value,L=+$('#len').value,R=+$('#rad').value
  const indices=id=>$(id).value.trim().split(/\s+/).map(Number)
  const a=indices('#a1'),b=indices('#a2')
  const axis=[a,b].every(p=>p.length===3&&p.every(x=>Number.isInteger(x)&&Math.abs(x)<=100))&&Crystal.zone(a,b)
  $('#axis').textContent=axis?'[ '+axis.join(' ')+' ]':t('Нужны два неколлинеарных отражения.|Enter two non-collinear reflections.|请输入两个不共线的反射。')
  const c=$('canvas').getContext('2d');c.clearRect(0,0,900,355)
  $('#small').textContent=''
  if(![U,L,R].every(x=>x>0&&Number.isFinite(x))){$('#exact').textContent=t('Введите положительные значения.|Enter positive values.|请输入正数。');return}
  const lambda=wavelength(U),angle=Math.atan(R/L),d=lambda/(2*Math.sin(angle/2)),approx=lambda*L/R
  $('#exact').textContent='λₑ = '+lambda.toFixed(5)+' Å · 2θ = '+(angle*180/Math.PI).toFixed(4)+'° · d = '+d.toFixed(5)+' Å'
  $('#small').textContent='d ≈ '+approx.toFixed(5)+' Å · Δ = '+(100*Math.abs(approx/d-1)).toFixed(4)+' %'
  c.font='20px Segoe UI';c.lineWidth=3
  const line=(x,y,u,v,col)=>{c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  const dy=145*R/(R+L*.004)
  line(80,202,795,202,'#738eae');line(110,202,780,202-dy,'#1268ff');line(780,28,780,285,'#007d7c')
  c.fillStyle='#10264a';c.fillText('L = '+L+' mm',370,235);c.fillText('R',800,202-dy/2);c.fillText('000',798,224);c.fillText('2θ',240,190)
  for(const [x,y] of [[110,202],[780,202],[780,202-dy]]){c.beginPath();c.arc(x,y,7,0,7);c.fill()}
  c.fillText(t('Схема без соблюдения масштаба|Schematic, not to scale|示意图，未按比例绘制'),40,322)
 }
 right.querySelectorAll('input').forEach(el=>el.oninput=update)
 open(0);update()
}
