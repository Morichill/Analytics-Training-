// Classical elastic scattering from a repulsive Molière potential.
const Screened=(()=>{
 const e2=0.00143996455 // keV nm
 const bohrRadius=.05291772109 // nm
 const terms=[[.35,.3],[.55,1.2],[.1,6]]
 const intervals=96
 function cross(z,Z,m,M,energy,degrees,electrons=z){
  const theta=degrees*Math.PI/180
  const cm=energy*M/(m+M)
  const length=e2*z*Z/cm
  const screening=.8854*bohrRadius/Math.sqrt(electrons**(2/3)+Z**(2/3))
  const k=length/screening
  const potential=r=>terms.reduce((s,[weight,slope])=>s+weight*Math.exp(-slope*k*r),0)/r
  // Distances are scaled by Z₁ Z₂ e²/Ecm. The closest approach
  // solves b²/r² + V(r)/Ecm = 1.
  function scattering(b){
   let lo=0,hi=b+1
   for(let i=0;i<37;i++){
    const r=(lo+hi)/2
    if((b/r)**2+potential(r)>1)lo=r
    else hi=r
   }
   const r=(lo+hi)/2
   let integral=0
   // r/rmin = 1/(1-u²) removes the endpoint singularity.
   for(let i=0;i<intervals;i++){
    const u=(i+.5)/intervals
    const v=1-u*u
    integral+=2*u/Math.sqrt(1-(b*v/r)**2-potential(r/v))
   }
   return Math.PI-2*b*integral/(r*intervals)
  }
  function impactAt(lab){
   const target=lab+Math.asin(m/M*Math.sin(lab))
   let lo=0,hi=1/Math.tan(target/2)
   for(let i=0;i<24;i++){
    const b=(lo+hi)/2
    if(scattering(b)>target)lo=b
    else hi=b
   }
   return (lo+hi)*length/2
  }
  const span=.0015,low=theta-span,high=Math.min(Math.PI,theta+span)
  const b1=impactAt(low),b2=impactAt(high)
  return (b1*b1-b2*b2)/(2*(Math.cos(low)-Math.cos(high)))
 }
 // Cache the dimensionless correction on logarithmic energy nodes.
 function evaluator(rutherford){
  const cache=new Map(),step=.04
  return (z,Z,m,M,E,theta,electrons)=>{
   const x=Math.log(E)/step,i=Math.floor(x)
   const correction=j=>{
    const key=[z,Z,m,M,theta,electrons,j].join(':')
    if(!cache.has(key)){
     const energy=Math.exp(j*step)
     cache.set(key,cross(z,Z,m,M,energy,theta,electrons)/rutherford(z,Z,m,M,energy,theta))
    }
    return cache.get(key)
   }
   const a=correction(i),b=correction(i+1)
   return rutherford(z,Z,m,M,E,theta)*(a+(x-i)*(b-a))
  }
 }
 return {cross,evaluator}
})()
if(typeof module==='object')module.exports=Screened
