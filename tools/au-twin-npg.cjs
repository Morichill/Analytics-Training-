const assert=require('node:assert/strict')
const fs=require('node:fs/promises')

module.exports=async function checkNanoporousGold(page,file){
 const pdfPage=(await fs.readFile(file)).toString('base64')
 const output=[]
 for(const [name,y,h,count,state] of [['matrix',126,272,19,'unresolved'],['twin',401,274,16,'indexed']]){
  const raster=await page.evaluate(async ({pdfPage,y,h})=>{
   const image=new Image()
   image.src='data:image/png;base64,'+pdfPage
   await image.decode()
   if(image.width!==1524||image.height!==1985)throw new Error('Render page 5 at 180 dpi')
   const canvas=document.createElement('canvas')
   canvas.width=273;canvas.height=h
   canvas.getContext('2d').drawImage(image,1040,y,273,h,0,0,273,h)
   return canvas.toDataURL('image/png').split(',')[1]
  },{pdfPage,y,h})
  await page.locator('#blindNav').click()
  const filename='npg-'+name+'.png'
  await page.locator('#blindFile').setInputFiles({name:filename,mimeType:'image/png',buffer:Buffer.from(raster,'base64')})
  await page.waitForFunction(filename=>document.querySelector('#blindSource').textContent===filename,filename)
  const markers=await page.inputValue('#blindPoints')
  await page.fill('#blindG',String(10*Math.sqrt(3)/4.078))
  await page.fill('#blindPixels','59.9')
  await page.click('#blindCalibrate')
  await page.locator('#blindRun').press('Enter')
  const gold=page.locator('#blindCandidates button[data-phase="Au"][data-plausible="true"]')
  assert.match(await gold.textContent(),new RegExp(count+'/'+count))
  await gold.click()
  assert.equal(await page.locator('#blindTwin').getAttribute('data-state'),state)
  assert.equal(await page.inputValue('#blindPoints'),markers)
  const twin=await page.locator('#blindRows tr[data-domain="twin"]').evaluateAll(rows=>rows.map(row=>
   [Number(row.cells[1].textContent),Number(row.cells[2].textContent),row.cells[4].textContent]))
  assert.equal(twin.length,state==='indexed'?3:0)
  if(twin.length){
   assert.match(await page.locator('#blindTwin').textContent(),/54\.7°/)
   const held=page.locator('#blindRows tr[data-held-out="true"]')
   assert.equal(await held.count(),1)
   assert.equal((await held.locator('td').nth(4).textContent()).split(' ').map(Number).map(Math.abs).sort().join(' '),'0 0 2')
   const expected=[[112.3,89.3],[179.6,186.1],[214.6,139.7]]
   assert(expected.every(([x,y])=>twin.some(([u,v])=>Math.hypot(u-x,v-y)<1.5)))
  }
  output.push('NPG '+name+': '+count+' matrix spots, '+twin.length+' exclusive twin spots')
  console.log(output.at(-1))
 }
 return output
}
