const fs=require('fs')
let atlas={}
for(let m of ['SEM','TEM','SPM','XRD','EDS','APT','LM','FIB']){
 let rows=[]
 for(let file of fs.readdirSync('atlas').filter(f=>f.endsWith(m+'.js'))){
 let data=fs.readFileSync('atlas/'+file,'utf8')
 for(let x of JSON.parse(data.slice(data.indexOf('=' )+1))){
 if(rows.some(y=>y.id===x.id)||!fs.existsSync(x.path)||rows.length>=20)continue
 let sig=fs.readFileSync(x.path).subarray(0,4).toString('hex')
 if(!/^(ffd8|89504e47|52494646)/.test(sig))continue
 rows.push(x)
 }
 }
 atlas[m]=rows
 console.log(m,rows.length)
}
fs.writeFileSync('catalog.js','const atlas='+JSON.stringify(atlas,null,1))
require('child_process').execFileSync('git',['add','-f','catalog.js',...Object.values(atlas).flat().map(x=>x.path)])
