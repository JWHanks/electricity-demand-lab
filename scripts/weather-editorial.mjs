import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {summarizeSeasonalSales} from './seasonal-sales.mjs';
const root='public/normal-weather-v1/';
async function load(id,context={}){
 const meta=JSON.parse(await readFile(root+'metadata/'+id+'.json','utf8'));
 const p=meta.partitions.find(p=>JSON.stringify(p.context)===JSON.stringify(context)||Object.keys(p.context).length===Object.keys(context).length&&Object.entries(context).every(([k,v])=>p.context[k]===v));
 if(!p)throw new Error('Editorial source unavailable: '+id+' '+JSON.stringify(context));
 const d=JSON.parse(gunzipSync(await readFile(root+p.json_path)));
 if(d.release!=='NW-study-2026-12-30-v1')throw new Error('Editorial release mismatch');
 return d.rows.map(row=>({...p.context,...Object.fromEntries(d.columns.map((c,i)=>[c,row[i]]))}));
}
export async function renderWeatherEditorial(){
 const geo=(await Promise.all(['National','Indiana','Midwest-5'].map(geography=>load('nw_geographic_primary',{geography})))).flat();
 const sales=(await Promise.all(['annual','summer'].map(season=>load('sales_metrics',{sample:'primary_all',season})))).flat();
 const monthly=(await Promise.all(Array.from({length:12},(_,i)=>load('sales_monthly',{panel:'primary',year:2013+i})))).flat();
 const winter=summarizeSeasonalSales(monthly,[1,2,12]);
 const winterBroader=summarizeSeasonalSales(monthly,[1,2,3,11,12]);
 const coverage=(await load('nw_predictive_coverage')).filter(r=>r.level===.95&&r.window==='Y10');
 if(geo.length!==87||sales.length!==8||coverage.length!==4)throw new Error('Editorial support changed');
 const template=await readFile('scripts/normal-weather-editorial.html','utf8');
 return template.replace('__DATA__',JSON.stringify({geo,sales,coverage,winter,winterBroader}).replaceAll('<','\\u003c')).replace('<span class="badge">__RELEASE_LABEL__</span>',process.env.PUBLIC_RELEASE==='true'?'':'<span class="badge">Private release candidate</span>');
}
