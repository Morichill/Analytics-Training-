const fs=require('fs')
let data={}
for(let m of ['SEM','microanalysis','SPM']){
 let root='images/simulator/'+m+'/'
 for(let f of fs.readdirSync('scope/'+root,{recursive:true})){
 if(!/\.jpg$|phases_colour\.svg$/.test(f)||f.includes('chamber'))continue
 let key=root+f.replaceAll('\\','/')
 data[key]='data:image/'+(f.endsWith('svg')?'svg+xml':'jpeg')+';base64,'+fs.readFileSync('scope/'+key).toString('base64')
 }
}
fs.writeFileSync('scope/offline.js','function gtag(){}\nconst offlineImages='+JSON.stringify(data))
let file='scope/js/simulator_snippets.js'
fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('element[attr] = url;', 'element[attr] = offlineImages[url] || url;'))

