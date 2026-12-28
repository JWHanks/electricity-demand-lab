import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {intervalRestriction,intervalRequest,effectiveTier,sameKeys,scaled,filterEndpoints,ceRows,histogram,isContinuousMonthly,eraRows} from '../src/forecast-core.ts';
import type {Row} from '../src/data-core.ts';
const root='public/publication/';
async function load(id:string,context:Record<string,string|number>={}){const meta=JSON.parse(await readFile(root+'metadata/'+id+'.json','utf8'));const p=meta.partitions.find((p:{context:Record<string,unknown>})=>JSON.stringify(p.context)===JSON.stringify(context));assert.ok(p,JSON.stringify(context));const d=JSON.parse(gunzipSync(await readFile(root+p.json_path)).toString());return d.rows.map((r:unknown[])=>({...d.context,...Object.fromEntries(d.columns.map((c:string,i:number)=>[c,r[i]]))})) as Row[];}
const near=(a:unknown,b:number,tol=1e-9)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<tol,`${a} != ${b}`);
test('forecast keys match sector/origin/target/horizon, reject actual disagreement, and never compare unmatched samples',()=>{
 const a={frequency:'M',geography:'IN',sector:'ALL',origin:'2020-01',target:'2020-02',horizon:1,actual_gwh:100,forecast_gwh:90} as Row;
 assert.equal(sameKeys([[a],[{...a,origin:'2019-12'}]]).length,0);assert.equal(sameKeys([[a],[{...a,sector:'COM'}]]).length,0);assert.throws(()=>sameKeys([[a],[{...a,actual_gwh:101}]]),/actuals differ/);assert.equal(sameKeys([[a],[{...a,forecast_gwh:95}]]).length,1);assert.equal(sameKeys([[a],[{...a,actual_gwh:100+1e-11}]]).length,1);
});
test('native, annual, h60 and reserve interval gates cannot synthesize probabilities',()=>{
 assert.ok(intervalRestriction('M','CAL-DAMP_R20','1','native90','80','ALL'));assert.ok(intervalRestriction('M','CAL-DAMP_MIX','1','native90','90','ALL'));assert.equal(intervalRestriction('M','CAL-DAMP_MIX','1','native90','90','ALL','reserve'),null);assert.equal(intervalRestriction('M','CAL-DAMP_R20','60','native90','90','ALL'),null);assert.ok(intervalRestriction('M','NAIVE','60','expanding_absolute','90','ALL'));
 assert.ok(intervalRestriction('A','C3','1','expanding_absolute','90','COM'));assert.ok(intervalRestriction('A','C3','10','expanding_absolute','90','ALL'));assert.ok(intervalRestriction('M','NAIVE','24','expanding_absolute','90','ALL','reserve'));
 assert.equal(effectiveTier('A','auto'),'annual_exploratory10');assert.equal(effectiveTier('M','auto'),'primary24');assert.equal(intervalRequest('development','M','IN','AR-D1','expanding_absolute','95').context.level,95);
});
test('percentage conversion preserves score-skill units and raw GWh bias',()=>{
 const r=scaled([{coverage:.87,width_pct:11.25,mean_score_skill:31,bias:-20}],['coverage'])[0];near(r.coverage_percent,87);assert.equal(r.width_pct,11.25);assert.equal(r.mean_score_skill,31);assert.equal(r.bias,-20);
});
test('real PI-1 paired headlines have distinct 28/12-cell references and exact original scales',async()=>{
 const rows=await load('pi1_paired_summary');for(const [model,cells,gain] of [['AR-D1',28,30.98404124731997],['CAL-DAMP_MIX',12,31.7]] as const){const r=rows.find(r=>r.period==='development'&&r.frequency==='M'&&r.horizon===1&&r.model===model&&r.method==='expanding_absolute'&&r.level===90&&r.tier==='primary24')!;assert.equal(r.cells,cells);if(model==='AR-D1')near(r.mean_score_skill,gain);else near(r.mean_score_skill,31.7,.05);}
 const a=rows.find(r=>r.model==='AR-D1'&&r.horizon===1&&r.level===90&&r.method==='expanding_absolute'&&r.period==='development')!,c=rows.find(r=>r.model==='CAL-DAMP_MIX'&&r.horizon===1&&r.level===90&&r.method==='expanding_absolute'&&r.period==='development')!;assert.notEqual(a.ref_coverage,c.ref_coverage);assert.notEqual(a.median_ref_width_pct,c.median_ref_width_pct);
});
test('saved empirical bounds preserve negative limits, count tiers and resolution cutoffs; native is distinct',async()=>{
 const rs=await load('interval_paths',{period:'development',frequency:'M',geography:'IN',model:'AR-D1',method:'expanding_absolute',level:95});assert.ok(rs.length);assert.ok(rs.every(r=>Number(r.cal_n)>=24&&String(r.last_resolved_target)<=String(r.origin)&&Number(r.lo)<=Number(r.hi)));
 const native=await load('interval_paths',{period:'development',frequency:'M',geography:'IN',model:'CAL-DAMP_R20',method:'native90',level:90});assert.ok(native.some(r=>r.horizon===60));assert.ok(native.every(r=>r.cal_n===0));
 const source:Row[]=[{...rs[0],lo:-100,hi:10}];assert.equal(source[0].lo,-100);assert.equal(filterEndpoints(source,String(source[0].sector),String(source[0].horizon),'1960','2026')[0].lo,-100);
});
test('original CE-2 B0 comparisons retain R20 lineage, matched references and signed GWh bias',async()=>{
 const source=await load('ce2_paired',{frequency:'M',geography:'IN'});const rows=ceRows(source,'ALL','BI/B0','10y');assert.ok(rows.length);for(const r of rows){assert.equal(r.reference,'CGL/NAIVE');assert.equal(r.sample,'sales');near(r.candidate_wape_percent,Number(r.candidate_wape)*100);near(r.skill_percent,Number(r.skill)*100);assert.ok(!('candidate_bias_percent'in r));assert.ok(['better','worse','within ±1%'].includes(String(r.equivalence1)));}
});
test('reserve has frozen December 2024 calibration and negative B0 group evidence',async()=>{
 const rows=await load('interval_paths',{period:'reserve',frequency:'M',geography:'IN',model:'B0_MIX',method:'expanding_absolute',level:90});assert.ok(rows.every(r=>String(r.last_resolved_target)<='2024-12'));assert.ok(rows.every(r=>[1,3,6,12].includes(Number(r.horizon))));
 const summary=await load('reserve_direct_summary');const b0=summary.filter(r=>r.model==='B0_10y'&&r.normal==='MIX'&&r.reference_model==='NAIVE_none'&&r.scope==='fixed_path');assert.ok(b0.length);assert.ok(b0.every(r=>Number(r.mean_skill)<0));
});
test('histograms describe only displayed actual-minus-forecast errors, omit missing observations and preserve counts',()=>{
 const rows=[{actual_gwh:5,forecast_gwh:10},{actual_gwh:20,forecast_gwh:10},{actual_gwh:10,forecast_gwh:10},{actual_gwh:null,forecast_gwh:10}] as Row[];const hist=histogram(rows,3);assert.equal(hist.reduce((n,r)=>n+Number(r.count),0),3);assert.equal(hist[0].lower,-5);assert.equal(hist.at(-1)?.upper,10);assert.equal(isContinuousMonthly([{target:'2020-01'},{target:'2020-03'}]),false);
});

test('target eras include annual/monthly boundaries and exclude post-2024 reserve targets',()=>{
 const rows:Row[]=[{target:'2019'},{target:'2019-12'},{target:'2020'},{target:'2020-01'},{target:'2024'},{target:'2024-12'},{target:'2025'},{target:'2025-01'},{target:'2026-09'}];
 assert.deepEqual(eraRows(rows,'2020to2024').map(r=>r.target),['2020','2020-01','2024','2024-12']);
 assert.deepEqual(eraRows(rows,'through2019').map(r=>r.target),['2019','2019-12']);
 assert.deepEqual(eraRows(rows,'all'),rows);
});
test('era-filtered reserve endpoints and histogram stay empty for the 2020–2024 selection',async()=>{
 const source=await load('interval_paths',{period:'reserve',frequency:'M',geography:'IN',model:'AR-D1',method:'expanding_absolute',level:90});
 const reserve=filterEndpoints(source,'ALL','1','2025','2026');assert.equal(reserve.length,21);
 const selected=eraRows(reserve,'2020to2024');assert.equal(selected.length,0);assert.deepEqual(histogram(selected),[]);
 assert.equal(eraRows(reserve,'all').length,21);
 const annual=await load('interval_paths',{period:'development',frequency:'A',geography:'IN',model:'C3',method:'expanding_absolute',level:90});
 const annualSelected=eraRows(filterEndpoints(annual,'ALL','1','2015','2024'),'2020to2024');
 assert.ok(annualSelected.some(r=>r.target==='2020'));assert.ok(annualSelected.every(r=>Number(r.target)>=2020&&Number(r.target)<=2024));
});
