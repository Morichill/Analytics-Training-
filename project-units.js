const ProjectUnits=(()=>{
 const families=[
  {Å:1,nm:10,'µm':10000,mm:10000000,m:10000000000},
  {'nm²':1,'µm²':1000000,'mm²':1e12,'m²':1e18},
  {'Å⁻¹':10000,'nm⁻¹':1000,'µm⁻¹':1},
  {'°':Math.PI/180,rad:1,mrad:.001},
  {eV:1,keV:1000,MeV:1e6},
  {V:1,kV:1000},
  {ps:1,ns:1000,'µs':1000000,ms:1e9,s:1e12},
  {'nm/px':1,'µm/px':1000,'mm/px':1000000},
  {'px/nm':1000000,'px/µm':1000,'px/mm':1}
 ]
 const group=unit=>families.find(item=>Object.hasOwn(item,unit))
 const options=unit=>Object.keys(group(unit)??{[unit]:1})
 function scale(from,to){
  if(from===to)return 1
  const family=group(from)
  return family&&Object.hasOwn(family,to)?family[from]/family[to]:null
 }
 // Report column names are stable identifiers, independent of the UI language.
 const fixed={
  camera:{'1':'line','°':'angle_deg',mm:'radius_mm pair_length_mm nominal_length_mm estimated_length_mm',Å:'d_A xrd_wavelength_A',
   '%':'delta_pct tolerance_pct',kV:'voltage_kV'},
  xrd:{'°':'two_theta_deg reference_deg residual_deg allowance_deg zero_offset_deg',Å:'wavelength_angstrom'},
  rings:{px:'x_px y_px corrected_x_px corrected_y_px cx_px cy_px a_px b_px','°':'angle_deg','%':'ellipticity_percent','px/px':'working_px_per_original_px'},
  powder:{Å:'d_A','°':'two_theta_deg',mm:'radius_mm'},
  pattern:{'1':'matches observations','%':'mean_error_percent'},
  spots:{kV:'U_kV',mm:'L_mm','mm/px':'mm_per_pixel',px:'x_px y_px',Å:'d_A d_min_A d_max_A','%':'error_pct scale_error_pct'},
  grains:{'1':'spot sum_parent_a sum_parent_b sum_paths',px:'x_display_px y_display_px',Å:'d_angstrom',
   '%':'error_a_percent error_b_percent sum_fit_error_percent sum_measured_error_percent'},
  blind:{'1':'spot matches total directions domain twin_directions',px:'x_px y_px','%':'error_pct',
   'mm/px':'mm_per_pixel',Å:'d_A','°':'twin_angle_deg'},
  penta:{'1':'supported reference_inner reference_outer outer_margin inner_margin spot snr',px:'x_px y_px cx_px cy_px',
   '°':'outer_offset_deg','%':'error_pct','mm/px':'mm_per_px'},
  gan:{'1':'spot zone_law_3 zone_law_4',px:'x_px y_px',Å:'d_angstrom','%':'residual_percent','°':'direction_angle_deg'},
  sic:{'1':'h k l multiplicity matched observed','°':'two_theta_deg rms_deg',Å:'d_A','%':'relative_percent','Å⁻¹':'gx_inv_A gy_inv_A'},
  tin:{'1':'eds_ratio eds_min eds_max xrd_x_min xrd_x_max overlap_min overlap_max',
   'at.%':'ti_at_percent n_at_percent o_at_percent','p.p.':'eds_allowance_points','°':'angle_allowance_deg angle_deg',
   Å:'wavelength_angstrom a_angstrom a_min a_max'},
  measure:{'1':'slice',px:'x1_px y1_px x2_px y2_px','gray':'value'},
  petro:{'°':'angle_deg','µm':'x_um y_um end_x_um end_y_um distance_um'},
  rbs:{'1':'layer K',keV:'energy_keV min_keV max_keV','%':'relative_yield_percent'},
  ion:{'°':'angle_deg',keV:'energy_keV min_keV',counts:'counts','1':'layer K'},
  transport:{keV:'energy_keV','ion⁻¹':'order_1 order_2 order_3 order_4 order_5 order_6',
   '1':'track track_order vertex weight reference_scale reference_rms',voxel:'x_voxel y_voxel z_voxel'},
  scan:{'°':'two_theta_deg',Å:'d_A',mm:'radius_mm','a.u.':'intensity'},
  lab:{}
 }
 const catalogs=new Map(Object.entries(fixed).map(([method,groups])=>[method,Object.entries(groups).flatMap(([unit,keys])=>
  keys.split(' ').map(column=>({id:column,column,unit})))]))
 const dynamic=new Map()
 function add(method,column,unit,tag,field,values,actualUnit=unit){
  const entry={id:column+'@'+tag,column,unit,field,values,actualUnit}
  catalogs.get(method).push(entry)
  const key=method+':'+column
  if(!dynamic.has(key))dynamic.set(key,[])
  dynamic.get(key).push(entry)
 }
 for(const unit of ['mm','px']){
  add('camera','tem_radius',unit,unit,'radius_unit',[unit])
  const scaleUnit=unit==='px'?'mm/px':'1'
  add('camera','mm_per_input_unit',scaleUnit,unit,'radius_unit',[unit])
 }
 for(const [column,power] of [['distance',1],['area',2]]){
  const square=power===2
  add('measure',column,square?'px²':'px','pixels','units',['px'])
  add('measure',column,square?'µm²':'µm','length','units',['nm','µm','mm'],value=>value+(square?'²':''))
 }
 for(const unit of ['mm','ns','µm','nm'])add('lab','value',unit,unit,'unit',[unit])
 add('ion','max_keV','keV','edge','kind',['edge'])
 add('ion','max_keV','nm','fit','kind',['fit'])
 add('ion','max_keV','1','reference','kind',['reference'])
 for(const [tag,unit] of Object.entries({angle:'counts',edge:'1',reference:'1',fit:'1'}))add('ion','metric',unit,tag,'kind',[tag])
 for(const [tag,unit] of Object.entries({energy:'keV',angle:'°',counts:'counts'}))
  catalogs.get('ion').push({id:'map:'+tag,column:'map:'+tag,unit})
 const indexed=new Map([...catalogs].map(([method,entries])=>[method,new Map(entries.map(entry=>[entry.id,entry]))]))
 const columns=method=>catalogs.get(method)??[]
 const descriptor=(method,key)=>indexed.get(method)?.get(key)
 function resolver(method,columns,column){
  const variants=dynamic.get(method+':'+column)
  if(variants){
   const index=columns.indexOf(variants[0].field)
   return row=>{
    const value=row[index],entry=variants.find(item=>item.values.includes(value))
    if(!entry)return null
    const unit=typeof entry.actualUnit==='function'?entry.actualUnit(value):entry.actualUnit
    return {entry,factor:scale(unit,entry.unit)}
   }
  }
  const entry=descriptor(method,column)
  if(!entry)return null
  const fixed={entry,factor:1}
  return ()=>fixed
 }
 // A measurement may switch between physical length units without changing the quantity.
 function equivalentUnitLabel(method,column,a,b){
  return method==='measure'&&column==='units'&&a!==b&&['nm','µm','mm'].includes(a)&&['nm','µm','mm'].includes(b)
 }
 return {options,scale,columns,descriptor,resolver,equivalentUnitLabel}
})()
if(typeof module!=='undefined')module.exports=ProjectUnits
