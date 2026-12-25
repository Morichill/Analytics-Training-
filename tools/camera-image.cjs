const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs')

function verifiedBytes(file,sha256){
 const bytes=fs.readFileSync(file)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,file)
 return bytes
}

function readSmv(file,sha256){
 const bytes=verifiedBytes(file,sha256)
 const fields=Object.fromEntries([...bytes.toString('ascii',0,512).matchAll(/^([A-Z_0-9]+)=\s*([^;]+);/gm)]
  .map(([,key,value])=>[key,value]))
 assert.equal(fields.TYPE,'unsigned_short')
 assert.equal(fields.BYTE_ORDER,'little_endian')
 const width=+fields.SIZE1,height=+fields.SIZE2,offset=+fields.HEADER_BYTES
 assert.equal(bytes.length,offset+2*width*height)
 return {fields,pixel:(x,y)=>bytes.readUInt16LE(offset+2*(width*y+x))}
}

// The original NanED fixture is an uncompressed, single-strip, uint16 TIFF.
function readTiff(file,sha256){
 const bytes=verifiedBytes(file,sha256)
 assert.equal(bytes.toString('ascii',0,2),'II')
 assert.equal(bytes.readUInt16LE(2),42)
 const ifd=bytes.readUInt32LE(4),entries=bytes.readUInt16LE(ifd),tags=new Map()
 for(let i=0;i<entries;i++){
  const at=ifd+2+12*i,type=bytes.readUInt16LE(at+2),count=bytes.readUInt32LE(at+4)
  if(count===1&&(type===3||type===4)){
   tags.set(bytes.readUInt16LE(at),type===3?bytes.readUInt16LE(at+8):bytes.readUInt32LE(at+8))
  }
 }
 const width=tags.get(256),height=tags.get(257),offset=tags.get(273)
 assert.equal(tags.get(258),16)
 assert.equal(tags.get(259),1)
 assert.equal(tags.get(262),1)
 assert.equal(tags.get(277)??1,1)
 assert.equal(tags.get(278),height)
 assert.equal(tags.get(339)??1,1)
 assert.equal(tags.get(279),2*width*height)
 assert(offset+2*width*height<=bytes.length)
 return (x,y)=>bytes.readUInt16LE(offset+2*(width*y+x))
}

function centroid(pixel,x,y,half){
 const edge=[]
 for(let dy=-half;dy<=half;dy++)for(let dx=-half;dx<=half;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))===half)edge.push(pixel(x+dx,y+dy))
 }
 edge.sort((a,b)=>a-b)
 const mid=edge.length/2,background=(edge[mid-1]+edge[mid])/2
 let weight=0,sx=0,sy=0
 for(let dy=1-half;dy<half;dy++)for(let dx=1-half;dx<half;dx++){
  const w=Math.max(0,pixel(x+dx,y+dy)-background)
  weight+=w;sx+=(x+dx)*w;sy+=(y+dy)*w
 }
 return [sx/weight,sy/weight]
}

function observeSpot(pixel,seed,half=3){
 const [x,y]=seed.map(Math.round)
 let u=x,v=y
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  if(pixel(x+dx,y+dy)>pixel(u,v)){u=x+dx;v=y+dy}
 }
 return centroid(pixel,u,v,half)
}
module.exports={verifiedBytes,readSmv,readTiff,centroid,observeSpot}
