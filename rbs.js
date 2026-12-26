// Single hard collision, normal incidence. Mass numbers approximate isotopic masses.
// Depth-independent stopping and Z² weights are teaching approximations.
const RBS=(()=>{
 const atoms={C:[6,12],N:[7,14],O:[8,16],Al:[13,27],Si:[14,28],Ti:[22,48],Fe:[26,56],Ni:[28,59],Cu:[29,63],Ga:[31,69],Ge:[32,74],Ag:[47,107],W:[74,184],Au:[79,197]}
 const samples={SiC:{Si:1,C:1},GaN:{Ga:1,N:1},TiNx:{Ti:1,N:1},TiOx:{Ti:1,O:1},SiO2:{Si:1,O:2},Al2O3:{Al:2,O:3},GaAs:{Ga:1,As:1},...Object.fromEntries(Object.keys(atoms).map(e=>[e,{[e]:1}]))}
 atoms.As=[33,75]
 function factor(m,M,angle){
  const a=angle*Math.PI/180
  return ((Math.sqrt(M*M-m*m*Math.sin(a)**2)+m*Math.cos(a))/(m+M))**2
 }
 function spectrum({beam,E,angle,fwhm,layers}){
  if(![1,4].includes(beam)||!(E>=100&&E<=10000&&angle>=100&&angle<=180&&fwhm>=1&&fwhm<=200)||!layers.length)return null
  let loss=0,exit=-1/Math.cos(angle*Math.PI/180),edges=[]
  const bins=Math.max(1200,Math.ceil(E*3/fwhm)),sigma=fwhm/2.35482,counts=new Float64Array(bins+1)
  for(const [index,{name,x,depth,stop}] of layers.entries()){
   if(!Object.hasOwn(samples,name)||!(depth>=0&&depth<=5000&&stop>0&&stop<=10))return null
   if(!depth)continue
   const comp={...samples[name]}
   if(name.endsWith('x')){
    if(!(x>0&&x<=2))return null
    comp[name==='TiNx'?'N':'O']=x
   }
   const total=Object.values(comp).reduce((a,b)=>a+b)
   for(const [symbol,n] of Object.entries(comp)){
    const [Z,M]=atoms[symbol],K=factor(beam,M,angle)
    const high=E*K-loss*(K+exit),low=high-depth*stop*(K+exit)
    if(low<=0)return null
    edges.push({layer:index+1,symbol,K,low,high})
    // Convolve a uniform energy interval with the detector Gaussian.
    const weight=n/total*Z*Z*depth/(high-low)
    const erf=v=>{
     const x=Math.abs(v),u=1/(1+.3275911*x)
     return Math.sign(v)*(1-(((((1.061405429*u-1.453152027)*u)+1.421413741)*u-.284496736)*u+.254829592)*u*Math.exp(-x*x))
    }
    for(let i=0;i<=bins;i++){
     const e=E*i/bins,s=sigma*Math.SQRT2
     counts[i]+=weight*.5*(erf((e-low)/s)-erf((e-high)/s))
    }
   }
   loss+=depth*stop
  }
  if(!edges.length)return null
  const peak=Math.max(...counts)
  if(!(peak>0&&Number.isFinite(peak)))return null
  return {edges,points:Array.from(counts,(c,i)=>[i*E/bins,100*c/peak])}
 }
 return {factor,spectrum,atoms,samples}
})()
if(typeof module!=='undefined')module.exports=RBS

function rbsUI(){
 $('.toolbar').textContent='RBS · '+t('Модель двух слоёв|Two-layer model|双层模型')
 const materials=Object.keys(RBS.samples)
 const select=(id,label,keys,val)=>'<label>'+t(label)+'<select id="'+id+'">'+options(keys,val)+'</select></label>'
 left.innerHTML='<button class="primary" id="transport">'+t('3D · Траектории|3D · Trajectories|3D · 轨迹')+' →</button><button class="primary" id="advanced">'+t('Слои и карта E–θ|Layers and E–θ map|多层与能量角度图')+' →</button><h2>'+t('Пучок и детектор|Beam and detector|离子束与探测器')+'</h2>'+
 select('ion','Ион|Ion|离子',['⁴He','¹H'],'⁴He')+number('energy','E₀ (keV)',2000)+number('angle','θ (°)',170)+number('width','FWHM (keV)',15)+
 [0,1].map(i=>'<h3>'+t(i?'Подложка · срез|Substrate slice|衬底薄层':'Плёнка|Film|薄膜')+'</h3>'+
 select('layer'+i,'Состав|Material|材料',materials,i?'Si':'GaN')+number('ratio'+i,'x',1)+number('depth'+i,'d (nm)',i?300:80)+number('stop'+i,'S (keV/nm)',i?.2:.35)).join('')+
 '<button id="swap">'+t('Поменять слои местами|Swap layers|交换层序')+'</button><button id="defaults">'+t('Сброс|Reset|重置')+'</button>'
 right.innerHTML='<h2>'+t('Как читать спектр|Reading the spectrum|读谱')+'</h2><p>'+t('При упругом столкновении ион сохраняет долю K энергии. Чем тяжелее ядро, тем выше энергия поверхностного края при одинаковом угле. Потери на пути внутрь и обратно сдвигают сигнал глубинных атомов влево.|An elastic collision retains a fraction K of the ion energy. A heavier nucleus gives a higher surface edge at the same angle. Energy lost on the inward and return paths shifts deeper signals left.|弹性碰撞后离子保留能量的比例为 K。散射角相同时，较重原子核对应较高的表面边能量。入射和出射路径上的能量损失使深层信号向左移动。')+'</p><h3>E = K E₀ − (K + sec β) Σ Sᵢdᵢ</h3><p>β = 180° − θ</p><p>'+t('Модель учебная. Нормальное падение, однократное рассеяние, массы приближены массовыми числами. Задайте постоянное торможение S для каждого слоя. Значения по умолчанию условные. Вес пропорционален атомной доле и Z² при равной атомной плотности. Ширина детектора задана на полувысоте.|Teaching model. Normal incidence, single scattering and approximate mass numbers. Supply constant stopping S for each layer. Defaults are illustrative. Weights scale with atomic fraction and Z² at equal atomic density. FWHM sets detector broadening.|教学模型采用法向入射、单次散射及近似质量数。请为各层指定恒定阻止本领 S，默认值仅供演示。假设原子密度相同，权重与原子分数和 Z² 成正比。半高全宽表示探测器展宽。')+'</p><h3>'+t('Задание|Exercise|练习')+'</h3><p>'+t('Удвойте толщину GaN. Сравните сдвиг края Si и положение края Ga. Затем поменяйте слои местами.|Double the GaN thickness. Compare the Si edge shift with the Ga edge. Then swap layers.|将 GaN 厚度加倍。比较 Si 和 Ga 边的移动，然后交换层序。')+'</p>'
 view.innerHTML='<h2>'+t('Резерфордовское обратное рассеяние|Rutherford backscattering|卢瑟福背散射')+'</h2><p id="stack"></p><canvas width="900" height="490"></canvas><div class="row"><strong>E (keV)</strong><span id="probe"></span><button id="csv">↓ CSV</button></div><div id="edges"></div><p>'+t('Вертикальная ось — относительный выход от 0 до 100. Энергии границ даны до уширения. Не используйте для количественного анализа.|Vertical axis shows relative yield from 0 to 100. Edges precede broadening. Not for quantitative analysis.|纵轴为相对产额（0 至 100）。表中能量未展宽。请勿用于定量分析。')+'</p><p>RBS · PowerMEIS / UFRGS · tars.if.ufrgs.br</p>'
 const val=id=>+$('#'+id).value
 let result,params
 const project=projectCapture($('#csv').parentElement,'rbsProject',()=>result&&
  ProjectAnalysis.capture('rbs',$('#stack').textContent,params,ProjectAnalysis.rbs(params,result)))
 function draw(){
  const layers=[0,1].map(i=>{
   const name=$('#layer'+i).value
   $('#ratio'+i).parentElement.style.display=name.endsWith('x')?'':'none'
   return {name,x:val('ratio'+i),depth:val('depth'+i),stop:val('stop'+i)}
  })
  params={layers,E:val('energy'),angle:val('angle'),fwhm:val('width'),beam:$('#ion').selectedIndex?1:4}
  result=RBS.spectrum(params)
  $('#stack').textContent=layers.map(l=>l.name.replace('x',l.x)+' · '+l.depth+' nm').join(' → ')
  $('#probe').textContent='';project.disabled=$('#csv').disabled=!result
  plot(result?.points||[],0,result?val('energy'):0,true)
  if(!result){$('#edges').textContent=t('Проверьте параметры. E₀ 100–10000, θ 100–180°, FWHM 1–200, d 0–5000, 0 < S ≤ 10, 0 < x ≤ 2. При больших потерях уменьшите толщину.|Check E₀ 100–10000, θ 100–180°, FWHM 1–200, d 0–5000, 0 < S ≤ 10, 0 < x ≤ 2. For excessive loss reduce thickness.|检查 E₀ 100–10000、θ 100–180°、FWHM 1–200、d 0–5000、0 < S ≤ 10、0 < x ≤ 2。能损过大时请降低厚度。');return}
  const ctx=$('canvas').getContext('2d')
  ctx.font='bold 17px Segoe UI'
  result.edges.forEach((edge,i)=>{
   const x=45+800*edge.high/val('energy')
   ctx.fillStyle=edge.layer===1?'#007d7c':'#b15720'
   ctx.fillRect(x,26+i*21,1,418-i*21)
   ctx.fillText(edge.layer+' · '+edge.symbol,x+4,39+i*21)
  })
  $('#edges').innerHTML='<table><tr><th>'+t('Слой|Layer|层')+'</th><th>'+t('Элемент|Element|元素')+'</th><th>K</th><th>E min (keV)</th><th>E max (keV)</th></tr>'+result.edges.map(r=>'<tr><td>'+r.layer+'</td><td>'+r.symbol+'</td><td>'+r.K.toFixed(5)+'</td><td>'+r.low.toFixed(2)+'</td><td>'+r.high.toFixed(2)+'</td></tr>').join('')+'</table>'
 }
 $('canvas').onpointermove=e=>{
  if(!result)return
  const idx=Math.round((900*e.offsetX/e.target.clientWidth-45)*(result.points.length-1)/800)
  const point=result.points[idx]
  $('#probe').textContent=point?point[0].toFixed(1)+' keV · '+point[1].toFixed(2)+' %':''
 }
 $('#csv').onclick=()=>{
  if(!result)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['energy_keV,relative_yield_percent\n'+result.points.map(p=>p.join(',')).join('\n')],{type:'text/csv'}))
  a.download='RBS.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('#swap').onclick=()=>{
  for(const id of ['layer','ratio','depth','stop']){
   const a=$('#'+id+'0'),b=$('#'+id+'1')
   ;[a.value,b.value]=[b.value,a.value]
  }
  draw()
 }
 $('#defaults').onclick=rbsUI;$('#advanced').onclick=ionUI;$('#transport').onclick=transportUI
 left.querySelectorAll('input,select').forEach(el=>el.oninput=draw)
 draw()
}
