import type {Row,Context} from './data-core.ts';
export const forecastModels:Record<string,string>={'AR-D1':'AR-D1 · h1 challenger','B0_MIX':'B0 MIX · conventional reference','CAL-DAMP_MIX':'CAL-DAMP MIX · scoped challenger',NAIVE:'Naïve · mandatory benchmark','AR-D12':'AR-D12 · diagnostic',B0_R20:'B0 R20 · original reference','CAL-DAMP_R20':'CAL-DAMP R20 · native archive',C1:'C1 · equal blend, diagnostic except frozen h24','D-LIN':'D-LIN · original archive','ETS-DAMP':'Damped ETS · annual archive',C3:'C3 · annual blend; long leads diagnostic'};
export const intervalMethods:Record<string,string>={expanding_absolute:'Expanding absolute errors',expanding_relative:'Expanding errors / forecast',recent_absolute:'Trailing absolute errors (60 months / 10 years)',recent_relative:'Trailing errors / forecast',native90:'Native CAL-DAMP · 90% only; MIX reserve-only'};
export const horizonOptions={M:{'1':'1 month','3':'3 months','6':'6 months','12':'12 months','24':'24 months','60':'60 months · diagnostic'},A:{'1':'1 target year','3':'3 target years','5':'5 target years','10':'10 target years · descriptive only'}};
export const ceModels:Record<string,string>={'ARDL/AR-D1':'AR-D1 · original CE-2','ARDL/AR-D12':'AR-D12 · original CE-2','BI/B0':'B0 · original R20','SS/CAL-DAMP':'CAL-DAMP · original R20','CGL/D-LIN':'D-LIN · original CE-2','BLEND/C1':'C1 · original CE-2','BI/BREAK':'Break model · archived diagnostic','BI/E10':'E10 · archived diagnostic','BI/REGIME':'Regime model · archived diagnostic','BLEND/C3':'C3 · original CE-2'};
export const ceWindows={ '10y':'10 years','15y':'15 years','20y':'20 years',expanding:'Expanding','expanding-economic':'Expanding economic history'};
export function scaled(rows:Row[],fields:string[]):Row[]{return rows.map(r=>({...r,...Object.fromEntries(fields.map(k=>[k+'_percent',typeof r[k]==='number'?Number(r[k])*100:null]))}));}
export function effectiveTier(frequency:string,tier:string){return tier==='auto'?(frequency==='A'?'annual_exploratory10':'primary24'):tier;}
export function intervalRestriction(frequency:string,model:string,horizon:string,method:string,level:string,sector:string,period='development'):string|null{
 if(method==='native90'&&(!((model==='CAL-DAMP_R20')||(period==='reserve'&&model==='CAL-DAMP_MIX'))||level!=='90'||frequency!=='M'))return 'Development native intervals are monthly CAL-DAMP R20 at 90%; the reserve archive also contains saved CAL-DAMP MIX at 90%. No missing levels or distribution are inferred.';
 if(period==='reserve'&&(frequency!=='M'||!['1','3','6','12'].includes(horizon)))return 'Reserve interval evidence is monthly h1/3/6/12 only; no annual or h24/h60 validation is available.';
 if(frequency==='A'&&(sector!=='ALL'||horizon==='10'))return 'Annual class and ten-year evaluated probabilities are insufficient. Use the separately labeled descriptive horizon-limits view.';
 if(horizon==='60'&&method!=='native90')return 'No evaluated empirical 60-month interval exists. Native 90% CAL-DAMP R20 and descriptive historical ranges are distinct evidence.';
 return null;
}
export function intervalRequest(period:string,frequency:string,geo:string,model:string,method:string,level:string):{id:string;context:Context}{return {id:'interval_paths',context:{period,frequency,geography:geo,model,method,level:Number(level)}};}
export function endpointKey(r:Row){return [r.frequency,r.geography,r.sector,r.origin,r.target,r.horizon].join('|');}
export function sameKeys(series:Row[][]){if(!series.length)return [];const maps=series.map(rows=>new Map(rows.map(r=>[endpointKey(r),r])));return [...maps[0].keys()].filter(k=>maps.every(m=>m.has(k))).map(k=>{
 const rows=maps.map(m=>m.get(k)!);const actual=rows[0].actual_gwh;if(rows.some(r=>r.actual_gwh!==actual&&!(typeof r.actual_gwh==='number'&&typeof actual==='number'&&Math.abs(r.actual_gwh-actual)<=1e-8)))throw new Error('Archived actuals differ on a matched forecast key.');return rows;
 });}
export function filterEndpoints(rows:Row[],sector:string,horizon:string,from:string,to:string){return rows.filter(r=>r.sector===sector&&Number(r.horizon)===Number(horizon)&&Number(String(r.target).slice(0,4))>=Number(from)&&Number(String(r.target).slice(0,4))<=Number(to));}
export function eraRows(rows:Row[],era:string){
 if(era==='all')return rows;
 return rows.filter(r=>{
  const year=Number(String(r.target).slice(0,4));
  if(!Number.isInteger(year))return false;
  return era==='through2019'?year<=2019:era==='2020to2024'&&year>=2020&&year<=2024;
 });
}
export function classification(skill:unknown,threshold:number){return typeof skill!=='number'?'unavailable':skill>threshold?'better':skill< -threshold?'worse':'within ±'+threshold*100+'%';}
export function ceRows(rows:Row[],sector:string,model:string,window:string):Row[]{return scaled(rows.filter(r=>r.sector===sector&&r.model===model&&r.window===window&&r.sample==='sales'&&r.reference==='CGL/NAIVE'&&r.comparison==='naive'),['candidate_wape','reference_wape','skill','pre2020_skill','2020plus_skill']).map(r=>({...r,equivalence1:classification(r.skill,.01),equivalence2:classification(r.skill,.02)}));}
export function histogram(rows:Row[],bins=12):Row[]{const values=rows.filter(r=>typeof r.actual_gwh==='number'&&typeof r.forecast_gwh==='number').map(r=>Number(r.actual_gwh)-Number(r.forecast_gwh)).filter(Number.isFinite);if(!values.length)return [];const min=Math.min(...values),max=Math.max(...values),step=(max-min||1)/bins;const out=Array.from({length:bins},(_,i)=>({lower:min+i*step,upper:min+(i+1)*step,count:0}));for(const n of values)out[Math.min(bins-1,Math.floor((n-min)/step))].count++;return out;}
export function isContinuousMonthly(rows:Row[]){const dates=[...new Set(rows.map(r=>String(r.target)))].sort();return dates.every((t,i)=>!i||(Number(t.slice(0,4))*12+Number(t.slice(5,7)))-(Number(dates[i-1].slice(0,4))*12+Number(dates[i-1].slice(5,7)))===1);}
export const procedureInfo:Record<string,string>={NAIVE:'Monthly S2-CGL-v1 10y/R20 cyclical last-12 benchmark; annual 4C-v1 expanding last-year benchmark.', 'AR-D1':'S2-AE-v1 · 10y · R20 · h1 challenger; higher horizons diagnostics.','AR-D12':'S2-AE-v1 · 10y · R20 · diagnostic.',B0_MIX:'S2-BI-v1 + WN-1 · fixed 10y parameters · MIX; failed CE-4 reference.',B0_R20:'S2-BI-v1 · fixed 10y parameters · R20 original reference.','CAL-DAMP_MIX':'S2-SS-v1 + WN-1 · fixed expanding state/parameters · MIX; IN/MW5/US only.','CAL-DAMP_R20':'S2-SS-v1 · fixed expanding state/parameters · R20; native 90% only.',C1:'PI-1 fixed equal D-LIN/NAIVE blend, CGL lineage · 10y · R20.', 'D-LIN':'S2-CGL-v1 · 10y · original calendar/trend/weather archive.', 'ETS-DAMP':'4C-v1 · expanding independent annual target-year sales.',C3:'PI-1 fixed equal annual NAIVE/ETS blend, 4C-v1 lineage · expanding.'};
