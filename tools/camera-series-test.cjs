const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {verifiedBytes}=require('./camera-image.cjs')
const {accuracy,directionalRows,evaluate,fitDirection}=require('./camera-azimuth.cjs')
const checkEpidote=require('./camera-epidote-test.cjs')
const auditEpidote=require('./camera-epidote-audit.cjs')
const checkNatrolite=require('./camera-natrolite-test.cjs')
const epidote=require('../camera-epidote')
const natrolite=require('../camera-natrolite')

const epidoteFolder=path.join(__dirname,'fixtures','camera-epidote-series')
const natroliteFolder=path.join(__dirname,'fixtures','camera-natrolite-series')
const epidoteFrames=require('./fixtures/camera-epidote-series/frames.json')
const natroliteFrames=require('./fixtures/camera-natrolite-series/frames.json')
const close=(actual,expected,tolerance=.001)=>assert(Math.abs(actual-expected)<tolerance,actual+' vs '+expected)

function volumeCheck(){
 const uc=verifiedBytes(path.join(epidoteFolder,'1.uc'),'be9114cc2b53308f4e2ca0b716f3dbf8b0290b2908a2dc3a594fd8ab92113da3').toString('utf8')
 const ed=verifiedBytes(path.join(epidoteFolder,'1.ed3d'),'cb3f0552d71a3ad420c8072c062e323a721e45eaabb7e711b90944aeedfdfcd6').toString('utf8')
 const [a,b,c]=uc.split(/\r?\n/).filter(line=>/^[abc]\*/.test(line)).map(line=>line.trim().split(/\s+/).slice(1).map(Number))
 const determinant=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
 const redVolume=1/Math.abs(determinant)
 const field=name=>Number(ed.match(new RegExp('^'+name+'\\s+([-0-9.]+)','m'))[1])
 const pixels=field('CCDPIXELSIZE'),lambda=field('WAVELENGTH')
 const scaleFactor=Math.cbrt(redVolume/epidote.cellVolume)
 const reference=epidote.scale/(pixels*lambda)
 const volumeLength=reference/scaleFactor
 close(reference,352.00360)
 close(redVolume,489.17,.03)
 for(const {frame,tilt} of epidoteFrames){
  const filename=String(frame).padStart(5,'0')
  const found=ed.match(new RegExp('^FILE '+filename+'\\.mrc\\s+([-0-9.]+)','m'))
  assert.equal(Number(found?.[1]),tilt)
 }
 return {reference,redVolume,xrdVolume:epidote.cellVolume,volumeLength,scaleFactor,reciprocalPixel:pixels*scaleFactor}
}

function evaluateSeries(frames,models){
 const rows=frames.flatMap(frame=>frame.rows.map(row=>({
  frame:frame.frame,hkl:row.hkl,radius:row.radius,azimuth:Math.atan2(row.point[1]-frame.center[1],row.point[0]-frame.center[0])*180/Math.PI,
  ...Object.fromEntries(Object.entries(models).map(([name,predict])=>[name,100*(predict(row)/row.length-1)]))
 })))
 const metrics=items=>Object.fromEntries(Object.keys(models).map(name=>[name,accuracy(items.map(row=>row[name]))]))
 return {rows,overall:metrics(rows),frames:frames.map(frame=>({frame:frame.frame,...metrics(rows.filter(row=>row.frame===frame.frame))}))}
}

function checkSeries(epidoteExperiment=checkEpidote(),natroliteExperiment=checkNatrolite(),audit=auditEpidote(epidoteExperiment)){
 const volume=volumeCheck()
 const otherEpidote=epidoteFrames.map(frame=>directionalRowsWithInfo(checkEpidote.observe(frame,epidoteFolder),epidote))
 const epi=evaluateSeries(otherEpidote,{
  processing:()=>volume.reference,volume:()=>volume.volumeLength,
  scalar:()=>audit.fit.average,directional:row=>evaluate(audit.fit,row)
 })
 const natFit=fitDirection(directionalRows(natroliteExperiment.fit,natrolite))
 const natMedian=natroliteExperiment.result.length
 const otherNatrolite=natroliteFrames.map(frame=>directionalRowsWithInfo(checkNatrolite.observe(frame,natroliteFolder,{maxIndex:.019,maxShift:.64}),natrolite))
 const nat=evaluateSeries(otherNatrolite,{
  processing:()=>natrolite.nominal,scalar:()=>natMedian,angularMean:()=>natFit.average,directional:row=>evaluate(natFit,row),
  transferred:row=>natMedian*evaluate(audit.fit,row)/audit.fit.average
 })

 assert.equal(epi.frames.length,8)
 assert.equal(epi.overall.directional.count,67)
 assert.equal(epi.overall.directional.within2,67)
 close(epi.overall.processing.rms,2.311)
 close(epi.overall.volume.rms,1.176,.003)
 close(epi.overall.scalar.rms,1.16803)
 close(epi.overall.directional.rms,.51119)
 assert(epi.frames.every(frame=>frame.directional.rms<frame.scalar.rms))
 assert(Math.abs(volume.volumeLength-audit.fit.average)<.4)
 assert.equal(nat.frames.length,8)
 assert.equal(nat.overall.directional.count,171)
 assert.equal(nat.overall.directional.within2,171)
 close(nat.overall.scalar.rms,.79238)
 close(nat.overall.angularMean.rms,.77877)
 close(nat.overall.directional.rms,.51396)
 close(nat.overall.transferred.rms,.67395)
 assert(nat.frames.every(frame=>frame.directional.rms<frame.scalar.rms))
 assert(nat.frames.some(frame=>frame.transferred.rms>frame.scalar.rms))
 return {volume,epidoteModel:audit.fit,natroliteModel:natFit,epidote:epi,natrolite:nat}
}

function directionalRowsWithInfo(frame,settings){
 return {...frame,rows:directionalRows(frame,settings)}
}

function summary(report){
 const select=({rms,within2,count})=>[Number(rms.toFixed(5)),within2,count]
 const {epidote:epi,natrolite:nat,volume}=report
 return {
  epidote:{training:173,frames:epi.frames.length,processingLength:volume.reference,volumeLength:volume.volumeLength,
   angularLength:report.epidoteModel.average,processing:select(epi.overall.processing),volume:select(epi.overall.volume),scalar:select(epi.overall.scalar),directional:select(epi.overall.directional)},
  natrolite:{training:72,frames:nat.frames.length,scalar:select(nat.overall.scalar),
   angularMean:select(nat.overall.angularMean),directional:select(nat.overall.directional),transferred:select(nat.overall.transferred)}
 }
}

function summarySource(report){
 return '// Generated by node tools/camera-series-test.cjs --write-summary\nconst cameraSeries='+JSON.stringify(summary(report),null,1)+
  '\nif(typeof module!==\'undefined\')module.exports=cameraSeries\n'
}

module.exports={checkSeries,summary}
if(require.main===module){
 const report=checkSeries()
 if(process.argv.includes('--write-summary'))fs.writeFileSync(path.join(__dirname,'..','camera-series.js'),summarySource(report))
 console.log(JSON.stringify(process.argv.includes('--full')?report:summary(report),null,2))
}
