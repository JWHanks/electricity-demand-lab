import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {commonBases,transformSeries,annualAccounting,periods} from '../src/explorer-core.ts';
import {type Row} from '../src/data-core.ts';
const near=(a:unknown,b:number)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<1e-8,`${a} != ${b}`);
async function archive(path:string){const p=JSON.parse(gunzipSync(await readFile('public/publication/data/'+path)).toString());return p.rows.map((r:unknown[])=>({...p.context,...Object.fromEntries(p.columns.map((c:string,i:number)=>[c,r[i]]))})) as Row[];}
test('common-base indexing uses one shared nonzero date; sparse calendars stay gaps',()=>{
 const a={selection:{geo:'IN',sector:'RES'},rows:[{sector:'RES',period:'2020-01',sales_mwh:0},{sector:'RES',period:'2020-03',sales_mwh:2000},{sector:'RES',period:'2020-04',sales_mwh:3000}]};
 const b={selection:{geo:'OH',sector:'RES'},rows:[{sector:'RES',period:'2020-01',sales_mwh:8000},{sector:'RES',period:'2020-03',sales_mwh:10000}]};
 assert.deepEqual(commonBases([a,b],'sales_mwh','M','2020','2020'),['2020-03']);
 const rows=transformSeries(a,'sales_mwh','M','index','2020','2020','2020-03');assert.equal(rows.length,12);assert.equal(rows[1].display_value,null);assert.equal(rows[1].display_status,'no_source_record');near(rows[2].display_value,100);near(rows[3].display_value,150);assert.equal(rows[3].reference_value,2);
});
test('class ratios reject classification boundaries and zero references without hiding source levels',()=>{
 const input={selection:{geo:'MW5',sector:'COM'},rows:[{sector:'COM',period:'2002',sales_mwh:100},{sector:'COM',period:'2003',sales_mwh:120}]};
 const ratio=transformSeries(input,'sales_mwh','A','yoy','2003','2003','');assert.equal(ratio[0].display_value,null);assert.equal(ratio[0].display_status,'classification_boundary');assert.equal(ratio[0].source_value,120);
 const total=transformSeries({...input,selection:{geo:'MW5',sector:'ALL'},rows:input.rows.map(r=>({...r,sector:'ALL'}))},'sales_mwh','A','yoy','2003','2003','');near(total[0].display_value,20);
 assert.equal(periods('M','2025','2024').length,0);
});
test('five real measures and transforms match independent source arithmetic; raw provenance retained',async()=>{
 const source=await archive('eia_history/IN/M.json.gz');const selection={geo:'IN',sector:'ALL'};
 for(const measure of ['sales_mwh','revenue_kusd','customers','price_cents_kwh','use_kwh_per_customer']){
  const curr=source.find(r=>r.period==='2024-01'&&r.sector==='ALL')!,prev=source.find(r=>r.period==='2023-01'&&r.sector==='ALL')!;
  const scale=['sales_mwh','revenue_kusd'].includes(measure)?1000:1;
  for(const view of ['level','yoy','index']){
   const row=transformSeries({selection,rows:source},measure,'M',view,'2024','2024','2023-01')[0];
   const expected=view==='level'?(curr[measure] as number)/scale:view==='yoy'?100*((curr[measure] as number)/(prev[measure] as number)-1):100*(curr[measure] as number)/(prev[measure] as number);
   near(row.display_value,expected);assert.equal(row.source_value,curr[measure]);assert.equal(row.source_record_id,curr.source_record_id);assert.equal(row.source_file,curr.source_file);
  }
 }
});
test('archived Midwest-5 uses complete sums and weighted ratios, independently checked against five states',async()=>{
 const mw=await archive('eia_mw5/A.json.gz');const states=await Promise.all(['IN','IL','MI','OH','WI'].map(g=>archive('eia_history/'+g+'/A.json.gz')));
 for(const sector of ['ALL','RES','COM','IND']){
  const parts=states.map(rows=>rows.find(r=>r.period==='2024'&&r.sector===sector)!);const row=mw.find(r=>r.period==='2024'&&r.sector===sector)!;
  for(const field of ['sales_mwh','revenue_kusd','customers'])near(row[field],parts.reduce((n,r)=>n+(r[field] as number),0));
  near(row.price_cents_kwh,(row.revenue_kusd as number)/(row.sales_mwh as number)*100);near(row.use_kwh_per_customer,(row.sales_mwh as number)*1000/(row.customers as number));
 }
 assert.equal(mw.find(r=>r.period==='1960'&&r.sector==='RES')?.customers,null);
});
test('annual accounting uses a common complete latest regime; multiplicative identity retains interaction',async()=>{
 const source=await archive('eia_history/IN/A.json.gz');const result=annualAccounting(source,'IN','1960','2026');assert.equal(result.base,'2003');assert.equal(result.end,'2025');assert.equal(result.rows.length,3);
 for(const r of result.rows)near(r.identity_residual_pp,0);
 assert.equal(annualAccounting(source,'IN','2024','2024').rows.length,0);
 assert.equal(annualAccounting(source,'IN','2026','2026').rows.length,0);
});
