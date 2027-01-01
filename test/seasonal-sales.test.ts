import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {summarizeSeasonalSales} from '../scripts/seasonal-sales.mjs';
test('winter follow-up reproduces saved monthly aggregation and reports its exploratory calendar-year scope',async()=>{
 const lines=(await readFile('public/normal-weather-v1/sources/sales_monthly.csv','utf8')).trim().split('\n');const columns=lines.shift()!.trim().split(',');
 // The required leading fields and trailing identifiers contain no quoted commas.
 const fields=['panel','method','year','month','E'];const indices=Object.fromEntries(fields.map(k=>[k,columns.indexOf(k)]));assert.ok(Object.values(indices).every(i=>i>=0));
 const rows=lines.map(line=>{const cells=line.split(',');return Object.fromEntries(fields.map(k=>[k,cells[indices[k]]]))});
 const winter=summarizeSeasonalSales(rows,[1,2,12]),broader=summarizeSeasonalSales(rows,[1,2,3,11,12]);
 const base=winter.find(r=>r.method==='R20')!,gbc=winter.find(r=>r.method==='GBC-EW10-30')!;
 assert.ok(Math.abs(base.RMSE_GWh-123.78484545216187)<1e-8);assert.ok(Math.abs(gbc.RMSE_GWh-119.70920905592901)<1e-8);assert.ok(Math.abs(gbc.RMSE_improvement_pct-3.2925164476680147)<1e-8);
 assert.ok(Math.abs(broader.find(r=>r.method==='GBC-EW10-30')!.RMSE_improvement_pct-1.9985990702774403)<1e-8);assert.ok(winter.every(r=>r.n===12&&r.status.startsWith('exploratory')&&r.year_grouping.includes('same calendar-year')));
 const duplicate=rows.find(r=>r.panel==='primary'&&r.method==='R20'&&r.year==='2013'&&r.month==='1')!;
 assert.throws(()=>summarizeSeasonalSales([...rows,duplicate],[1,2,12]),/duplicated/);assert.throws(()=>summarizeSeasonalSales(rows.filter(r=>r!==duplicate),[1,2,12]),/Incomplete/);
});
