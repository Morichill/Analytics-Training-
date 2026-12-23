const BlindData=(()=>{
 const B=typeof module==='undefined'?BlindTEM:require('./blind')
 const G=typeof module==='undefined'?GaNZones:require('./gan')
 const P=typeof module==='undefined'?{published,referenceScale}:require('./published')
 const acquisition={kv:200,L:500,uncertainty:2}
 const beo=G.examples.beo
 const calibrated=(g,pixels)=>({...acquisition,scale:B.cameraScale(g,pixels,200,500),tolerance:3,bar:[g*10,pixels]})
 function legacy(i,source,url){
  const sample=P.published[i]
  return {...acquisition,scale:P.referenceScale(sample),tolerance:6,
   points:[sample.points[0],...sample.points.slice(2)],size:sample.crop.slice(2),
   expected:sample.phase+' '+sample.axis,source,url,ref:sample.ref}
 }
 return {
  A:{...calibrated(beo.referenceG,beo.pixels),size:beo.size,points:beo.points,
   expected:'w-GaN [0001]',source:beo.source,url:'https://doi.org/10.1021/acsomega.0c02411'},
  B:{...calibrated(1,155.5),size:[384,384],
   points:[[187.9,182.5],[120.3,147.2],[255.2,217.4],[130.1,212.7],[247.2,152.1],[179.6,117.4],[123.5,166.4],[254.7,193.5]],
   expected:'Au ⟨110⟩',source:'Abbondanza et al. · Fig. 16d · CC BY 3.0',url:'https://doi.org/10.1039/D2NA00188H',
   image:'atlas/SAED-AuTwin.jpg'},
  C:legacy(0,'Cemin et al. · Fig. 5a','https://pmc.ncbi.nlm.nih.gov/articles/PMC5431785/'),
  D:legacy(1,'Cemin et al. · Fig. 5a','https://pmc.ncbi.nlm.nih.gov/articles/PMC5431785/')
 }
})()
if(typeof module!=='undefined')module.exports=BlindData
