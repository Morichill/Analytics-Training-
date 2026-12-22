// Run after decode-video.py and three passes of video-ocr.ps1 -Part 0,1,2
const fs=require('node:fs'),assert=require('node:assert')
const frames=new Map()
for(let part=0;part<3;part++){
 const lines=fs.readFileSync('.cache/frame-'+part+'.tsv','utf8').trimEnd().split(/\r?\n/)
 for(const line of lines){
  const [file,text]=line.split('\t')
  assert(!frames.has(file));frames.set(file,text||'')
 }
}
const report=['Файл;Кадры;OCR непусто;Локализация;Источник;SHA-256']
const media='docs/media-review.csv'
let total=0
const result=fs.readFileSync(media,'utf8').replace(/^([^;\r\n]+\.mp4);[^\r\n]+/gm,(_,path)=>{
 const id=path.split('/').pop().slice(0,-4),counter=/^smlm_10_[15]$/.test(id)
 const n=fs.readdirSync('.cache/video-audit/'+id).filter(x=>x.endsWith('.png')).length
 let readings=0
 for(let i=0;i<n;i++){
  const key=id+'\\'+String(i).padStart(5,'0')+'.png'
  assert(frames.has(key),key)
  if(frames.get(key))readings++
 }
 total+=n
 const treatment=counter?'Время накопления · с / s / 秒':'Текст не выявлен при OCR и разборе срабатываний'
 const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync('scope/images/simulator/'+path)).digest('hex')
 report.push([path,n,readings,treatment,'Microscopy Australia · MyScope',hash].join(';'))
 return path+';Покадровый OCR · '+n+';'+treatment
})
assert.equal(total,5046);assert.equal(total,frames.size);assert.equal(report.length,13)
fs.writeFileSync(media,result)
fs.writeFileSync('docs/video-review.csv','\ufeff'+report.join('\r\n')+'\r\n')
console.log(total,'frames verified')
