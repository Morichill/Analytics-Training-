// Run with the extracted Windows x64 executable as first argument.
const {_electron}=require('playwright'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const exe=path.resolve(process.argv[2])
 const version=JSON.parse(fs.readFileSync(path.join(path.dirname(exe),'resources/app/package.json'))).version
 const out='docs/acceptance/'+version+'/'
 fs.mkdirSync(out,{recursive:true})
 const app=await _electron.launch({executablePath:exe,args:['--disable-gpu']})
 const log=[version,require('node:os').version(),process.arch]
 try{
  const p=await app.firstWindow()
  await p.context().setOffline(true)
  await p.reload()
  p.setDefaultTimeout(10000)
  const shot=async(id,value)=>{
   await p.screenshot({path:out+id+'.png'})
   log.push(id+' '+value)
  }
  await p.selectOption('#lang',{index:0})
  await p.click('[data-key="XRD"]')
  await p.selectOption('#sample',{index:20})
  await p.click('#reveal')
  const answer=await p.innerText('#answer')
  assert(answer.includes('500.0'))
  await shot(14672,answer)
  await p.locator('nav button').nth(4).click()
  await p.click('[data-paper="2"]')
  await p.waitForFunction(()=>document.querySelector('#zone').textContent.startsWith('w-GaN'))
  await p.click('#recognize')
  await p.waitForSelector('#cycle:visible')
  const axis=await p.innerText('#hexaxis')
  assert(axis.includes('[-1 2 -1 0]'))
  await p.locator('#hexaxis').scrollIntoViewIfNeeded()
  await shot(14847,(await p.innerText('#zone'))+' '+axis)
  const before=await p.innerText('#spread')
  await p.fill('#uncertainty','2')
  const after=await p.innerText('#spread')
  assert(before&&after&&after!==before)
  await p.locator('#spread').scrollIntoViewIfNeeded()
  await shot(14697,before+' → '+after)
  for(const [i,suffix] of ['с','s','秒'].entries()){
   await p.locator('nav button').first().click()
   await p.selectOption('#lang',{index:i})
   await p.click('#videos')
   await p.click('[data-clip="smlm_10_5"]')
   await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1 / '))
   await p.locator('#frameIndex').press('End')
   await p.waitForFunction(()=>document.querySelector('#currentFrame').value.startsWith('1875 / '))
   await p.check('#rawFrame')
   const intensity=await p.evaluate(()=>{
    const canvas=document.querySelector('#clipFrame')
    const pixels=canvas.getContext('2d').getImageData(82,17,18,21).data
    return Array.from(pixels).filter((v,k)=>k%4===0&&v>200).length
   })
   console.log('SMLM 499 s suffix pixels',intensity)
   assert(intensity>30&&intensity<140)
   await p.uncheck('#rawFrame')
   await shot('14972-'+i,(await p.innerText('#currentFrame'))+' · 499 '+suffix)
  }
  fs.writeFileSync(out+'offline.txt',log.join('\n')+'\n')
  console.log(log)
 }finally{await app.close()}
})().catch(err=>{console.error(err);process.exit(1)})
