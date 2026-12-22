// Total ASTAR mass stopping power (MeV cm²/g); energies stored in keV.
// NIST, ICRU 49: https://pml.nist.gov/PhysRefData/Star/Text/ASTAR-t.html
const Stopping=(()=>{
 const datasets={
  Au:{density:19.32,rows:[
   [1,17.28],[1.5,20.88],[2,23.86],[2.5,26.46],[3,28.8],[4,32.94],[5,36.58],[6,39.87],[7,42.9],[8,45.73],[9,48.4],[10,50.94],[12.5,56.83],[15,62.21],[17.5,67.2],[20,71.9],[22.5,76.36],[25,80.61],[27.5,84.68],[30,88.59],[35,96.04],[40,103],[45,109.7],[50,116],[55,122.1],[60,127.9],[65,133.5],[70,139],[75,144.2],[80,149.3],[85,154.3],[90,159.1],[95,163.8],[100,168.3],[125,189.7],[150,208.8],[175,226.2],[200,242],[225,256.6],[250,269.9],[275,282.2],[300,293.4],[350,313.3],[400,330.1],[450,344.1],[500,355.7],[550,365.1],[600,372.7],[650,378.7],[700,383.2],[750,386.5],[800,388.8],[850,390],[900,390.5],[950,390.3],[1000,389.5],[1250,385.1],[1500,376.3],[1750,363.1],[2000,347.3],[2250,331],[2500,316.8],[2750,304.4],[3000,293.4],[3500,274.4],[4000,258.7],[4500,245.3],[5000,233.6],[5500,223.4],[6000,214.2],[6500,206],[7000,198.6],[7500,191.8],[8000,185.6],[8500,179.9],[9000,174.6],[9500,169.7],[10000,165.1]
  ]},
  Si:{density:2.329,rows:[
   [1,121.3],[1.5,134.2],[2,144.7],[2.5,153.9],[3,162.4],[4,178.2],[5,192.7],[6,206.6],[7,219.8],[8,232.6],[9,245],[10,257],[12.5,286],[15,313.5],[17.5,339.7],[20,365],[22.5,389.3],[25,412.9],[27.5,435.7],[30,457.9],[35,500.4],[40,540.8],[45,579.3],[50,616.2],[55,651.4],[60,685.2],[65,717.6],[70,748.6],[75,778.5],[80,807.1],[85,834.6],[90,861],[95,886.4],[100,910.7],[125,1018],[150,1105],[175,1175],[200,1232],[225,1277],[250,1312],[275,1341],[300,1364],[350,1395],[400,1412],[450,1420],[500,1420],[550,1416],[600,1408],[650,1398],[700,1386],[750,1372],[800,1358],[850,1343],[900,1328],[950,1312],[1000,1296],[1250,1219],[1500,1148],[1750,1082],[2000,1024],[2250,971.5],[2500,924.8],[2750,882.2],[3000,843.2],[3500,773.8],[4000,713.7],[4500,661.8],[5000,617.9],[5500,580.2],[6000,547.4],[6500,518.6],[7000,493.1],[7500,470.3],[8000,449.8],[8500,431.2],[9000,414.3],[9500,398.9],[10000,384.7]
  ]}
 }
 const mass={Au:196.96657,Si:28.085}
 function table(name,atomDensity){
  const set=datasets[name]
  if(!set)return null
  const density=atomDensity*mass[name]/602.214076
  return set.rows.map(([E,S])=>[E,S*density*1e-4])
 }
 // Exact range increments for linearly interpolated stopping power.
 function range(points,absorbBelow=false){
  const distance=[0]
  const slopes=[]
  for(let i=0;i<points.length-1;i++){
   const [e,s]=points[i], [nextE,nextS]=points[i+1],de=nextE-e
   const slope=(nextS-s)/de
   slopes.push(slope)
   distance.push(distance[i]+(slope?Math.log1p(slope*de/s)/slope:de/s))
  }
  function interval(values,x,value){
   let lo=0,hi=values.length-1
   while(hi-lo>1){
    const j=(lo+hi)>>1
    if(value(values[j])>x)hi=j
    else lo=j
   }
   return lo
  }
  return (energy,length)=>{
   if(!length)return energy
   if(energy<=0)return 0
   if(energy<points[0][0]&&absorbBelow)return 0
   if(energy<points[0][0]||energy>points.at(-1)[0])throw Error('S(E) @ '+energy.toFixed(2)+' keV')
   const i=interval(points,energy,p=>p[0])
   const [e,s]=points[i],slope=slopes[i]
   const residual=distance[i]+(slope?Math.log1p(slope*(energy-e)/s)/slope:(energy-e)/s)-length
   if(residual<=0){
    if(absorbBelow||points[0][0]===0)return 0
    throw Error('S(E) < '+points[0][0]+' keV')
   }
   const j=interval(distance,residual,x=>x)
   const [e0,s0]=points[j],q=slopes[j],delta=residual-distance[j]
   return e0+(q?s0*Math.expm1(q*delta)/q:s0*delta)
  }
 }
 return {table,range}
})()
if(typeof module==='object')module.exports=Stopping
