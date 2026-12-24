const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const os=require('node:os')
const path=require('node:path')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')

const file=process.env.STUDIO_GAN_FIXTURE||path.join('.cache','saed-gan-fig3.jpg')
const url='https://pmc-oa-opendata.s3.amazonaws.com/PMC7379061.1/ao0c02411_0003.jpg'
const expected='ed540cfef5c8ad9589dba884a1a1042d8d661114deaa955e1cc704c0273ebf1c'
async function verified(){
 const bytes=await fs.readFile(file)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'GaN Fig. 3 source checksum')
 return bytes
}
async function download(){
 try{await verified();return}catch(error){
  if(error.code!=='ENOENT')throw error
 }
 await fs.mkdir(path.dirname(file),{recursive:true})
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'studio-saed-'))
 try{
  const temp=path.join(dir,'source.jpg')
  execFileSync('curl',['-fsSL','--retry','4','--max-time','60',url,'-o',temp],{stdio:'inherit'})
  const bytes=await fs.readFile(temp)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected)
  await fs.copyFile(temp,file)
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
module.exports=verified
if(require.main===module)download().catch(error=>{console.error(error);process.exitCode=1})
