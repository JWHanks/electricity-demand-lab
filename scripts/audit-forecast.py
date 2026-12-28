from pathlib import Path
import json,gzip,math,csv,ast
root=Path('public/publication');out=Path('../review');points={};interval_count=0;native_count=0;negative_bounds=0;reserve_count=0;max_point_delta=0.0;max_actual_delta=0.0;max_bound_delta=0.0

def parts(name):
 meta=json.loads((root/'metadata'/f'{name}.json').read_text())
 for p in meta['partitions']:
  d=json.loads(gzip.decompress((root/p['json_path']).read_bytes()));yield p['context'],d['columns'],d['rows']

def key(r):return tuple(str(r[k]) for k in ['frequency','geography','model','sector','origin','target','horizon'])
for ctx,columns,rows in parts('point_forecasts'):
 for values in rows:
  r={**ctx,**dict(zip(columns,values))};k=key(r);assert k not in points;points[k]=r
reserve={}
for ctx,columns,rows in parts('reserve_rolling_forecasts'):
 for values in rows:
  r={**ctx,**dict(zip(columns,values))};model=r['model'];normal=r['normal']
  alias='B0_'+normal if model=='B0_10y' else 'CAL-DAMP_'+normal if model=='CAL_DAMP_expanding' else model
  r={**r,'frequency':'M','model':alias};reserve[key(r)]=r
for ctx,columns,rows in parts('interval_paths'):
 for values in rows:
  r={**ctx,**dict(zip(columns,values))};assert r['lo']<=r['hi'];assert all(math.isfinite(r[k]) for k in ['lo','hi','forecast_gwh','actual_gwh'])
  if r['lo']<0:negative_bounds+=1
  point=(points if r['period']=='development' else reserve)[key(r)]
  max_actual_delta=max(max_actual_delta,abs(r['actual_gwh']-point['actual_gwh']));assert math.isclose(r['actual_gwh'],point['actual_gwh'],rel_tol=0,abs_tol=1e-8),str((ctx,r,point));max_point_delta=max(max_point_delta,abs(r['forecast_gwh']-point['forecast_gwh']));assert math.isclose(r['forecast_gwh'],point['forecast_gwh'],rel_tol=1e-13,abs_tol=1e-8),str((ctx,r,point))
  if r['method']=='native90':
   native_count+=1;assert (r['model']=='CAL-DAMP_R20' or (r['period']=='reserve' and r['model']=='CAL-DAMP_MIX')) and r['level']==90 and r['cal_n']==0
   max_bound_delta=max(max_bound_delta,abs(r['lo']-point['native_lower90']),abs(r['hi']-point['native_upper90']));assert math.isclose(r['lo'],point['native_lower90'],rel_tol=1e-13,abs_tol=1e-8);assert math.isclose(r['hi'],point['native_upper90'],rel_tol=1e-13,abs_tol=1e-8)
  else:
   assert str(r['last_resolved_target'])<=str(r['origin']);assert r['horizon']!=60
   if r['calibration_tier']=='primary24':assert r['cal_n']>=24
   elif r['calibration_tier']=='annual_exploratory10':assert r['frequency']=='A' and 10<=r['cal_n']<24
   else:raise AssertionError('Unexpected tier')
  if r['period']=='reserve':
   reserve_count+=1;assert r['frequency']=='M' and r['horizon'] in [1,3,6,12]
   if r['method']!='native90':assert str(r['last_resolved_target'])<='2024-12'
  interval_count+=1
headlines=[]
for row in csv.DictReader((root/'headline_ledger.csv').open()):
 if row['dataset'].startswith('pi1_'):
  selector=ast.literal_eval(row['selector']);data=[]
  for ctx,columns,rows in parts(row['dataset']):data.extend({**ctx,**dict(zip(columns,v))} for v in rows)
  matches=[r for r in data if all(r.get(k)==v for k,v in selector.items())];assert len(matches)==1
  field=row['field'];value=matches[0][field.removesuffix('*100')]*(100 if field.endswith('*100') else 1)
  assert math.isclose(value,float(row['exact_value']),rel_tol=1e-12,abs_tol=1e-10)
  headlines.append({'id':row['id'],'value':value,'scope':row['scope']})
result={'passed':True,'point_keys':len(points),'interval_rows':interval_count,'reserve_interval_rows':reserve_count,'native_rows':native_count,'negative_bounds_retained':negative_bounds,'maximum_actual_serialization_delta_gwh':max_actual_delta,'maximum_point_serialization_delta_gwh':max_point_delta,'maximum_native_bound_serialization_delta_gwh':max_bound_delta,'headline_checks':headlines,'scope':'Functional archive/key/unit/cutoff validation only. No new fitting, calibration, ranking or score estimation.'}
out.mkdir(exist_ok=True);(out/'forecast-audit.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({**result,'headline_checks':len(headlines)}))
