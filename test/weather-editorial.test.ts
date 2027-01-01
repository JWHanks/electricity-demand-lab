import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import type {Row,Context} from '../src/data-core.ts';
import {renderWeatherEditorial} from '../scripts/weather-editorial.mjs';
test('editorial embeds exact matched results, annual/summer samples and ten-year rather than years-six-to-ten coverage',async()=>{
 const html=await renderWeatherEditorial();
 const match=html.match(/const DATA=(.*);\nconst names=/);assert.ok(match);
 const data=JSON.parse(match[1]) as {geo:Row[];sales:Row[];coverage:Row[];winter:Row[];winterBroader:Row[]};assert.equal(data.geo.length,87);assert.equal(data.sales.length,8);assert.equal(data.coverage.length,4);
 const metadata=JSON.parse(await readFile('public/normal-weather-v1/metadata/nw_geographic_primary.json','utf8')) as {partitions:{context:Context;json_path:string}[]};
 for(const p of metadata.partitions){const saved=JSON.parse(gunzipSync(await readFile('public/normal-weather-v1/'+p.json_path)).toString('utf8')) as {columns:string[];rows:unknown[][]};const rows=saved.rows.map(row=>({...p.context,...Object.fromEntries(saved.columns.map((column,i)=>[column,row[i]]))}));assert.deepEqual(data.geo.filter(r=>r.geography===p.context.geography),rows);}
 assert.equal(data.winter.length,4);assert.equal(data.winterBroader.length,4);
 assert.ok(Math.abs(Number(data.winter.find(r=>r.method==='GBC-EW10-30')?.RMSE_improvement_pct)-3.2925164476680147)<1e-8);
 assert.ok(data.winter.every(r=>r.status==='exploratory descriptive follow-up'));
 assert.ok(data.sales.every(r=>r.sample==='primary_all'&&r.n===12));
 assert.ok(data.coverage.every(r=>r.level===.95&&r.window==='Y10'&&r.origins===13));
 assert.ok(html.includes('research.html?view=sales'));assert.ok(html.includes('research.html?view=uncertainty'));assert.ok(html.includes('location.replace(next.href)'));
 assert.ok(!html.includes('__DATA__'));assert.ok(!html.includes('__RELEASE_LABEL__'));
});
