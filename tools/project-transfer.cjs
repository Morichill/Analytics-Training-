const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {_electron}=require('playwright-core')
const {acceptTransfer}=require('./project-smoke.cjs')

;(async()=>{
 const [executable,archive,mixedArchive]=process.argv.slice(2)
 assert(executable&&archive&&mixedArchive)
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'studio-transfer-'))
 const app=await _electron.launch({executablePath:path.resolve(executable),args:['--disable-gpu','--no-sandbox','--user-data-dir='+profile]})
 try{
  assert.deepEqual(await app.evaluate(()=>[process.platform,process.arch]),['linux','arm64'])
  const page=await app.firstWindow()
  await page.context().setOffline(true)
  await page.reload()
  const sourceDir=path.dirname(archive)
  const template=await fs.readFile(path.join(sourceDir,'tolerances.json'),'utf8')
  const {batch,mixed,comparison,savedAutomatic,automatic,receivedTemplate}=await acceptTransfer(page,
   await fs.readFile(archive),await fs.readFile(mixedArchive),app,template)
  for(const [received,name] of [[batch,'recalculation.json'],[mixed,'differences.json']]){
   const sent=JSON.parse(await fs.readFile(path.join(sourceDir,name),'utf8'))
   assert.deepEqual(received.summary,sent.summary)
   assert.deepEqual(received.results,sent.results)
  }
  const sourceComparison=JSON.parse(await fs.readFile(path.join(sourceDir,'history-comparison.json'),'utf8'))
  assert.deepEqual(comparison,sourceComparison)
  const sourceReference=JSON.parse(await fs.readFile(path.join(sourceDir,'reference-comparison.json'),'utf8'))
  assert.deepEqual(savedAutomatic,sourceReference)
  assert.deepEqual(automatic.rows,sourceReference.rows)
  assert.deepEqual(automatic.numeric,sourceReference.numeric)
  await fs.mkdir('project-transfer',{recursive:true})
  await fs.writeFile('project-transfer/recalculation.json',JSON.stringify(batch,null,2)+'\n')
  await fs.writeFile('project-transfer/differences.json',JSON.stringify(mixed,null,2)+'\n')
  await fs.writeFile('project-transfer/history-comparison.json',JSON.stringify(comparison,null,2)+'\n')
  await fs.writeFile('project-transfer/reference-comparison.json',JSON.stringify(automatic,null,2)+'\n')
  await fs.writeFile('project-transfer/tolerances.json',receivedTemplate)
  await page.screenshot({path:'project-transfer/received-project.png',fullPage:true})
  await fs.writeFile('project-transfer/result.txt','Windows x64 → Linux ARM64 · '+await page.locator('header .version').textContent()+
   '\nOffline import in a new Electron profile. The imported tolerance template re-exported identically with both directional limits. The pinned reference, signed exceedances, saved snapshots and original checksums were verified.\n')
 }finally{await app.close()}
})().catch(error=>{console.error(error);process.exit(1)})
