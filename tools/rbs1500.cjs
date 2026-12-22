// Compare with observed points from Fig. 2(b) of Nishimura et al.
const fs=require('node:fs')
const Ion=require('../ion.js')
const reference=Ion.parse(fs.readFileSync('docs/rbs-1500-observed.csv','utf8').split(/\r?\n/).slice(1).join('\n'))
const {niAu1500:settings}=require('../ion-benchmarks.js')
const spectrum=Ion.simulate(settings)
const {pairs}=Ion.compare(spectrum,reference)
const plateau=pairs.filter(([E])=>E>=650&&E<=750)
const area=(rows,j)=>rows.reduce((s,row)=>s+row[j],0)
const scale=area(plateau,2)/area(plateau,1)
const rows=pairs.map(([E,y,obs])=>[E,y*scale,obs])
const rms=(a,b)=>{
 const range=rows.filter(([E])=>E>=a&&E<=b)
 return 100*Math.sqrt(range.reduce((s,[,y,obs])=>s+(y-obs)**2,0)/range.reduce((s,[,,obs])=>s+obs**2,0))
}
for(const [symbol,lo,hi] of [['Ni',1130,1200],['Au',1360,1425]]){
 const window=rows.filter(([E])=>E>=lo&&E<=hi)
 const peak=j=>window.reduce((best,row)=>row[j]>best[j]?row:best)
 console.log(symbol,'peak keV',peak(1)[0],peak(2)[0],'RMS %',rms(lo,hi).toFixed(2))
}
console.log('250–1498 keV RMS %',rms(250,1498).toFixed(2),'N',rows.length)
console.log('Si-28 high edge without resolution',spectrum.edges.find(r=>r.symbol==='Si'&&r.number===28).high.toFixed(2),'keV')
if(process.argv[2])fs.writeFileSync(process.argv[2],'keV,studio,observed\n'+rows.map(row=>row.map(x=>x.toFixed(4)).join(',')).join('\n')+'\n')

