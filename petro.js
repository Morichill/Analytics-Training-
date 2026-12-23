const Petro=(()=>{
 const width=5000,side=640,frames=36,step=10
 function frameIndex(angle){
  return ((Math.round(angle/step)%frames)+frames)%frames
 }
 function screen(camera,[x,y]){
  return [side*(.5+(x-camera.x)*camera.zoom/width),side*(.5+(y-camera.y)*camera.zoom/width)]
 }
 function sample(camera,[x,y]){
  return [camera.x+(x/side-.5)*width/camera.zoom,camera.y+(y/side-.5)*width/camera.zoom]
 }
 function scaleBar(zoom){
  const limit=width/(4*zoom),order=10**Math.floor(Math.log10(limit))
  return ([5,2,1].find(n=>n*order<=limit)||1)*order
 }
 function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
 function validPoint(point){
  return Array.isArray(point)&&point.length===2&&point.every(v=>Number.isFinite(v)&&v>=0&&v<=width)
 }
 function readMarks(value){
  if(!Array.isArray(value))return []
  return value.filter(mark=>mark&&typeof mark.name==='string'&&mark.name.trim()&&mark.name.length<=60&&
   Number.isInteger(mark.frame)&&mark.frame>=0&&mark.frame<frames&&validPoint(mark.point)).slice(0,200)
 }
 return {width,side,frames,step,frameIndex,screen,sample,scaleBar,distance,validPoint,readMarks}
})()
if(typeof module==='object')module.exports=Petro
