// Reproduce a shape comparison with the published PowerMEIS 3 Connected curve (Fig. 8).
const fs=require('node:fs')
const Ion=require('../ion.js')
const reference=Ion.parse(fs.readFileSync('docs/powermeis-fig8.csv','utf8').split(/\r?\n/).slice(1).join('\n'))
const settings={
 beam:4,E:80,tilt:0,angle:110,span:0,angles:1,low:40,high:78,bins:152,
 dose:1e10,omega:1,samples:3000,method:'quadrature',detector:'SSD',
 res:.6,tail:0,seed:42,screen:false,bohr:false,
 layers:[{name:'Au',depth:3,density:59,stop:.45,x:1},{name:'Si',depth:100,density:50,stop:.20,x:1}]
}
const spectrum=Ion.simulate(settings)
const {pairs}=Ion.compare(spectrum,reference)
const plateau=pairs.filter(([energy])=>energy>=43&&energy<=48)
const mean=(rows,column)=>rows.reduce((sum,row)=>sum+row[column],0)/rows.length
const localBase=mean(plateau,1),referenceBase=mean(plateau,2)
const normalized=pairs.map(([energy,local,ref])=>[energy,local/localBase,ref/referenceBase])
const peak=(rows,column)=>rows.reduce((best,row)=>row[column]>best[column]?row:best)
const rmse=Math.sqrt(normalized.reduce((sum,[,local,ref])=>sum+(local-ref)**2,0)/normalized.reduce((sum,[,,ref])=>sum+ref**2,0))
for(const [label,i] of [['Studio',1],['PowerMEIS (digitized)',2]]){
 const row=peak(normalized,i)
 console.log(label, 'peak',row[0].toFixed(3),'keV, height',row[i].toFixed(3),'× plateau')
}
console.log('Relative RMS error:',(100*rmse).toFixed(2)+' %', 'N:',normalized.length)
if(process.argv[2])fs.writeFileSync(process.argv[2],'keV,studio,powermeis\n'+normalized.map(row=>row.map(x=>x.toFixed(7)).join(',')).join('\n')+'\n')

