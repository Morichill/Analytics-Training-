// File formats shared by the standalone CLI and the local reports viewer.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const Batch=require('../batch-summary')
const {version}=require('../desktop/package.json')
const html=fs.readFileSync(require.resolve('../index.html'),'utf8')
assert.equal(html.match(/<span class="version">([^<]+)<\/span>/)?.[1],version,'Update the displayed release version')
for(const file of ['batch-summary.js','batch-run-ui.js','batch-transfer-ui.js','batch-viewer.js']){
 assert(html.includes('src="'+file+'"'))
 assert(fs.readFileSync(require.resolve('./build.py'),'utf8').includes(file))
}

function row(source,exitCode=0,report='reports/'+source.replace(/\.asproj$/i,'.json')){
 const fields=exitCode===2?{error:{message:'Unterminated "input"\nline 2'}}:
  {project:{id:source,name:'=formula'}}
 return {source,report,exitCode,status:['match','needs_review','error'][exitCode],...fields}
}

const methods=['xrd','camera']
const parse=value=>Batch.parse('\uFEFF'+JSON.stringify(value))
const run=(projects,list=methods)=>parse(Batch.summary(projects,list,version))
const files=['A/经验.asproj','В/经验.asproj','ложка.asproj','+data.ASPROJ']
const before=run(files.map((file,i)=>row(file,[2,0,1,2][i])))
const after=run(files.map((file,i)=>row(file,[0,1,2,2][i])).reverse())
assert.equal(before.folder,true)
const changes=Batch.compare(before,after)
assert.deepEqual(changes.map(item=>item.change),['same','failed','review','fixed'])
for(const {row,prior} of changes)assert.equal(row.source,prior.source)
assert.throws(()=>Batch.compare(before,run(before.projects.slice(1))),/incompatible/)
assert.throws(()=>Batch.compare(before,run(before.projects,[...methods].reverse())),/incompatible/)
const csv=Batch.csv(changes)
assert(csv.startsWith('\uFEFFsource,project,status,previous_status,change,report,error\r\n'))
assert(csv.includes('"\'=formula"')&&csv.includes('"\'+'+'data.ASPROJ"'))
assert(csv.includes('"Unterminated ""input""\nline 2"'))
assert(csv.endsWith('\r\n'))

const selected=Batch.selection(methods,[files[1],files[0]])
assert.deepEqual(Batch.parseSelection('\uFEFF'+JSON.stringify(selected)),selected)
for(const sources of [[],[files[1],files[1]],['../x.asproj'],['/x.asproj'],['C:/x.asproj'],['bad\\a.asproj'],
                      ['a/./b.asproj'],['a//b.asproj'],['a\0b.asproj'],['x.json'],[null]]){
 assert.throws(()=>Batch.selection(methods,sources))
}
for(const patch of [{format:'other'},{version:2},{sources:null},{methods:[]},{methods:['camera','camera']}]){
 assert.throws(()=>Batch.parseSelection(JSON.stringify({...selected,...patch})))
}
for(const patch of [{exitCode:0},{methods:[]},{totals:{...before.totals,error:0}},{version:3},{appVersion:null}]){
 assert.throws(()=>parse({...before,...patch}))
}
for(const patch of [{exitCode:'2'},{status:'match'},{source:'a//b.asproj'},{error:{message:1}},
                    {report:'../test'},{report:'project-002.json'},{report:before.projects[1].report}]){
 assert.throws(()=>parse({...before,projects:[{...before.projects[0],...patch},...before.projects.slice(1)]}))
}
const namesakes=[row('a.asproj',1,'project-001.json'),row('a.asproj',0,'project-002.json')]
namesakes[0].project.id='first'
namesakes[1].project.id='second'
const list=run(namesakes)
assert.equal(list.folder,false)
assert.deepEqual(Batch.compare(list,list).map(item=>item.change),['same','same'])
const reversed=run(namesakes.map((entry,i)=>({...namesakes[1-i],report:entry.report})))
assert.throws(()=>Batch.compare(list,reversed),/ambiguous/)
assert.throws(()=>Batch.compare(list,run([row('a.asproj',2,'project-001.json'),namesakes[1]])),/ambiguous/)
assert.throws(()=>Batch.compare(list,before),/incompatible/)
console.log('Batch reports: totals, paths, status transitions, duplicate basenames, retry selections and CSV escaping OK')
