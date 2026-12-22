// Sample parameters shared by the simulator presets and the comparison scripts.
const IonBenchmarks=(()=>{
 const common={beam:4,angles:1,span:0,omega:1,dose:1e10,method:'Σ',detector:'SSD',flight:1,tail:0,seed:42,bohr:false,screening:'moliere',astar:true}
 const au80={
  ...common,E:80,tilt:0,angle:110,low:40,high:78,bins:152,samples:3000,res:.6,
  layers:[{name:'Au',depth:3,density:59,stop:.45,x:1},{name:'Si',depth:100,density:50,stop:.20,x:1}]
 }
 const niAu1500={
  ...common,natural:true,E:1500,tilt:7,angle:150,low:250,high:1500,bins:625,samples:6000,res:15,
  layers:[{name:'Ni',depth:1.01,density:91.4,stop:.55,x:1},
          {name:'Au',depth:.40,density:59.07,stop:.73,x:1},
          {name:'Si',depth:5200,density:49.94,stop:.27,x:1}]
 }
 return {au80,niAu1500}
})()
if(typeof module==='object')module.exports=IonBenchmarks
