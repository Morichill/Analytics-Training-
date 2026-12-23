const fs=require('node:fs/promises')
async function captureDownload(page,button,app){
  if(app){
   await app.evaluate(({session})=>{
    const promises=process.getBuiltinModule('node:fs/promises')
    const fs=process.getBuiltinModule('node:fs')
    const path=process.getBuiltinModule('node:path')
    const os=process.getBuiltinModule('node:os')
    globalThis.studioTestDownload=new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(Error('Download timed out')),15000)
     session.defaultSession.once('will-download',(_event,item)=>{
      const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-download-'))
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
   return app.evaluate(()=>globalThis.studioTestDownload)
  }
  const event=page.waitForEvent('download')
  await page.click(button)
  return fs.readFile(await (await event).path(),'utf8')
 }
module.exports=captureDownload
