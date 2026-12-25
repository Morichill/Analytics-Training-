const tinBulk=Object.freeze({intercept:4.1925,slope:.0467,min:.605,max:.999})
const tinLattice=x=>tinBulk.intercept+tinBulk.slope*x

// Powder families. H = hexagonal close-packed basis or wurtzite. Lattice constants in Å, approximate room-temperature values.
const phases={
 // Nagakura et al., J. Appl. Cryst. (1975), 0.605 <= x <= 0.999
 'TiN₀.₇':[tinLattice(.7),'F'],'TiN₀.₈':[tinLattice(.8),'F'],'TiN₀.₉':[tinLattice(.9),'F'],
 'TiOx · S1017':[4.181,'F'],'TiOx · S1018':[4.164,'F'],
 Si:[5.431,'D'],Ge:[5.658,'D'],C:[3.567,'D'],Al:[4.0495,'F'],Cu:[3.615,'F'],
 Ni:[3.524,'F'],Ag:[4.086,'F'],Au:[4.078,'F'],Pt:[3.924,'F'],Pd:[3.89,'F'],
 'α-Fe':[2.8665,'I'],W:[3.165,'I'],Mo:[3.147,'I'],Cr:[2.885,'I'],Ta:[3.306,'I'],
 MgO:[4.212,'F'],NaCl:[5.64,'F'],TiN:[4.24,'F'],TiC:[4.327,'F'],GaAs:[5.653,'F'],
 InP:[5.869,'F'],'3C-SiC':[4.36,'F'],KCl:[6.291,'F'],CaF2:[5.462,'F'],CeO2:[5.411,'F'],
 // APS 7-ID lattice parameters and Kittel, Introduction to Solid State Physics, Table 3.
 'α-Sn':[6.4892,'D'],AlAs:[5.6605,'F'],AlP:[5.451,'F'],AlSb:[6.1355,'F'],
 'c-BN':[3.615,'F'],BP:[4.538,'F'],GaP:[5.4512,'F'],GaSb:[6.0959,'F'],
 InAs:[6.0584,'F'],InSb:[6.4794,'F'],'c-CdS':[5.832,'F'],'c-CdSe':[6.05,'F'],
 CdTe:[6.482,'F'],'c-ZnS':[5.42,'F'],PbS:[5.9362,'F'],PbTe:[6.462,'F'],
 'w-GaN':[3.189,'H',5.185],'w-CdS':[4.16,'H',6.756],'w-ZnS':[3.82,'H',6.26],
 Ca:[5.58,'F'],V:[3.03,'I'],Sr:[6.08,'F'],Nb:[3.30,'I'],Rh:[3.80,'F'],
 Ba:[5.02,'I'],Ir:[3.84,'F'],Pb:[4.95,'F'],Th:[5.08,'F'],
 Be:[2.27,'H',3.59],Mg:[3.21,'H',5.21],Sc:[3.31,'H',5.27],
 'α-Ti':[2.95,'H',4.68],Co:[2.51,'H',4.07],Zn:[2.66,'H',4.95],
 Y:[3.65,'H',5.73],'α-Zr':[3.23,'H',5.15],Ru:[2.71,'H',4.28],
 Cd:[2.98,'H',5.62],Hf:[3.19,'H',5.05],Re:[2.76,'H',4.46],Os:[2.74,'H',4.32],Tl:[3.46,'H',5.52]
}
function allowed(type,h,k,l){
 const sum=h+k+l
 if(type==='H')return !(l%2&&(h-k)%3===0)
 if(type==='I')return sum%2===0
 return (h-k)%2===0&&(k-l)%2===0&&(type!=='D'||h%2!==0||sum%4===0)
}
function reciprocal([a,type,c],h,k,l){
 return type==='H'?[h/a,(h+2*k)/(Math.sqrt(3)*a),l/c]:[h/a,k/a,l/a]
}
function wavelength(kv){
 const v=kv*1000
 return 12.2643/Math.sqrt(v*(1+0.97845e-6*v))
}
function cameraFromSpacing(d,radius,kv){
 if(![d,radius,kv].every(x=>Number.isFinite(x)&&x>0))return null
 const sine=wavelength(kv)/(2*d)
 if(!(sine>0&&sine<Math.SQRT1_2))return null
 const length=radius/Math.tan(2*Math.asin(sine))
 return Number.isFinite(length)&&length>0?{d,length}:null
}
function cameraPair(angle,radius,lambda,kv){
 if(![angle,lambda].every(x=>Number.isFinite(x)&&x>0)||angle>=180)return null
 return cameraFromSpacing(lambda/(2*Math.sin(angle*Math.PI/360)),radius,kv)
}
function calibrateCamera(pairs,{kv,lambda,scale,nominal,tolerance,input='angle'}){
 const spacing=input==='spacing'
 const settings=spacing?[kv,scale,nominal,tolerance]:[kv,lambda,scale,nominal,tolerance]
 if(!settings.every(x=>Number.isFinite(x)&&x>0)||tolerance>10)return {status:'settings'}
 const references=new Set(),radii=new Set(),rows=[]
 for(const {angle,d,radius,line} of pairs){
  const converted=radius*scale
  const estimate=spacing?cameraFromSpacing(d,converted,kv):cameraPair(angle,converted,lambda,kv)
  if(!estimate)return {status:'invalid',line}
  const reference=spacing?d:angle
  if(references.has(reference)||radii.has(radius))return {status:'duplicate',line}
  references.add(reference);radii.add(radius)
  rows.push({line,angle:spacing?undefined:angle,radius,converted,...estimate})
 }
 if(rows.length<3)return {status:'insufficient'}
 const ordered=rows.map(row=>row.length).sort((a,b)=>a-b),mid=(rows.length-1)/2
 const lower=ordered[Math.floor(mid)],upper=ordered[Math.ceil(mid)]
 const length=lower+(upper-lower)/2
 const agreeing=[]
 for(const row of rows){
  row.delta=(row.length/length-1)*100
  row.agrees=Math.abs(row.delta)<=tolerance
  if(row.agrees)agreeing.push(row.length)
 }
 const deviation=(length/nominal-1)*100
 const accepted=agreeing.length
 if(accepted<3||accepted<=rows.length/2)return {status:'disagree',rows,accepted}
 return {status:'calibrated',rows,length,deviation,accepted,min:Math.min(...agreeing),max:Math.max(...agreeing)}
}
function reflections(material,lambda,kv,length){
 const [a,type]=phases[material],hex=type==="H"
 const electron=wavelength(kv)
 const families=new Map()
 for(let h=hex?0:1;h<=10;h++)for(let k=0;k<=h;k++)for(let l=0;l<=(hex?10:k);l++){
   let limit=h*h+k*k+l*l+(hex?h*k:0)
   if(!limit||limit>100||!allowed(type,h,k,l))continue
   let d=1/Math.hypot(...reciprocal(phases[material],h,k,l)),n=d.toFixed(9)
   let hkl=[h,k,l].join(' ')
   if(families.has(n)){families.get(n).hkl+=' / '+hkl;continue}
   families.set(n,{hkl,d,angle:360/Math.PI*Math.asin(lambda/(2*d)),radius:length*Math.tan(2*Math.asin(electron/(2*d)))})
 }
 return [...families.values()].sort((a,b)=>b.d-a.d)
}
function rank(points,mode,params,tolerance){
 return Object.keys(phases).map(name=>{
  let lines=reflections(name,...params),errors=[]
  for(let x of [...new Set(points)]){
   let best=lines.filter(r=>Number.isFinite(r[mode])).sort((a,b)=>Math.abs(a[mode]-x)-Math.abs(b[mode]-x))[0]
   if(!best)continue
   let e=Math.abs(x-best[mode])/best[mode]*100
   if(e<=tolerance){errors.push(e);lines.splice(lines.indexOf(best),1)}
  }
  return {name,count:errors.length,error:errors.reduce((a,b)=>a+b,0)/errors.length}
 }).filter(r=>r.count).sort((a,b)=>b.count-a.count||a.error-b.error)
}
if(typeof module!=='undefined')module.exports={phases,allowed,reciprocal,wavelength,reflections,rank,tinBulk,tinLattice,cameraPair,calibrateCamera}
if(typeof window!=='undefined')window.crystalGeometry={phases,allowed,reciprocal,wavelength,tinBulk,tinLattice,cameraPair,calibrateCamera}
