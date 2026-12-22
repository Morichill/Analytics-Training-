// Cubic powder families. Lattice constants in Å, approximate room-temperature values.
const phases={
 Si:[5.431,'D'],Ge:[5.658,'D'],C:[3.567,'D'],Al:[4.0495,'F'],Cu:[3.615,'F'],
 Ni:[3.524,'F'],Ag:[4.086,'F'],Au:[4.078,'F'],Pt:[3.924,'F'],Pd:[3.89,'F'],
 'α-Fe':[2.8665,'I'],W:[3.165,'I'],Mo:[3.147,'I'],Cr:[2.885,'I'],Ta:[3.306,'I'],
 MgO:[4.212,'F'],NaCl:[5.64,'F'],TiN:[4.24,'F'],TiC:[4.327,'F'],GaAs:[5.653,'F'],
 InP:[5.869,'F'],'3C-SiC':[4.36,'F'],KCl:[6.291,'F'],CaF2:[5.462,'F'],CeO2:[5.411,'F']
}
function reflections(material,lambda,kv,length){
 const [a,type]=phases[material],V=kv*1000
 const electron=12.2643/Math.sqrt(V*(1+0.97845e-6*V))
 const families=new Map()
 for(let h=1;h<=10;h++)for(let k=0;k<=h;k++)for(let l=0;l<=k;l++){
   let sum=h+k+l
   if(type==='I'?sum%2:(h-k)%2||(k-l)%2||(type==='D'&&h%2===0&&sum%4))continue
   let n=h*h+k*k+l*l,d=a/Math.sqrt(n)
   if(n>100)continue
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
if(typeof module!=='undefined')module.exports={reflections,rank}
