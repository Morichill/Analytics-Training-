/* Compact positions and measured examples. Sources are listed in docs/tiox-xrd.md. */
const TiOxData={
 phases:{
  tio:{name:'Кубический TiO|Cubic TiO|立方 TiO',a:[4.164,4.173,4.181,4.192],
   peaks:[[3,'111'],[4,'200',true],[8,'220',true],[11,'311'],[12,'222'],[16,'400']]},
  ti2o3:{name:'Корундовый Ti₂O₃|Corundum Ti₂O₃|刚玉型 Ti₂O₃',
   peaks:[[3.734,'012',true],[2.707,'104',true],[2.579,'110',true],[2.242,'113'],[1.867,'024'],[1.703,'116'],[1.512,'214'],[1.489,'300']]},
  ti4o7:{name:'Ti₄O₇ · фаза Магнели|Ti₄O₇ · Magnéli phase|Ti₄O₇ · Magnéli 相',angles:true,
   peaks:[[20.7,'1 0 −2',true],[26.3,'1 −2 0'],[29.5,'—'],[31.7,'1 0 −4',true],[34.0,'—'],[36.3,'—'],[40.5,'—'],[53.1,'—'],[55.0,'—'],[63.8,'—'],[66.4,'—']]},
  anatase:{name:'Анатаз TiO₂|Anatase TiO₂|锐钛矿 TiO₂',a:[3.784],c:9.515,
   peaks:[[101,'101'],[103,'103'],[4,'004',true],[112,'112',true],[200,'200',true],[105,'105',true],[211,'211',true],[204,'204'],[116,'116'],[220,'220'],[215,'215']]},
  rutile:{name:'Рутил TiO₂|Rutile TiO₂|金红石 TiO₂',a:[4.594],c:2.959,
   peaks:[[110,'110',true],[101,'101',true],[200,'200'],[111,'111',true],[210,'210'],[211,'211'],[220,'220',true],[2,'002'],[310,'310'],[301,'301'],[112,'112'],[311,'311']]},
  brookite:{name:'Брукит TiO₂|Brookite TiO₂|板钛矿 TiO₂',angles:true,
   peaks:[[25.34,'120'],[25.69,'111'],[30.81,'121',true],[36.25,'012'],[37.31,'201'],[40.15,'022'],[42.35,'221',true],[46.09,'032'],[48.12,'231'],[49.19,'132'],[55.26,'241']]}
 },
 samples:{
  p25:{name:'P25 · опыт|P25 · experiment|P25 · 实验',source:'Hasanova (2021) · Fig. 3 / Table 1',wave:1.541874,tolerance:.24,
   peaks:[25.3,27.45,36.04,37.8,38.5,48.03,53.98,54.26,54.99,56.66,62.83,68.97]},
  p25trace:{name:'P25 · профиль с графика|P25 · digitized profile|P25 · 数字化谱图',source:'Hasanova (2021) · Fig. 3',wave:1.541874,tolerance:.30,profile:true,threshold:3},
  s1017:{name:'S1017 · плёнка|S1017 · film|S1017 · 薄膜',source:'ACS ANM · 10.1021/acsanm.5c05039 · S1017',wave:1.5406,tolerance:.2,
   peaks:[37.2,43.28,62.84]},
  s1018:{name:'S1018 · плёнка|S1018 · film|S1018 · 薄膜',source:'ACS ANM · 10.1021/acsanm.5c05039 · S1018',wave:1.5406,tolerance:.2,
   peaks:[37.31,43.47,63.05]},
  s1023:{name:'S1023 · плёнка|S1023 · film|S1023 · 薄膜',source:'ACS ANM · 10.1021/acsanm.5c05039 · S1023',wave:1.5406,tolerance:.45,
   peaks:[25.22,38.19,54.42]},
  ti2o3:{name:'Ti₂O₃ · опыт|Ti₂O₃ · experiment|Ti₂O₃ · 实验',source:'Catalysts 11 (2021) 1379 · Fig. 2 / §2.1',wave:1.5406,tolerance:.24,
   peaks:[23.823,33.040,34.836,40.219,48.786,53.692,61.42,62.64]},
  ti4o7:{name:'Ti₄O₇ · плёнка|Ti₄O₇ · film|Ti₄O₇ · 薄膜',source:'Sci Rep · 10.1038/s41598-024-82091-6 · Ti₄O₇',wave:1.5406,tolerance:.24,
   peaks:[20.7,26.4,31.7]},
  brookite:{name:'Брукит · контроль|Brookite · control|板钛矿 · 对照',source:null,wave:1.5406,tolerance:.2,
   peaks:[25.33,30.80,36.24,42.34,49.19]},
  shared:{name:'Общий пик 25,3°|Shared peak at 25.3°|25.3° 共有峰',source:null,wave:1.5406,tolerance:.24,
   peaks:[25.3]}
 }
}
if(typeof module!=='undefined')module.exports=TiOxData
