// Pixel centres measured in the original JPEG insets, indexed from zero.
// U and L are equivalent geometry only. One reference vector sets the scale.
const published=[
 {phase:'Cu',figure:'CuSi',crop:[568,4,103,101],axis:'⟨100⟩',ref:'002',g:2/3.615,
 points:[[51,53],[50,13],[53,94],[11,54],[92,52],[10,14],[91,12],[13,94],[95,92]]},
 {phase:'Si',figure:'CuSi',crop:[568,105,103,101],axis:'⟨110⟩',ref:'220',g:Math.sqrt(8)/5.431,
 points:[[51,58],[84,58],[18,58],[34,23],[67,23],[34,46],[67,47],[35,70],[68,70],[69,93],[50,12],[83,12]]},
 {phase:'w-GaN',figure:'GaN',crop:[431,307,122,114],axis:'⟨2 −1 −1 0⟩',ref:'0002',g:2/5.185,
 points:[[68,66],[46,29],[90,104],[22,68],[114,65],[35,10],[81,9],[92,28],[103,46],[57,48],[10,49],[78,85],[32,87],[43,106]]}
]
function referenceScale(sample){
 const [[x,y],[a,b]]=sample.points
 return 500*Math.tan(2*Math.asin(sample.g*.025079/2))/Math.hypot(x-a,y-b)
}
if(typeof module!=='undefined')module.exports={published,referenceScale}
