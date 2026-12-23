/* Direct directions and reciprocal-plane indices use different conversions. */
const GaNZones=(()=>{
 const C=typeof module==='object'?require('./crystal.js'):Crystal
 const {phases,allowed,reciprocal,wavelength}=typeof module==='object'?require('./physics.js'):globalThis.crystalGeometry
 const samples=typeof module==='object'?require('./published.js').published:published
 const cell=phases['w-GaN']
 const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a)
 const reduce=values=>{
  const factor=values.reduce(gcd)
  return factor?values.map(x=>x/factor||0):null
 }
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
 function parse(text,plane=false){
  const s=text.trim().replaceAll('−','-')
  const core=plane?s.replace(/^\((.*)\)$/,'$1'):s.replace(/^\[(.*)\]$/,'$1')
  if(!/^[+-]?\d+(?:\s+[+-]?\d+){2,3}$/.test(core))return {error:'format'}
  const values=core.split(/\s+/).map(Number)
  if(values.some(n=>Math.abs(n)>(plane?100:100000))||values.every(n=>n===0))return {error:'format'}
  if(values.length===4&&values[0]+values[1]+values[2])return {error:'closure'}
  let three=values
  if(values.length===4){
   const [u,v,t,w]=values
   three=plane?[u,v,w]:[u-t,v-t,w]
  }
  if(!plane){
   three=reduce(three)
   return {three,four:C.millerBravais(three)}
  }
  const [h,k,l]=three
  return {three,four:[h,k,-h-k||0,l],allowed:allowed(cell[1],h,k,l),
   d:1/Math.hypot(...reciprocal(cell,h,k,l))}
 }
 function same(a,b){
  const match=(u,v)=>u.every((x,i)=>x===v[i])
  if(match(a,b))return 'same'
  if(match(a,b.map(n=>-n)))return 'reverse'
  for(const mirror of [b,[b[0]-b[1],-b[1],b[2]]]){
   let rotated=mirror
   for(let i=0;i<6;i++){
    if(match(a,rotated)||match(a,rotated.map(n=>-n)))return 'symmetry'
    const [u,v,w]=rotated
    rotated=[u-v,u,w]
   }
  }
  return 'different'
 }
 function compare(a,b){
  const cart=([u,v,w])=>[(u-v/2)*cell[0],v*Math.sqrt(3)/2*cell[0],w*cell[2]]
  const A=cart(a),B=cart(b),cos=dot(A,B)/(Math.hypot(...A)*Math.hypot(...B))
  return {status:same(a,b),angle:Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI}
 }
 function check(axis,plane){
  return {three:dot(axis.three,plane.three),four:dot(axis.four,plane.four),allowed:plane.allowed}
 }
 function fromPlanes(a,b){
  const three=C.zone(a.three,b.three)
  return three?{three,four:C.millerBravais(three)}:null
 }
 const kim=samples.find(sample=>sample.phase==='w-GaN')
 const beo=[
  [113.48,149.66],[67.42,139.58],[159.24,159.24],[99.91,105.5],[145.78,115.22],[81.06,183.75],
  [126.87,193.18],[20.9,130.9],[204.3,168.4],[34.52,173.76],[191.39,125.07],[178.11,81.22],
  [118.58,27.33],[164.23,37.32],[39.63,50.89],[222.88,91.13],[172.41,202.23],[72.32,16.82],[209.36,47.07]
 ]
 const examples={
  kim:{name:'Kim и Ra · призматическая зона|Kim and Ra · prismatic zone|Kim 与 Ra · 柱面晶带',
   source:'Kim & Ra · Fig. 1d · doi:10.3390/nano11010009',points:kim.points,size:[122,114],expected:'2 -1 -1 0',
   referenceG:kim.g,pixels:Math.hypot(kim.points[0][0]-kim.points[1][0],kim.points[0][1]-kim.points[1][1])},
  beo:{name:'GaN на BeO · базальная зона|GaN on BeO · basal zone|BeO 上的 GaN · 基面晶带',
   source:'ACS Omega · Fig. 3f · doi:10.1021/acsomega.0c02411',points:beo,size:[236,234],expected:'0 0 0 1',
   referenceG:.5,pixels:64}
 }
 function measure(example){
  const scale=500*Math.tan(2*Math.asin(example.referenceG*wavelength(200)/2))/example.pixels
  return C.index(example.points,200,500,scale,4,'w-GaN',true)[0]
 }
 return {parse,compare,check,fromPlanes,examples,measure}
})()
if(typeof module!=='undefined')module.exports=GaNZones
