const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {gunzipSync}=require('node:zlib')
const {createHash}=require('node:crypto')
const T=require('../tem-markers')
const C=require('../crystal')
const R=require('../rings')
const B=require('../blind')
const A=require('../tem-azimuth')
const data=require('./fixtures/tem-spot-azimuth/series.json')

const {size,kv,L,diskRadius}=data
const scale=B.cameraScale(data.reciprocal/10,1,kv,L)
const fit=A.readProfile(data.profile,size,size)
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
const rms=values=>Math.sqrt(values.reduce((sum,n)=>sum+n*n,0)/values.length)

function raster(frame){
 const original=gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','tem-spot-azimuth',frame.file+'.u16.gz')))
 assert.equal(original.length,2*size*size)
 assert.equal(createHash('sha256').update(original).digest('hex'),frame.sha256)
 const [pedestal,low,high]=frame.lut,rgba=new Uint8ClampedArray(4*size*size)
 for(let i=0;i<size*size;i++){
  const scaled=(Math.log1p(Math.max(0,original.readUInt16LE(i*2)-pedestal))-low)*255/(high-low)
  const value=Math.max(0,Math.min(255,Math.floor(scaled)))
  rgba[4*i]=rgba[4*i+1]=rgba[4*i+2]=value;rgba[4*i+3]=255
 }
 return {width:size,height:size,data:rgba}
}

// The entire assignment of one frame may be brought into the reference
// basis by a single signed permutation, rather than relabelling spots independently.
function match(observed,hit,frame,profile){
 if(!hit)return {axis:null,matched:[]}
 const possible=hit.rows.flatMap(row=>{
  const [x,y]=observed[row.id+1]
  const nearest=frame.refs.map((ref,id)=>{
   const p=ref.point.map(n=>n+.5),shown=profile?R.correct(p,profile):p
   return {id,distance:Math.hypot(x-shown[0],y-shown[1]),reference:ref.hkl.join(' ')}
  }).sort((a,b)=>a.distance-b.distance)[0]
  return nearest&&nearest.distance<4?[{...nearest,hkl:row.hkl.split(' ').map(Number),err:row.err}]:[]
 }).sort((a,b)=>a.distance-b.distance)
 let matched=[]
 for(const permutation of permutations)for(let variant=0;variant<8;variant++){
  const ids=new Set()
  const accepted=possible.filter(row=>{
   if(ids.has(row.id))return false
   const labelled=permutation.map((p,i)=>row.hkl[p]*(variant&(1<<i)?-1:1)).join(' ')
   if(labelled!==row.reference)return false
   ids.add(row.id)
   return true
  })
  if(accepted.length>matched.length)matched=accepted
 }
 return {axis:hit.axis,matched}
}

function evaluate(frame){
 const raw=T.disks(raster(frame),diskRadius).points
 assert(raw.length>=5,frame.file+' disk markers')
 const corrected=raw.map(point=>R.correct(point,fit))
 const apply=(points,tolerance,profile)=>match(points,C.index(points,kv,L,scale,tolerance,'Al',true,true)[0],frame,profile)
 const before=apply(raw,3),after=apply(corrected,3,fit)
 const tight=apply(raw,1.5),tightCorrected=apply(corrected,1.5,fit)
 const common=before.matched.flatMap(row=>{
  const pair=after.matched.find(other=>other.id===row.id)
  return pair?[[100*row.err,100*pair.err]]:[]
 })
 const blind=points=>B.search(points,{kv,L,scale,tolerance:3,uncertainty:0,automatic:true}).candidates[0]?.name||null
 return {frame:frame.file,references:frame.refs.length,marked:raw.length-1,
  centerErrorPx:Math.hypot(...raw[0].map((value,i)=>value-(frame.center[i]+.5))),
  axis:[before.axis,after.axis],confirmed:[before.matched.length,after.matched.length],
  tight:[tight.matched.length,tightCorrected.matched.length],blind:[blind(raw),blind(corrected)],common}
}

function check(){
 const records=data.series.map(evaluate)
 const common=records.flatMap(row=>row.common)
 const sum=name=>[0,1].map(i=>records.reduce((total,row)=>total+row[name][i],0))
 const result={frames:records.length,references:records.reduce((sum,row)=>sum+row.references,0),
  confirmed:sum('confirmed'),tight:sum('tight'),
  blindAl:[0,1].map(i=>records.filter(frame=>frame.blind[i]==='Al').length),
  common:common.length,rms:[0,1].map(i=>rms(common.map(row=>row[i]))),records}
 assert.equal(result.frames,16)
 assert.equal(result.references,94)
 assert.deepEqual(result.confirmed,[80,90])
 assert.deepEqual(result.tight,[38,51])
 assert.deepEqual(result.blindAl,[3,3])
 assert.equal(result.common,79)
 assert(Math.abs(result.rms[0]-1.86762)<.002)
 assert(Math.abs(result.rms[1]-1.54916)<.002)
 assert(records.every(row=>row.centerErrorPx<1.5&&row.axis.every(axis=>axis.map(Math.abs).sort().join()==='0,0,1')))
 return result
}

module.exports={check,raster,data,scale}
if(require.main===module)console.log(JSON.stringify(check(),null,2))
