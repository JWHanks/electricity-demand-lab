import type {Row} from './data-core.ts';
export const normalMethods=['R20','MIX','T40','GBC-EW10-30'];
export const methodLabel=(m:string)=>m==='GBC-EW10-30'?'GBC':m;
export const methodColors:Record<string,string>={R20:'#697b8e',MIX:'#8860a4',T40:'#b98331','GBC-EW10-30':'#117f79'};
export const studyGeographies:Record<string,string>={IN:'Indiana',MW5:'Midwest-5',US:'National'};
export function selectedMethods(rows:Row[],all=false){return all?rows:normalMethods.flatMap(method=>rows.filter(r=>r.method===method));}
export function annualSalesRows(rows:Row[],year:string){return selectedMethods(rows.filter(r=>String(r.year)===year));}
export function salesSeries(rows:Row[]){return normalMethods.map(m=>({name:methodLabel(m),values:[...rows].filter(r=>r.method===m).sort((a,b)=>Number(a.month)-Number(b.month)).map(r=>r.sales_GWh as number),color:methodColors[m]}));}
export function comparisonScope(panel:string,sample:string,geo:string){const local=panel==='FIX40'&&sample==='ALL';return {local,geography:local?(studyGeographies[geo]||'Indiana'):'National'};}
