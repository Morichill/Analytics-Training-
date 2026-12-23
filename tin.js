/* Compare an elemental ratio with the bulk δ-TiNₓ calibration from XRD. */
const TiNLab=(()=>{
 const {tinBulk,tinLattice}=typeof module==='object'?require('./physics.js'):globalThis.crystalGeometry
 const domain=[tinBulk.min,tinBulk.max]
 const families={111:3,200:4,220:8,311:11,222:12}
 const rad=Math.PI/360
 const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 const invert=a=>(a-tinBulk.intercept)/tinBulk.slope
 const overlap=(a,b)=>{
  const lo=Math.max(a[0],b[0]),hi=Math.min(a[1],b[1])
  return lo<=hi+1e-10?[lo,Math.max(lo,hi)]:null
 }
 function angle(a,hkl,wavelength){
  const sin=wavelength*Math.sqrt(families[hkl])/(2*a)
  return Math.asin(sin)/rad
 }
 function eds({ti,n,o,u}){
  const invalidOxygen=o!==null&&!valid(o,0,100)
  const invalidAllowance=u!==null&&(!valid(u,0,50)||ti<=u)
  if(!valid(ti,.001,100)||!valid(n,0,100)||invalidOxygen||invalidAllowance||ti+n+(o??0)>100.15)return null
  if(u===null)return {x:n/ti,range:null,oxygen:o>0?'reported':'unknown'}
  return {x:n/ti,range:[Math.max(0,n-u)/Math.min(100,ti+u),Math.min(100,n+u)/(ti-u)],
   oxygen:o===null?'unknown':o>u?'detected':'within'}
 }
 function xrd(peaks,wavelength,tolerance){
  const rows=[]
  if(!valid(wavelength,.1,3)||!valid(tolerance,.001,2))return {status:'invalid',rows}
  for(const [hkl,m] of Object.entries(families)){
   const measured=peaks[hkl]
   if(measured===null||measured===undefined)continue
   if(!valid(measured,tolerance+.001,180-tolerance-.001))return {status:'invalid',rows:[]}
   const lattice=q=>wavelength*Math.sqrt(m)/(2*Math.sin(q*rad))
   rows.push({hkl,measured,a:lattice(measured),range:[lattice(measured+tolerance),lattice(measured-tolerance)]})
  }
  rows.sort((a,b)=>families[a.hkl]-families[b.hkl])
  if(!rows.length)return {status:'empty',rows}
  const common=[Math.max(...rows.map(p=>p.range[0])),Math.min(...rows.map(p=>p.range[1]))]
  if(common[0]>common[1]+1e-10)return {status:'inconsistent',rows}
  const range=common.map(invert),calibrated=overlap(domain,range)
  return {status:!calibrated?'outside':rows.length<2?'single':'fit',rows,common,range:calibrated,
   clipped:Boolean(calibrated)&&(range[0]<domain[0]-1e-10||range[1]>domain[1]+1e-10)}
 }
 function compare(composition,diffraction){
  if(!composition||diffraction.status==='invalid')return {status:'invalid'}
  if(['detected','reported'].includes(composition.oxygen))return {status:'oxygen'}
  if(!composition.range)return {status:'insufficient-eds'}
  if(!overlap(domain,composition.range)||diffraction.status==='outside')return {status:'outside'}
  if(diffraction.status==='inconsistent')return {status:'inconsistent'}
  if(diffraction.status!=='fit')return {status:'insufficient'}
  const common=overlap(composition.range,diffraction.range)
  if(!common)return {status:'discordant'}
  return {status:composition.oxygen==='unknown'?'conditional':'compatible',range:common}
 }

 function example(id){
  if(id==='film'){
   const wavelength=1.789
   return {eds:{ti:43.4,n:23.5,o:33.1,u:null},peaks:{200:angle(4.166,'200',wavelength)},tolerance:.1,wavelength}
  }
  const wavelength=1.5406
  const x=.82,ti=100/(1+x),shift=id==='shift' ? .0012 : 0
  const peaks=Object.fromEntries(['111','200','220'].map(hkl=>[hkl,angle(tinLattice(x)*(1+shift),hkl,wavelength)]))
  if(id==='mismatch')peaks[220]-=.35
  if(id==='single'){delete peaks[200];delete peaks[220]}
  return {eds:{ti,n:100-ti,o:0,u:.3},peaks,tolerance:.025,wavelength}
 }
 return {domain,families,angle,eds,xrd,compare,example}
})()
if(typeof module!=='undefined')module.exports=TiNLab
