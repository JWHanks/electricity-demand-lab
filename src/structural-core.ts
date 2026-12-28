import type {Row,Context} from './data-core.ts';
export const structuralModels={BREAK:'BREAK · origin-specific step/hinge',E10:'E10 · archived weighted-history procedure',REGIME:'REGIME · origin-specific coefficient split'};
export function structuralDataset(geo:string){if(['IL','MI'].includes(geo))return 'structural_paths_IL_MI';if(['OH','WI'].includes(geo))return 'structural_paths_OH_WI';return 'structural_paths_'+geo;}
export function structuralRequest(geo:string,frequency:string,model:string,window:string):{id:string;context:Context}{return {id:structuralDataset(geo),context:{geography:geo,frequency,model_id:model,window}};}
export function chronologyRows(rows:Row[],geo:string,sector:string){return rows.filter(r=>r.geography===geo&&r.sector===sector);}
export function annualSegments(rows:Row[],geo:string,sector:string){return chronologyRows(rows,geo,sector).filter(r=>r.frequency==='A'&&r.series==='sales').sort((a,b)=>String(a.start).localeCompare(String(b.start)));}
export function annualMarkers(rows:Row[]){return rows.slice(1).map(r=>({at:String(r.start),label:'Annual segment '+r.start}));}
export function structuralHorizon(frequency:string,value:string){return value==='auto'?(frequency==='A'?'1':'12'):value;}
export function structuralShortWindow(frequency:string,value:string){return value==='auto'?(frequency==='A'?'20y':'15y'):value;}
export function detectionSummary(rows:Row[]):Row[]{
 const keys=[...new Set(rows.map(r=>[r.geography,r.sector,r.case].join('|')))];
 return keys.map(key=>{const selected=rows.filter(r=>[r.geography,r.sector,r.case].join('|')===key);const delays=selected.filter(r=>r.near_injected_date_alert!==null&&typeof r.delay_months==='number').map(r=>Number(r.delay_months)).sort((a,b)=>a-b);const middle=Math.floor(delays.length/2);return {geography:selected[0].geography,sector:selected[0].sector,case:selected[0].case,replicates:selected.length,any_alert:selected.filter(r=>r.first_alert!==null).length,near_date_alerts:selected.filter(r=>r.near_injected_date_alert!==null).length,conditional_median_delay:delays.length?(delays.length%2?delays[middle]:(delays[middle-1]+delays[middle])/2):null};});
}
export function regimeStatusSummary(rows:Row[]):Row[]{return [...new Set(rows.map(r=>String(r.status)))].map(status=>({status,attempts:rows.filter(r=>r.status===status).length}));}
export function structuralScoreRows(rows:Row[],geo:string,sector:string,frequency:string,model:string,window:string):Row[]{return rows.filter(r=>r.geography===geo&&r.sector===sector&&r.frequency===frequency&&r.model_id===model&&r.window===window).map(r=>({...r,mae_skill_percent:typeof r.skill==='number'?r.skill*100:null}));}
export function shortScoreRows(rows:Row[],geo:string,sector:string,frequency:string,model:string,reference:string):Row[]{return rows.filter(r=>r.geography===geo&&r.sector===sector&&r.frequency===frequency&&r.model_id===model&&r.reference===reference).map(r=>({...r,mae_skill_percent:typeof r.skill==='number'?r.skill*100:null}));}
