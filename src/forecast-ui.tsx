import React from 'react';
import {Select,geographies,researchSectors} from './common.tsx';
import {forecastModels,horizonOptions,procedureInfo} from './forecast-core.ts';
export type ForecastView={s:Record<string,string>;set:(k:string,v:string)=>void;reset:()=>void};
export const forecastYears=Object.fromEntries(Array.from({length:67},(_,i)=>[String(1960+i),String(1960+i)]));
export function Empty({title,children}:{title:string;children:React.ReactNode}){return <div className="load-state" role="status"><h3>{title}</h3><p>{children}</p></div>;}
export function CoreControls({s,set}:{s:ForecastView['s'];set:ForecastView['set']}){
 const models=Object.fromEntries(Object.entries(forecastModels).filter(([key])=>s.frequency==='A'?['NAIVE','ETS-DAMP','C3'].includes(key):!['ETS-DAMP','C3'].includes(key)));
 if(!models[s.model])models[s.model]=forecastModels[s.model]+' · unavailable for this frequency';
 const h:Record<string,string>={...horizonOptions[s.frequency as 'A'|'M']};if(!h[s.horizon])h[s.horizon]=s.horizon+' · unavailable';
 return <><Select label="Study geography" value={s.geo} options={geographies} onChange={v=>set('geo',v)}/><Select label="Customer class" value={s.sector} options={researchSectors} onChange={v=>set('sector',v)}/><Select label="Forecast product" value={s.frequency} options={{M:'Monthly endpoints',A:'Independent annual target-year sales'}} onChange={v=>set('frequency',v)}/><Select label="Archived model procedure" value={s.model} options={models} onChange={v=>set('model',v)}/><Select label="Forecast horizon" value={s.horizon} options={h} onChange={v=>set('horizon',v)}/></>;
}
export function DateControls({s,set}:{s:ForecastView['s'];set:ForecastView['set']}){return <><Select label="From target year" value={s.from} options={forecastYears} onChange={v=>set('from',v)}/><Select label="Through target year" value={s.to} options={forecastYears} onChange={v=>set('to',v)}/></>;}
export function ProcedureNote({s}:{s:ForecastView['s']}){return <p className="chart-note">{procedureInfo[s.model]} Annual sales are independent target-year observations, not cumulative multiyear energy. Revised historical vintage limits apply throughout.</p>;}
