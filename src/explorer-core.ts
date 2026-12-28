import {eiaValue,number,type Row} from './data-core.ts';
export const measures={sales_mwh:'Electricity sales',customers:'Reported customers',revenue_kusd:'Retail revenue',price_cents_kwh:'Average retail price',use_kwh_per_customer:'Use per customer'};
export const units:Record<string,string>={sales_mwh:'GWh',customers:'accounts',revenue_kusd:'million USD',price_cents_kwh:'cents / kWh',use_kwh_per_customer:'kWh / account'};
export const nativeUnits:Record<string,string>={sales_mwh:'MWh',customers:'accounts',revenue_kusd:'thousand USD',price_cents_kwh:'cents / kWh',use_kwh_per_customer:'kWh / account'};
export const statusKeys:Record<string,string>={sales_mwh:'sales_status',customers:'customer_status',revenue_kusd:'revenue_status',price_cents_kwh:'price_status',use_kwh_per_customer:'use_status'};
export type Selection={geo:string;sector:string};
export type ObservationSeries={selection:Selection;rows:Row[]};
export function periods(frequency:string,from:string,to:string):string[]{
 const out:string[]=[];for(let y=Number(from);y<=Number(to);y++)if(frequency==='A')out.push(String(y));else for(let m=1;m<=12;m++)out.push(`${y}-${String(m).padStart(2,'0')}`);return out;
}
export function commonBases(series:ObservationSeries[],measure:string,frequency:string,from:string,to:string){
 const maps=series.map(s=>new Map(s.rows.filter(r=>r.sector===s.selection.sector).map(r=>[String(r.period),eiaValue(r,measure)])));
 return periods(frequency,from,to).filter(t=>maps.every(m=>{const n=m.get(t);return typeof n==='number'&&Number.isFinite(n)&&n!==0;}));
}
// Do not bridge incompatible source classification regimes in class-specific growth/index comparisons.
// ALL is a source-defined total; its own continuity is retained rather than reconstructed from classes.
function regime(r:Row){const y=Number(String(r.period).slice(0,4));return r.classification_regime||(y<1984?'pre-1984':y<2003?'other_1984_2002':'transport_2003_on');}
function compatible(a:Row,b:Row,sector:string){return sector==='ALL'||regime(a)===regime(b);}
export function transformSeries(input:ObservationSeries,measure:string,frequency:string,view:string,from:string,to:string,base:string):Row[]{
 const source=input.rows.filter(r=>r.sector===input.selection.sector);const map=new Map(source.map(r=>[String(r.period),r]));const baseRow=map.get(base);
 return periods(frequency,from,to).map(period=>{
  const r=map.get(period);const value=r?eiaValue(r,measure):null;let display=value;let reference:Row|undefined;let reason=r?(value===null?'missing_or_ineligible':'accepted'):'no_source_record';
  if(view==='yoy')reference=map.get(frequency==='A'?String(Number(period)-1):String(Number(period.slice(0,4))-1)+period.slice(4));
  else if(view==='index')reference=baseRow;
  if(view!=='level'){
   const denominator=reference?eiaValue(reference,measure):null;
   if(value===null){display=null;}
   else if(!reference||denominator===null||denominator===0){display=null;reason='missing_or_zero_reference';}
   else if(r&&!compatible(r,reference,input.selection.sector)){display=null;reason='classification_boundary';}
   else display=view==='yoy'?100*(value/denominator-1):100*value/denominator;
  }
  return {...r,geography:input.selection.geo,sector:input.selection.sector,frequency,period,
   publication_release:'EDL-publication-2026-12-27-v1',display_measure:measure,transformation:view,
   display_unit:view==='yoy'?'percent YoY':view==='index'?'index (base=100)':units[measure],
   display_value:display,display_status:reason,base_period:view==='index'?base:null,
   source_value:r?.[measure]??null,source_unit:nativeUnits[measure],source_measure_status:r?.[statusKeys[measure]]??(input.selection.geo==='MW5'?(value===null?'incomplete_or_unavailable_sum':'archived_complete_sum'):'no_source_record'),
   reference_period:reference?.period??null,reference_value:reference?eiaValue(reference,measure):null,
   reference_source_record_id:reference?.source_record_id??null,reference_source_product:reference?.source_product??null,
   reference_source_file:reference?.source_file??null,reference_source_sheet:reference?.source_sheet??null,reference_source_row:reference?.source_row??null,
   reference_classification_regime:reference?.classification_regime??null};
 });
}
export function annualAccounting(rows:Row[],geo:string,from:string,to:string):{rows:Row[];base:string;end:string}{
 const classes=['RES','COM','IND'];const available=periods('A',from,to).filter(t=>classes.every(c=>{
  const r=rows.find(r=>r.period===t&&r.sector===c);return r&&['sales_mwh','customers','use_kwh_per_customer'].every(k=>{const n=number(r[k]);return n!==null&&n>0;});}));
 const end=available.at(-1)||'';
 const comparable=available.filter(t=>classes.every(c=>compatible(rows.find(r=>r.period===t&&r.sector===c)!,rows.find(r=>r.period===end&&r.sector===c)!,c)));
 const base=comparable[0]||'';
 return {base,end,rows:base&&end&&base!==end?classes.map(sector=>{
  const a=rows.find(r=>r.period===base&&r.sector===sector)!,b=rows.find(r=>r.period===end&&r.sector===sector)!;
  const growth=(k:string)=>100*((b[k] as number)/(a[k] as number)-1);
  const sales=growth('sales_mwh'),customer=growth('customers'),use=growth('use_kwh_per_customer');
  return {geography:geo,sector,base_period:base,end_period:end,sales_change_pct:sales,customer_change_pct:customer,use_change_pct:use,
   interaction_pp:customer*use/100,identity_residual_pp:sales-customer-use-customer*use/100,
   base_sales_mwh:a.sales_mwh,end_sales_mwh:b.sales_mwh,base_customers:a.customers,end_customers:b.customers,base_use_kwh_per_customer:a.use_kwh_per_customer,end_use_kwh_per_customer:b.use_kwh_per_customer,
   base_source_record_id:a.source_record_id??null,end_source_record_id:b.source_record_id??null,
   base_source_file:a.source_file??null,end_source_file:b.source_file??null,base_source_sheet:a.source_sheet??null,end_source_sheet:b.source_sheet??null,
   base_source_row:a.source_row??null,end_source_row:b.source_row??null,source_product:a.source_product,source_vintage:a.source_vintage??null,publication_release:'EDL-publication-2026-12-27-v1'};
 }):[]};
}
