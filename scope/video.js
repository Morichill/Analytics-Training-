// Both 30 fps SMLM sequences show eight acquisition seconds per video second.
function acquisitionLabel(ctx,id,index,lang){
 if(!['smlm_10_1','smlm_10_5'].includes(id)||lang==='en')return
 const {width:w,height:h}=ctx.canvas
 const seconds=Math.floor(Math.min(id.endsWith('_1')?468:1874,Math.max(index,0))*8/30)
 ctx.save()
 ctx.setTransform(1,0,0,1,0,0)
 ctx.fillStyle='#111';ctx.fillRect(0,0,w*.215,h*.095)
 ctx.fillStyle='#fff';ctx.font=(w*.048)+'px sans-serif';ctx.textAlign='left'
 ctx.fillText(seconds+(lang==='ru'?' с':' 秒'),w*.035,h*.071)
 ctx.restore()
}

function videoLab(){
 const clips=[51,51,51,469,160,117,40,1875,630,469,160,973].map((frames,i)=>{
  const id=i<3?'zstack_'+(i+1):i===11?'fft_1':'smlm_10_'+(i-2)
  const dir=i<3?'LM/micrographs/confocal/':i===11?'TEM/micrographs/':'LM/micrographs/smlm/'
  return {id,frames,fps:[0,1,2,4,6,8,10].includes(i)?10:30,path:'scope/images/simulator/'+dir+id+'.mp4'}
 })
 const language=document.documentElement.lang
 left.innerHTML='<button id="leaveVideo">← '+t('Практикум|Lab|实验')+'</button><h2>'+t('Видеозаписи|Recordings|视频')+'</h2>'+clips.map(({id})=>'<button data-clip="'+id+'">'+id.replace('smlm_10','SMLM').replace('zstack',t('Серия Z|Z stack|Z 层扫')).replace('fft','TEM · FFT').replace('_',' · ')+'</button>').join('')
 view.innerHTML='<h2 id="clipInfo"></h2><canvas id="clipFrame" style="max-height:58vh;background:#101b2c"></canvas><input id="frameIndex" style="width:100%" min="0" value="0" type="range"><div class="row"><button id="prevFrame">−1</button><button id="nextFrame">+1</button><output id="currentFrame"></output></div><p id="clipError" role="alert"></p>'
 right.innerHTML='<h2>'+t('Покадровый просмотр|Frame inspection|逐帧查看')+'</h2><p>'+t('Выберите запись и перемещайтесь стрелками на шкале. В SMLM 1 и 5 сравните время накопления в кадре с временем воспроизведения под ним. За секунду записи проходит восемь секунд эксперимента.|Choose a clip and use the arrow keys on the slider. In SMLM 1 and 5 compare acquisition time in the image with playback time below it. Each video second represents eight seconds of acquisition.|选择视频后，用方向键逐帧移动滑块。在 SMLM 1 和 5 中，对比画面中的采集时间和下方的播放时间。每秒视频对应八秒采集时间。')+'</p><label><input id="rawFrame" type="checkbox">'+t('Оригинал|Original|原始画面')+'</label>'
 const canvas=$('#clipFrame'),ctx=canvas.getContext('2d'),slider=$('#frameIndex'),raw=$('#rawFrame')
 let video,clip
 function draw(){
  if(!canvas.isConnected||video.readyState<2||video.seeking)return
  ctx.drawImage(video,0,0)
  if(!raw.checked)acquisitionLabel(ctx,clip.id,+slider.value,language)
  $('#currentFrame').value=(1+Number(slider.value))+' / '+clip.frames+' · '+(+slider.value/clip.fps).toFixed(3)+t(' с| s| 秒')
 }
 function seek(){
  $('#currentFrame').value='…'
  if(video.readyState>=1)video.currentTime=(Number(slider.value)+.25)/clip.fps
 }
 function openClip(i){
  if(video){video.onseeked=video.onloadedmetadata=video.onerror=null;video.removeAttribute('src');video.load()}
  clip=clips[i]
  for(const el of left.querySelectorAll('[data-clip]'))el.classList.toggle('on',el.dataset.clip===clip.id)
  $('.toolbar').textContent=t('Практикум|Lab|实验')+' / '+(i===11?'TEM':'LM')
  $('#clipInfo').textContent=left.querySelector('.on').textContent+' · '+clip.fps+t(' кадр/с| fps| 帧/秒')
  $('#clipError').textContent='';$('#currentFrame').value='…';canvas.width=1
  slider.max=clip.frames-1;slider.value=0
  video=document.createElement('video');video.muted=true;video.preload='auto'
  video.onloadedmetadata=()=>{canvas.width=video.videoWidth;canvas.height=video.videoHeight;seek()}
  video.onerror=()=>{$('#clipError').textContent=t('Не удалось открыть видео|Cannot open video|无法打开视频')}
  video.onseeked=draw
  if(location.protocol!=='studio:'){video.src=clip.path;return}
  // A local Blob makes MP4 seeks independent of range support in the app protocol.
  const current=video
  fetch(clip.path).then(r=>{if(!r.ok)throw Error(r.status);return r.blob()}).then(blob=>{
   if(current!==video||!canvas.isConnected)return
   const url=URL.createObjectURL(blob)
   const dispose=()=>{observer.disconnect();URL.revokeObjectURL(url)}
   const observer=new MutationObserver(()=>{if(!canvas.isConnected)dispose()})
   observer.observe(view,{childList:true})
   current.addEventListener('emptied',dispose,{once:true})
   current.src=url
  }).catch(()=>{if(current===video&&canvas.isConnected)current.onerror()})
 }
 slider.oninput=seek;raw.onchange=draw
 $('#prevFrame').onclick=()=>{slider.stepDown();seek()}
 $('#nextFrame').onclick=()=>{slider.stepUp();seek()}
 $('#leaveVideo').onclick=render
 left.querySelectorAll('[data-clip]').forEach((el,i)=>el.onclick=()=>openClip(i))
 openClip(method==='TEM'?11:3)
}
