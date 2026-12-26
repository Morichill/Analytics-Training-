const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {_electron}=require('playwright-core')
const {acceptTransfer}=require('./project-smoke.cjs')

;(async()=>{
 const [executable,archive]=process.argv.slice(2)
 assert(executable&&archive)
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'studio-transfer-'))
 const app=await _electron.launch({executablePath:path.resolve(executable),args:['--disable-gpu','--no-sandbox','--user-data-dir='+profile]})
 try{
  assert.deepEqual(await app.evaluate(()=>[process.platform,process.arch]),['linux','arm64'])
  const page=await app.firstWindow()
  await page.context().setOffline(true)
  await page.reload()
  const checks=await acceptTransfer(page,await fs.readFile(archive),app)
  await fs.mkdir('project-transfer',{recursive:true})
  await fs.writeFile('project-transfer/recalculation.json',JSON.stringify(checks,null,2)+'\n')
  await page.screenshot({path:'project-transfer/received-project.png',fullPage:true})
  await fs.writeFile('project-transfer/result.txt','Windows x64 → Linux ARM64 · '+await page.locator('header .version').textContent()+
   '\nOffline import in a new Electron profile. Source bytes, SHA-256, result links and all three recalculations verified.\n')
 }finally{await app.close()}
})().catch(error=>{console.error(error);process.exit(1)})
