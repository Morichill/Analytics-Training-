const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
async function runMeasurement(page,screenshot,app){
 await page.locator('#measurementsNav').click()
 await page.waitForSelector('#imCanvas')
 await page.click('#imAnalyze')
 const results=['Частиц 2','Particles 2','颗粒数 2']
 const pageText=await page.innerText('#imDetails')
 assert(results.some(s=>pageText.includes(s)))
 async function coords(values){
  for(const [i,key] of ['x1','y1','x2','y2'].entries()){
   const field=page.locator('#im'+key)
   await field.fill(String(values[i]))
   await field.press('Tab')
  }
 }
 await coords([20,120,120,120])
 await page.fill('#imKnown','50')
 await page.selectOption('#imUnits','nm')
 await page.click('#imCalibrate')
 assert.match(await page.innerText('#imDetails'),/50\.000 nm/)
 await coords([80,108,104,132])
 await page.fill('#imName','Au, ROI "A"')
 await page.click('#imAdd')
 assert.match(await page.innerText('#imDetails'),/156\.25 nm²/)
 await page.locator('#imZ').press('End')
 assert.match(await page.locator('#imZLabel').evaluate(el=>el.value),/^5 \/ 5/)
 await page.click('#imRecall')
 assert.match(await page.locator('#imZLabel').evaluate(el=>el.value),/^1 \/ 5/)
 const getFile=async button=>{
  if(app){
   await app.evaluate(({session})=>{
    const promises=process.getBuiltinModule('node:fs/promises')
    const fs=process.getBuiltinModule('node:fs')
    const path=process.getBuiltinModule('node:path')
    const os=process.getBuiltinModule('node:os')
    globalThis.measurementDownload=new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(Error('Download timed out')),15000)
     session.defaultSession.once('will-download',(_event,item)=>{
      const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-measure-'))
      const output=path.join(dir,'download')
      item.setSavePath(output)
      item.once('done',async(_event,state)=>{
       clearTimeout(timeout)
       try{
        if(state!=='completed')throw Error('Download '+state)
        const text=await promises.readFile(output,'utf8')
        await promises.unlink(output)
        await promises.rmdir(dir)
        resolve(text)
       }catch(error){reject(error)}
      })
     })
    })
   })
   await page.click(button)
   return app.evaluate(()=>globalThis.measurementDownload)
  }
  const event=page.waitForEvent('download')
  await page.click(button)
  return fs.readFile(await (await event).path(),'utf8')
 }
 const saved=await getFile('#imSave')
 assert.equal(JSON.parse(saved).scale.factor,.5)
 assert.equal(JSON.parse(saved).regions[0].name,'Au, ROI "A"')
 await page.click('#imDemo')
 const payload={name:'regions.json',mimeType:'application/json',buffer:Buffer.from(saved)}
 await page.setInputFiles('#imLoad',payload)
 await page.locator('#imRegions option').first().waitFor({state:'attached'})
 await page.click('#imRecall')
 assert.match(await page.innerText('#imDetails'),/156\.25 nm²/)
 await page.click('#imAnalyze')
 const csv=await getFile('#imExport')
 assert.match(csv,/"roi",1,"Au, ROI ""A""",80,108,104,132,"",156\.25,/)
 assert.equal(csv.match(/^"particle"/gm)?.length,2)
 if(screenshot)await page.screenshot({path:screenshot})

 // A two-pixel BMP keeps test fixtures small and verifies actual image decoding.
 function bitmap(red){
  const b=Buffer.alloc(62)
  b.write('BM');b.writeUInt32LE(62,2);b.writeUInt32LE(54,10);b.writeUInt32LE(40,14)
  b.writeInt32LE(2,18);b.writeInt32LE(1,22);b.writeUInt16LE(1,26);b.writeUInt16LE(24,28)
  b[56]=red;b[59]=255
  return b
 }
 await page.setInputFiles('#imFiles',[
  {name:'frame10.bmp',mimeType:'image/bmp',buffer:bitmap(200)},
  {name:'frame2.bmp',mimeType:'image/bmp',buffer:bitmap(70)}
 ])
 await page.waitForFunction(()=>document.querySelector('#imZLabel').value==='1 / 2 · frame2.bmp')
 assert.equal(await page.locator('#imRegions option').count(),0)
 await page.locator('#imZ').press('End')
 assert.equal(await page.locator('#imZLabel').evaluate(el=>el.value),'2 / 2 · frame10.bmp')
 await page.setInputFiles('#imLoad',payload)
 await page.waitForFunction(()=>document.querySelector('#imMessage').textContent.length>0)
 assert.equal(await page.locator('#imRegions option').count(),0)
 console.log('Offline measurement: stack, calibration, mask, ROI and CSV OK')
}
module.exports=runMeasurement
