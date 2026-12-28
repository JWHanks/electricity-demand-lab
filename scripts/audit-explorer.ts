import {readFile,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {transformSeries} from '../src/explorer-core.ts';
import type {Row} from '../src/data-core.ts';
const root='public/publication/';let checked=0,partitions=0;
for(const name of ['eia_history','eia_mw5']){
 const meta=JSON.parse(await readFile(root+'metadata/'+name+'.json','utf8'));
 for(const part of meta.partitions){
  const raw=JSON.parse(gunzipSync(await readFile(root+part.json_path)).toString());
  const rows:Row[]=raw.rows.map((r:unknown[])=>({...raw.context,...Object.fromEntries(raw.columns.map((c:string,i:number)=>[c,r[i]]))}));
  const geo=String(rows[0].geography),freq=String(rows[0].frequency);const from=freq==='A'?'1960':'1990';
  for(const sector of new Set(rows.map(r=>String(r.sector)))){
   const lookup=new Map(rows.filter(r=>r.sector===sector).map(r=>[String(r.period),r]));
   for(const measure of ['sales_mwh','customers','revenue_kusd','price_cents_kwh','use_kwh_per_customer']){
    const base=[...lookup.values()].find(r=>typeof r[measure]==='number'&&r[measure]!==0);const basePeriod=String(base?.period||'');
    for(const view of ['level','yoy','index']){
     const display=transformSeries({selection:{geo,sector},rows},measure,freq,view,from,'2026',basePeriod);
     for(const r of display){
      const source=lookup.get(String(r.period));let expected:number|null=null;
      const original=source?.[measure];
      if(typeof original==='number'){
       if(view==='level')expected=original/(['sales_mwh','revenue_kusd'].includes(measure)?1000:1);
       else{
        const prev=freq==='A'?String(Number(r.period)-1):String(Number(String(r.period).slice(0,4))-1)+String(r.period).slice(4);
        const ref=view==='index'?base:lookup.get(prev);const denom=ref?.[measure];
        const classification=(row:Row)=>row.classification_regime||(Number(String(row.period).slice(0,4))<1984?'pre-1984':Number(String(row.period).slice(0,4))<2003?'other_1984_2002':'transport_2003_on');
        if(ref&&typeof denom==='number'&&denom!==0&&(sector==='ALL'||classification(source!)===classification(ref))) expected=view==='index'?100*original/denom:100*(original/denom-1);
       }
      }
      if(expected===null)assert.equal(r.display_value,null);else assert.ok(Math.abs(Number(r.display_value)-expected)<Math.max(1e-8,Math.abs(expected)*1e-12));
      assert.equal(r.source_value,original??null);if(source)assert.equal(r.source_record_id,source.source_record_id);checked++;
     }
    }
   }
  }
  partitions++;
 }
}
const result={passed:true,partitions,measure_transform_period_checks:checked,scope:'All 104 EIA state/DC/US plus 2 archived MW5 partitions; all saved classes; 5 measures; level/YoY/index; source precision/provenance and missing periods.',new_research:false};
await writeFile('../review/explorer-value-audit.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
