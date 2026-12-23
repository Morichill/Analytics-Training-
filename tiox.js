/* Peak search and phase matching in 2θ. Reference geometry is stored as d-spacing or lattice metrics. */
const TiOx=(()=>{
 const data=typeof module==='object'?require('./tiox-data.js'):TiOxData
 const rad=Math.PI/360,cu=1.5406
 const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 function reference(phase,wavelength){
  return (phase.a||[null]).map(a=>phase.peaks.map(([value,hkl,diagnostic=false])=>{
   const d=phase.angles?cu/(2*Math.sin(value*rad)):phase.c?
    1/Math.hypot(Math.floor(value/100)/a,Math.floor(value/10)%10/a,(value%10)/phase.c):
    a?a/Math.sqrt(value):value
   return {hkl,d,diagnostic,angle:Math.asin(wavelength/(2*d))/rad}
  }).filter(line=>Number.isFinite(line.angle)).sort((a,b)=>a.angle-b.angle))
 }

 // Order-preserving one-to-one matching: maximize assignments, then minimize squared error.
 function assign(observed,lines,tolerance,zero){
  const n=lines.length+1,rows=observed.length+1,size=n*rows
  const hits=new Uint16Array(size),cost=new Float64Array(size),choice=new Uint8Array(size)
  for(let i=1;i<rows;i++)for(let j=1;j<n;j++){
   const k=i*n+j,above=k-n,left=k-1,previous=k-n-1
   const better=(count,loss)=>count>hits[k]||count===hits[k]&&loss<cost[k]
   hits[k]=hits[above];cost[k]=cost[above];choice[k]=1
   if(better(hits[left],cost[left])){hits[k]=hits[left];cost[k]=cost[left];choice[k]=2}
   const error=observed[i-1]-zero-lines[j-1].angle
   if(Math.abs(error)<=tolerance&&better(hits[previous]+1,cost[previous]+error*error)){
    hits[k]=hits[previous]+1;cost[k]=cost[previous]+error*error;choice[k]=3
   }
  }
  const matches=[]
  let i=rows-1,j=n-1
  while(i&&j){
   const step=choice[i*n+j]
   if(step===3){
    const ref=lines[j-1],measured=observed[i-1]
    matches.push({index:i-1,measured,...ref,error:measured-zero-ref.angle})
   }
   if(step!==2)i--
   if(step!==1)j--
  }
  return {matches:matches.reverse(),error:hits[size-1]?Math.sqrt(cost[size-1]/hits[size-1]):Infinity}
 }

 function index(input,{wavelength=cu,tolerance=.24,zero=0}={}){
  if(!Array.isArray(input)||input.length>120||!input.every(x=>valid(x,1,179))||
     !valid(wavelength,.1,3)||!valid(tolerance,.02,.8)||!valid(zero,-1,1))return {status:'invalid'}
  const observed=[...new Set(input)].sort((a,b)=>a-b)
  const candidates=Object.entries(data.phases).map(([id,phase])=>{
   const variants=reference(phase,wavelength).map(lines=>assign(observed,lines,tolerance,zero))
   const fit=variants.sort((a,b)=>b.matches.length-a.matches.length||a.error-b.error)[0]
   return {id,...fit}
  }).filter(p=>p.matches.length).sort((a,b)=>b.matches.length-a.matches.length||a.error-b.error)
  if(observed.length<2)return {status:'insufficient',observed,candidates,assignments:[],selected:[]}

  const models=[]
  function check(members){
   const use=new Map()
   for(const p of members)for(const match of p.matches){
    if(!use.has(match.index))use.set(match.index,[])
    use.get(match.index).push({phase:p.id,...match})
   }
   if(!members.every(p=>{
    const exclusive=p.matches.filter(m=>use.get(m.index).length===1)
    return exclusive.length>=2&&exclusive.some(m=>m.diagnostic)
   }))return
   const coverage=use.size
   const error=Math.sqrt([...use.values()].reduce((s,entries)=>s+Math.min(...entries.map(m=>m.error*m.error)),0)/coverage)
   models.push({members,use,coverage,error})
  }
  const plausible=candidates.filter(p=>p.matches.length>=2&&p.matches.some(m=>m.diagnostic))
  for(let i=0;i<plausible.length;i++){
   check([plausible[i]])
   for(let j=i+1;j<plausible.length;j++){
    check([plausible[i],plausible[j]])
    for(let k=j+1;k<plausible.length;k++)check([plausible[i],plausible[j],plausible[k]])
   }
  }
  models.sort((a,b)=>b.coverage-a.coverage||a.members.length-b.members.length||a.error-b.error)
  if(!models.length)return {status:'unresolved',observed,candidates,assignments:[],selected:[]}
  const best=models[0]
  const tied=models.some(m=>m!==best&&m.coverage===best.coverage&&m.members.length===best.members.length&&m.error-best.error<tolerance*.18)
  const assignments=observed.map((angle,id)=>({angle,matches:best.use.get(id)||[]}))
  return {status:tied?'ambiguous':best.coverage<Math.ceil(observed.length*2/3)?'partial':best.members.length>1?'mixture':'single',observed,candidates,
   selected:tied?[]:best.members.map(p=>p.id),assignments:tied?[]:assignments,coverage:best.coverage,error:best.error}
 }

 function parseProfile(text){
  const data=[]
  for(const entry of text.trim().split(/\r?\n/)){
   const row=entry.trim()
   if(!row||row.startsWith('#'))continue
   if(!data.length&&/^(?:2theta|angle|2θ)/i.test(row))continue
   const pair=row.split(/[,;\s]+/).map(Number)
   if(pair.length!==2||!valid(pair[0],1,179)||!Number.isFinite(pair[1])||
      data.length&&pair[0]<=data.at(-1)[0]||data.length>=50000)return null
   data.push(pair)
  }
  return data.length>=15?data:null
 }

 function detect(data,threshold){
  if(!valid(threshold,.5,50))return []
  const s=data.map(([x,y],i)=>(y*2+(data[i-1]?.[1]??y)+(data[i+1]?.[1]??y))/4)
  const span=s.reduce((b,x)=>[Math.min(b[0],x),Math.max(b[1],x)],[Infinity,-Infinity])
  const cutoff=(span[1]-span[0])*threshold/100,found=[]
  if(!cutoff)return found
  for(let i=1;i<s.length-1;i++){
   if(!(s[i]>s[i-1]&&s[i]>=s[i+1]))continue
   let lo=s[i],hi=s[i]
   const x=data[i][0]
   for(let j=i-1;j>=0&&i-j<=64&&x-data[j][0]<=.85;j--)lo=Math.min(lo,s[j])
   for(let j=i+1;j<s.length&&j-i<=64&&data[j][0]-x<=.85;j++)hi=Math.min(hi,s[j])
   const prominence=s[i]-Math.max(lo,hi)
   if(prominence>=cutoff)found.push({x,prominence})
  }
  const peaks=[]
  for(const p of found.sort((a,b)=>b.prominence-a.prominence)){
   if(peaks.every(x=>Math.abs(p.x-x)>=.14))peaks.push(p.x)
   if(peaks.length===60)break
  }
  return peaks.sort((a,b)=>a-b)
 }
 return {index,parseProfile,detect}
})()
if(typeof module!=='undefined')module.exports=TiOx
