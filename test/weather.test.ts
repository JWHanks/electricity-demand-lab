import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {methods,profileRows,monthAllowed,weatherScoreRows,matchedWeather,demandCellRows,demandPathRows,pctRows,sortRows} from '../src/weather-core.ts';
import type {Row} from '../src/data-core.ts';
const root='public/publication/';
async function load(id:string,context:Record<string,string>={}){const meta=JSON.parse(await readFile(root+'metadata/'+id+'.json','utf8'));const p=meta.partitions.find((p:{context:Record<string,string>})=>JSON.stringify(p.context)===JSON.stringify(context));assert.ok(p);const d=JSON.parse(gunzipSync(await readFile(root+p.json_path)).toString());return d.rows.map((v:unknown[])=>({...d.context,...Object.fromEntries(d.columns.map((k:string,i:number)=>[k,v[i]]))})) as Row[];}
const near=(a:unknown,b:number,tol=1e-9)=>assert.ok(typeof a==='number'&&Math.abs(a-b)<tol,`${a} != ${b}`);
test('all 16 methods are available; profile selection retains raw errors and no future mean is manufactured',async()=>{
 assert.equal(Object.keys(methods).length,16);const rs=await load('weather_profiles',{geography:'IN',element:'HDD65',method:'MIX'});
 assert.equal(profileRows(rs,'2024','month').length,12);assert.equal(profileRows(rs,'2024','10y').length,0);assert.equal(profileRows(rs,'2015','10y').length,1);
 assert.equal(profileRows(rs,'2024','month','JJA','1').length,0);assert.equal(monthAllowed(12,'DJF','all'),true);
 const a=profileRows(rs,'2015','10y')[0];near(a.forecast,5648.613153503893);near(a.err,(a.forecast as number)-(a.actual as number));
});
test('OFF30 begins at 2012 gate; seasonal/mean combinations remain unavailable',async()=>{
 const rs=await load('weather_profiles',{geography:'IN',element:'HDD65',method:'OFF30'});assert.equal(profileRows(rs,'2011','month').length,0);assert.equal(profileRows(rs,'2012','month').length,12);
 const scores=await load('wn1_weather_scores');assert.equal(weatherScoreRows(scores,'IN','HDD65','10y','DJF','2015plus').length,0);
 const earlier=matchedWeather(weatherScoreRows(scores,'IN','HDD65','month','all','2015plus'));assert.equal(earlier.length,15);assert.ok(!earlier.some(r=>r.method==='OFF30'));
 const official=matchedWeather(weatherScoreRows(scores,'IN','HDD65','month','all','official_common'));assert.equal(official.length,16);assert.ok(official.every(r=>r.origins===13));
});
test('native weather skill/bias and one-start ten-year limits preserve archived definitions',async()=>{
 const scores=await load('wn1_weather_scores');const local=weatherScoreRows(scores,'IN','HDD65','month','all','2015plus');const mix=local.find(r=>r.method==='MIX')!;near(mix.rmse_skill_pct,Number(mix.rmse_skill)*100);near(mix.bias,20.30,.005);
 const long=matchedWeather(weatherScoreRows(scores,'IN','HDD65','10y','all','2015plus'));assert.equal(long.find(r=>r.method==='MIX')?.origins,1);
 const sorted=sortRows(local,'rmse','asc');assert.ok(Number(sorted[0].rmse)<=Number(sorted.at(-1)!.rmse));
});
test('weather and demand headline scales reconcile exact published gains and practical counts',async()=>{
 const weather=await load('wn1_weather_rank');near(Number(weather.find(r=>r.method==='MIX'&&r.period==='pre2015')?.rmse_skill)*100,5.207114502592258);near(Number(weather.find(r=>r.method==='MIX'&&r.period==='2015plus')?.rmse_skill)*100,10.207723480776233);
 const portfolio=await load('wn1_demand_portfolio');const scaled=pctRows(portfolio,['mean_skill','median_wape']);
 for(const [model,period,gain,cells,c1,c2] of [['B0_10y','all',.9148141366649327,140,47,26],['B0_10y','2020plus',2.0629210828258446,140,84,57],['CAL_DAMP_expanding','all',1.309630340641845,60,22,15],['CAL_DAMP_expanding','2020plus',2.456453382738275,60,39,26]] as const){const r=scaled.find(r=>r.model===model&&r.period===period&&r.normal==='MIX')!;near(r.mean_skill_pct,gain);assert.equal(r.cells,cells);assert.equal(r.clears1,c1);assert.equal(r.clears2,c2);}
});
test('demand cell filters retain sparse budgets and scoped CAL/h60 availability without substituting scores',async()=>{
 const scores=await load('wn1_demand_scores');assert.equal(demandCellRows(scores,'CAL_DAMP_expanding','IL','ALL','1','all').length,0);assert.equal(demandCellRows(scores,'B0_10y','IN','ALL','60','2020plus').length,0);
 const budget=demandCellRows(scores,'B0_calendar_year','IN','ALL','12','2020plus');assert.equal(budget.length,3);assert.ok(budget.every(r=>r.n===4));
 const paths=await load('weather_demand_paths',{model:'B0_calendar_year',geography:'IN'});const recent=demandPathRows(paths,'ALL','12','2020plus');assert.equal(recent.length,12);assert.ok(recent.every(r=>String(r.origin).endsWith('-12')&&String(r.target).endsWith('-12')));
});
