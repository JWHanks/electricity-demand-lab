import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {profileRows,weatherScoreRows,matchedWeather,weatherPeriods,demandCellRows,pctRows} from '../src/weather-core.ts';
import type {Row} from '../src/data-core.ts';
const root='public/publication/';let profileChecks=0,mixChecks=0,weatherCells=0,demandCells=0,pathCases=0;
async function dataset(id:string){const metadata=JSON.parse(await readFile(root+'metadata/'+id+'.json','utf8'));const all:Row[]=[];for(const p of metadata.partitions){const x=JSON.parse(gunzipSync(await readFile(root+p.json_path)).toString());all.push(...x.rows.map((v:unknown[])=>({...x.context,...Object.fromEntries(x.columns.map((k:string,i:number)=>[k,v[i]]))})));}return all;}
const near=(a:unknown,b:number)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<Math.max(1e-8,Math.abs(b)*1e-12));
const profiles=await dataset('weather_profiles');
const map=new Map(profiles.map(r=>[[r.geography,r.element,r.method,r.start_year,r.horizon,r.month].join('|'),r]));
for(const r of profiles){
 assert.ok(Number(r.end_year)<=2024);if(r.method==='OFF30')assert.ok(Number(r.start_year)>=2012);
 near(r.err,Number(r.forecast)-Number(r.actual));near(r.ref_err,Number(r.reference)-Number(r.actual));
 const selected=profileRows([r],String(r.start_year),String(r.horizon));assert.equal(selected[0],r);profileChecks++;
 if(r.method==='MIX'){
  const key=(method:string)=>[r.geography,r.element,method,r.start_year,r.horizon,r.month].join('|');
  const r20=map.get(key('R20'))!,t30=map.get(key('T30'))!;assert.ok(r20&&t30);near(r.forecast,.5*Number(r20.forecast)+.5*Number(t30.forecast));near(r.reference,Number(r20.forecast));mixChecks++;
 }
}
for(const id of ['wn1_weather_scores','wn1_weather_seasons']){
 const source=await dataset(id);const groups=new Map<string,Row[]>();
 for(const r of source){const key=[r.geography,r.element,r.horizon||r.season,r.period].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(r);}
 for(const group of groups.values()){
  const r=group[0],season=id==='wn1_weather_seasons'?String(r.season):'all',h=id==='wn1_weather_seasons'?'month':String(r.horizon);
  const eligible=weatherScoreRows(group,String(r.geography),String(r.element),h,season,String(r.period));const matched=matchedWeather(eligible);
  assert.equal(matched.length,eligible.length,'Unequal comparison group '+JSON.stringify(r));
  for(const row of matched){if(row.method==='OFF30')assert.equal(row.period,'official_common');if(row.rmse_skill!==null)near(row.rmse_skill_pct,Number(row.rmse_skill)*100);weatherCells++;}
 }
}
const demand=await dataset('wn1_demand_scores');const groups=new Map<string,Row[]>();
for(const r of demand){const key=[r.model,r.geography,r.sector,r.horizon,r.period].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(r);}
for(const group of groups.values()){
 const r=group[0];const shown=demandCellRows(group,String(r.model),String(r.geography),String(r.sector),String(r.horizon),String(r.period));assert.equal(shown.length,3);
 const ref=shown.find(r=>r.normal==='R20')!;for(const x of shown){assert.equal(x.n,ref.n);near(x.ref_mae,Number(ref.mae));near(x.skill_pct,Number(x.skill)*100);near(x.wape_pct,Number(x.wape)*100);near(x.bias_pct_pct,Number(x.bias_pct)*100);demandCells++;}
}
const paths=await dataset('weather_demand_paths');const cases=new Map<string,Row[]>();
for(const r of paths){const key=[r.model,r.geography,r.sector,r.origin,r.target,r.horizon].join('|');if(!cases.has(key))cases.set(key,[]);cases.get(key)!.push(r);}
for(const rows of cases.values()){assert.equal(rows.length,3);const ref=rows.find(r=>r.normal==='R20')!;for(const r of rows){near(r.reference,Number(ref.forecast));near(r.actual_gwh,Number(ref.actual_gwh));}pathCases++;}
const rank=await dataset('wn1_weather_rank'),portfolio=await dataset('wn1_demand_portfolio'),horizon=await dataset('wn1_weather_horizon_pooled');
const expected=[['pre2015','MIX',5.207114502592258],['2015plus','MIX',10.207723480776233],['pre2015','R30',-9.015138196223461],['2015plus','R30',-15.035148929526878],['2015plus','T30',16.605309453494872],['2015plus','T40',25.28800988942863]];
for(const [period,method,value] of expected){const r=rank.find(r=>r.period===period&&r.method===method)!;near(Number(r.rmse_skill)*100,Number(value));}
const counts=[['month',10],['1y',10],['3y',8],['5y',6],['10y',1]];for(const [h,n] of counts){const r=horizon.find(r=>r.period==='2015plus'&&r.method==='MIX'&&r.horizon===h)!;assert.equal(r.cells,21);assert.equal(r.median_origins,n);}
const headline=pctRows(portfolio.filter(r=>r.normal==='MIX'&&['all','2020plus'].includes(String(r.period))),['mean_skill']);
const result={passed:true,profile_rows_preserved:profileChecks,mix_component_checks:mixChecks,matched_weather_score_rows:weatherCells,matched_demand_score_rows:demandCells,three_normal_path_cases:pathCases,headline_rows:headline,scope:'Presentation and archived arithmetic validation only; no new scores, fits or normal selection.'};
await writeFile('../review/weather-audit.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,headline_rows:headline.length}));
