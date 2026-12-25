// Gemmi et al., IUCrJ 13 (2026), Table S4, and A. Vypritskaia, NanED RR-1_SU_11.
// Raw SMV frame attribution and the extraction recipe are in docs/xrd-tem-epidote.md.
const cameraEpidote=(()=>{
 const a=8.89470,b=5.62480,c=10.1562,beta=115.401*Math.PI/180
 const sin=Math.sin(beta),cos=Math.cos(beta)
 function spacing([h,k,l]){
  const x=h/a,z=l/c
  return 1/Math.sqrt((x*x+z*z-2*x*z*cos)/(sin*sin)+(k/b)**2)
 }
 const frames=[
  {frame:173,sha256:"9f8713d4db8fe733e0c5e8d38c7e24709b05a0f80f770c8da6c8ec67dc70c4f2",tilt:-20.7453,authorsCenter:[231.78,224.34],beamSeed:[232,224],
   peaks:[
    {peak:6766,hkl:[-4,0,4],seed:[294,271],radius:78.6498832},
    {peak:6707,hkl:[4,-4,-6],seed:[229,76],radius:147.7515161},
    {peak:6726,hkl:[2,-2,-3],seed:[230,150],radius:73.8611902},
    {peak:6757,hkl:[-6,-2,5],seed:[356,244],radius:126.2161779},
    {peak:6723,hkl:[3,-2,-4],seed:[215,138],radius:87.4016979},
    {peak:6720,hkl:[4,-2,-5],seed:[199,126],radius:102.9559742},
    {peak:6700,hkl:[2,-6,-5],seed:[291,50],radius:183.9484204},
    {peak:6743,hkl:[-7,-4,5],seed:[402,206],radius:171.2831143},
    {peak:6710,hkl:[3,-4,-5],seed:[245,87],radius:136.6610887},
    {peak:6753,hkl:[-5,-2,4],seed:[340,232],radius:109.0495297},
    {peak:6698,hkl:[3,-6,-6],seed:[275,38],radius:190.9025668},
    {peak:6748,hkl:[-8,-4,6],seed:[417,218],radius:185.6880453},
   ]},
  {frame:236,sha256:"7a1df80fcbe017dbda94d5d2d2e355b5b4469be52282aad3a1949c01ccc23f5f",tilt:-6.1298,authorsCenter:[231.98,224.22],beamSeed:[232,224],
   peaks:[
    {peak:9080,hkl:[5,3,-2],seed:[110,249],radius:123.959741},
    {peak:9066,hkl:[-4,-4,1],seed:[352,164],radius:134.9901702},
    {peak:9096,hkl:[-10,2,8],seed:[352,370],radius:189.4085158},
    {peak:9071,hkl:[8,3,-4],seed:[65,220],radius:166.7221162},
    {peak:9061,hkl:[6,-2,-5],seed:[171,116],radius:123.8931927},
    {peak:9077,hkl:[-7,-2,4],seed:[368,243],radius:137.5784385},
    {peak:9065,hkl:[-6,-5,2],seed:[398,159],radius:178.5634152},
    {peak:9060,hkl:[9,-2,-7],seed:[125,86],radius:173.6778137},
    {peak:9053,hkl:[5,-6,-6],seed:[247,27],radius:197.4460006},
    {peak:9076,hkl:[-9,-3,5],seed:[413,238],radius:181.8476827},
    {peak:9087,hkl:[-3,2,3],seed:[247,302],radius:79.7090911},
    {peak:9086,hkl:[5,5,-1],seed:[80,299],radius:169.1476284},
    {peak:9058,hkl:[2,-6,-4],seed:[292,56],radius:178.2074772},
   ]}
 ]
 const pairs=frames[0].peaks.map(peak=>({...peak,d:spacing(peak.hkl)}))
 return {kv:200,scale:.055,nominal:352,cellVolume:a*b*c*sin,tolerance:2,frames,pairs,spacing}
})()
if(typeof module!=='undefined')module.exports=cameraEpidote
