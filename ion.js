// Planar single-scattering model. keV, nm, msr, atoms/nm³, degrees.
// Quadrature and weighted Monte Carlo use the same cross section and geometry.
const Ion=(()=>{
 const db=typeof module==='object'?require('./rbs.js'):RBS
 const physics=typeof module==='object'?require('./screened.js'):Screened
 const stopData=typeof module==='object'?require('./stopping.js'):Stopping
 const rad=Math.PI/180,e2=0.00143996455 // keV nm
 const requireRange=(x,a,b,k)=>{if(!Number.isFinite(x)||x<a||x>b)throw Error(k+' ∈ ['+a+', '+b+']');return x}
 const integer=(n,a,b,k)=>{if(!Number.isInteger(n))throw Error(k+' ∈ ℤ');return requireRange(n,a,b,k)}
 function parse(text){
  const pairs=text.trim().split(/\r?\n/).filter(s=>s.trim()&&!s.startsWith('#')).map(s=>s.trim().split(/[,;\s]+/).map(Number))
  if(pairs.length<2||pairs.some(([x,y,...rest],i)=>rest.length||!Number.isFinite(x)||!Number.isFinite(y)||y<0||x<0||(i&&x<=pairs[i-1][0])))throw Error('E₁ < E₂ < … ; Y ≥ 0')
  return pairs
 }
 function interp(table,x){
  let a=0,b=table.length-1
  if(x<table[0][0]||x>table[b][0])return null
  while(b-a>1){let i=(a+b)>>1;if(table[i][0]>x)b=i;else a=i}
  return table[a][1]+(x-table[a][0])*(table[b][1]-table[a][1])/(table[b][0]-table[a][0])
 }
 function cross(z,Z,m,M,E,theta){
  const ratio=m/M,q=Math.sqrt(1-(ratio*Math.sin(theta*rad))**2)
  // Rationalized lab expression stays finite at 180 degrees.
  return (z*Z*e2/(2*E)*(1-ratio*ratio)/(q-Math.cos(theta*rad)))**2/q
 }
 function components(layer){
  const formula=layer.name==='custom'?Object.fromEntries(layer.mix.trim().split(/\s+/).map(item=>{
   const [key,v,...extra]=item.split(':')
   if(extra.length||!Object.hasOwn(db.atoms,key))throw Error('Si:1 O:2')
   return [key,requireRange(+v,1e-6,1e4,key)]
  })):{...db.samples[layer.name]}
  if(!Object.keys(formula).length)throw Error('Si:1 O:2')
  if(['TiNx','TiOx'].includes(layer.name))formula[layer.name==='TiNx'?'N':'O']=requireRange(layer.x,.01,2,'x')
  const sum=Object.values(formula).reduce((a,b)=>a+b)
  return Object.entries(formula).map(([element,n])=>({element,Z:db.atoms[element][0],mass:db.atoms[element][1],fraction:n/sum}))
 }
 // CIAAW isotopic masses and fractions. Si uses normalized representative abundances.
 const isotopes={
  Ni:[[58,57.935342,.680769],[60,59.930785,.262231],[61,60.931055,.011399],[62,61.928345,.036345],[64,63.927966,.009256]],
  Si:[[28,27.976926535,.92255],[29,28.976494665,.04672],[30,29.9737701,.03073]]
 }
 function naturalSpecies(species){
  return species.flatMap(element=>{
   const distribution=isotopes[element.element]
   if(!distribution)return [element]
   return distribution.map(([number,mass,abundance])=>({...element,mass,number,fraction:element.fraction*abundance}))
  })
 }
 function simulate(p){
  const m=p.beam,z=m===4?2:1
  const screen=p.screening??(p.screen?'lecuyer':'rutherford')
  if(!['rutherford','lecuyer','moliere'].includes(screen))throw Error('σ')
  const sigma=screen==='moliere'?physics.evaluator(cross):cross
  if(![1,4].includes(m))throw Error('¹H / ⁴He')
  const E=requireRange(p.E,60,10000,'E₀'),alpha=requireRange(p.tilt,-75,75,'α'),inc=1/Math.cos(alpha*rad)
  const n=integer(p.bins,64,4096,'N'),na=integer(p.angles,1,100,'Nθ')
  const lo=requireRange(p.low,0,E,'Emin'),hi=requireRange(p.high,lo+1,E*2,'Emax'),dx=(hi-lo)/n
  const dose=requireRange(p.dose,1,1e16,'N₀'),omega=requireRange(p.omega,.001,100,'Ω')*.001
  const samples=integer(p.samples,8,200000,'Nᵣ')
  const mc=p.method==='MC',tof=p.detector==='TOF'
  requireRange(p.angle,91,180,'θ');requireRange(p.span,0,89,'Δθ')
  if(na>1&&p.span===0)throw Error('Δθ > 0')
  requireRange(p.res,.01,500,'FWHM')
  if(tof)requireRange(p.flight,.01,100,'L')
  requireRange(p.tail,0,500,'τ')
  integer(p.seed,1,4294967295,'seed')
  let seed=p.seed>>>0
  function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return ((seed>>>0)+.5)/4294967296}
  const normal=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
  integer(p.layers.length,1,12,'layers')
  const layers=p.layers.map(l=>{
   const elements=components(l)
   const species=p.natural?naturalSpecies(elements):elements
   const density=requireRange(l.density,.001,500,'ρ')
   requireRange(l.depth,.001,100000,'d')
   const custom=l.table?.trim()?parse(l.table):null
   const table=custom??(p.astar&&m===4?stopData.table(l.name,density):null)
   if(table&&table.some(([,s])=>s<=0))throw Error('S > 0')
   if(!table)requireRange(l.stop,.00001,50,'S')
   const bohr=p.bohr?4*Math.PI*(z*e2)**2*density*species.reduce((s,c)=>s+c.fraction*c.Z,0):0
   return {...l,table,range:table&&stopData.range(table,!custom),species,density,bohr}
  })
  if(!mc&&n*na*samples*layers.reduce((v,l)=>v+l.species.length,0)>80000000)throw Error('N × Nθ × Nᵣ ↑')
  const cost=layers.reduce((a,l,i)=>a+l.species.length*(1+i),0)*na*samples
  if(cost>(layers.some(l=>l.table)?3e6:12e6))throw Error('Nθ × Nᵣ × layers² ↑')
  function attenuate(energy,l,length){
   if(!l.table)return energy-length*l.stop
   return l.range(energy,length)
  }
  const time=e=>p.flight*1e9*Math.sqrt(m*1.6605390666e-27/(2*e*1.602176634e-16))
  const map=[],edges=[],energies=Array.from({length:n},(_,i)=>lo+(i+.5)*dx)
  let stopped=0,events=0
  for(let a=0;a<na;a++){
   const limits=[]
   const theta=p.angle+(na===1?0:p.span*(a/(na-1)-.5))
   requireRange(theta,91,180,'θ')
   const beta=180-theta-alpha
   if(Math.abs(beta)>=89)throw Error('abs(180 − θ − α) < 89°')
   const out=1/Math.cos(beta*rad),counts=new Float64Array(n)
   let Ein=E,variance=0
   for(const [i,l] of layers.entries()){
    if(Ein<=0){stopped++;break}
    for(const c of l.species){
     const K=db.factor(m,c.mass,theta)
     function scatter(depth){
      const inE=attenuate(Ein,l,depth*inc)
      let energy=attenuate(K*inE,l,depth*out)
      for(let j=i-1;j>=0&&energy>0;j--)energy=attenuate(energy,layers[j],layers[j].depth*out)
      return [inE,energy]
     }
     limits.push({layer:i+1,symbol:c.element,number:c.number,K,high:Math.max(0,scatter(0)[1]),low:Math.max(0,scatter(l.depth)[1])})
     for(let j=0;j<samples;j++){
      const depth=l.depth*(mc?random():(j+.5)/samples)
      const [inE,energy]=scatter(depth)
      events++
      if(energy<=0||inE<=0){stopped++;continue}
      const screening=screen==='lecuyer'?1-.049*z*c.Z**(4/3)/(inE*c.mass/(m+c.mass)):1
      if(screening<=0)throw Error('Ecm ↓ · L’Ecuyer')
      const yield0=screening*dose*omega*l.density*c.fraction*inc*l.depth/samples*sigma(z,c.Z,m,c.mass,inE,theta,m===4?1:0)
      const spread=(K*K*inc+out)*(variance+depth*l.bohr)
      const fwhm=tof?2*energy*p.res/time(energy):p.res
      const sd=Math.sqrt((fwhm/2.35482)**2+spread)
      if(mc){
       const obs=energy+sd*normal()+p.tail*Math.log(random())
       const bin=Math.floor((obs-lo)/dx)
       if(bin>=0&&bin<n)counts[bin]+=yield0
      }else{
       const end=Math.min(n-1,Math.floor((energy+5*sd-lo)/dx))
       const start=Math.max(0,Math.floor((energy-5*sd-lo)/dx))
       const erf=x=>{
        const u=Math.abs(x),v=1/(1+.3275911*u)
        return Math.sign(x)*(1-(((((1.061405429*v-1.453152027)*v)+1.421413741)*v-.284496736)*v+.254829592)*v*Math.exp(-u*u))
       }
       if(start>end)continue
       const scale=sd*Math.SQRT2
       let last=erf((lo+dx*start-energy)/scale)
       for(let bin=start;bin<=end;bin++){
        const next=erf((lo+dx*(bin+1)-energy)/scale)
        counts[bin]+=yield0*(next-last)/2
        last=next
       }
      }
     }
    }
    variance+=l.depth*l.bohr
    Ein=attenuate(Ein,l,l.depth*inc)
   }
   if(a===Math.floor(na/2))edges.push(...limits)
   map.push({theta,counts,limits})
  }
  return {map,energies,edges,stopped,events}
 }
 function compare(result,experiment){
  const counts=result.map[Math.floor(result.map.length/2)].counts
  const pairs=result.energies.map((e,i)=>[e,counts[i],interp(experiment,e)]).filter(p=>p[2]!==null)
  if(pairs.length<3)throw Error('N < 3')
  let s=0,b=0,y=0
  for(const [,v,w] of pairs){s+=v*v;b+=v*w;y+=w*w}
  if(!s||!y)throw Error('ΣY = 0')
  const scale=b/s
  return {scale,relative:Math.sqrt(pairs.reduce((sum,[,v,w])=>sum+(v*scale-w)**2,0)/y),pairs}
 }
 function fitDepth(p,experiment,from,to,steps=25){
  requireRange(from,.001,100000,'d min');requireRange(to,from+.001,100000,'d max')
  integer(steps,3,101,'steps')
  let best=null
  for(let i=0;i<steps;i++){
   const depth=from+(to-from)*i/(steps-1)
   const result=simulate({...p,angles:1,method:'Σ',samples:Math.min(p.samples,256),layers:p.layers.map((l,j)=>j?l:{...l,depth})})
   const {relative,scale}=compare(result,experiment)
   if(!best||relative<best.relative)best={relative,depth,scale}
  }
  return best
 }
 return {simulate,compare,parse,cross,components,fitDepth}
})()
if(typeof module!=='undefined')module.exports=Ion
