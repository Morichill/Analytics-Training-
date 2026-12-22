const fs=require('fs');fs.mkdirSync('atlas',{recursive:true})
async function read(url,bin=false){let r=await fetch(url,{signal:AbortSignal.timeout(24000)});if(!r.ok)throw Error(r.status);return bin?Buffer.from(await r.arrayBuffer()):r.text()}
const methods={SEM:'SEM',TEM:'TEM',XRD:'XRD',EDS:'EDS|EDX',SPM:'AFM',LM:'confocal',APT:'atom probe tomography',FIB:'FIB-SEM'}
async function collect(m){
let key=methods[m],out=[]
let papers=JSON.parse(await read('https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=100&query='+encodeURIComponent('OPEN_ACCESS:y AND LICENSE:cc-by AND FIRST_PDATE:[2022-01-01 TO 2025-12-30] AND "'+key.split('|')[0]+'" AND '+(m=='LM'?'microscopy':m=='APT'?'alloy':m=='FIB'?'materials':'nanoparticles')))).resultList.result
for(let {pmcid:id,title,authorString,doi} of papers)try{
if(!id)continue
let xml=await read('https://www.ebi.ac.uk/europepmc/webservices/rest/'+id+'/fullTextXML')
let license=xml.match(/creativecommons.org\/licenses\/by\/[34].0\//)?.[0]
if(!license)continue
for(let [f] of xml.matchAll(/<fig\b[^>]*>[\s\S]*?<\/fig>/g)){
let cap=f.match(/<caption>([\s\S]*?)<\/caption>/)?.[1]?.replace(/<[^>]*>/g,' ')||'',file=f.match(/<graphic[^>]*href="([\w.-]+\.(?:jpg|png|webp))"/)?.[1]
if(!file||!new RegExp('\\b('+key+')\\b','i').test(cap)||/adapted|reprinted|permission|reproduced|copyright|courtesy/i.test(cap))continue
let url='https://pmc-oa-opendata.s3.amazonaws.com/'+id+'.1/'+file
let b=await read(url,true);if(b.length>4500000)continue
let path='atlas/'+m+id+'-'+file;fs.writeFileSync(path,b);out.push({path,title,authorString,doi,id,cap,url,license});fs.writeFileSync('atlas/'+m+'.js','atlas.'+m+'='+JSON.stringify(out));console.log(m,out.length);break
}
if(out.length>=20)return
}catch(e){console.log(m,id,e.message)}
}
Promise.all(Object.keys(methods).map(m=>collect(m).catch(console.error)))
