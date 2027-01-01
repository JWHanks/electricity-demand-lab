// Descriptive follow-up: aggregate existing predictions without changing the frozen study.
export function summarizeSeasonalSales(rows,months){
 const methods=['R20','MIX','T40','GBC-EW10-30'];
 const scores=methods.map(method=>{
  const errors=[];
  for(let year=2013;year<=2024;year++){
   const group=rows.filter(r=>r.panel==='primary'&&r.method===method&&Number(r.year)===year&&months.includes(Number(r.month)));
   if(group.length!==months.length||new Set(group.map(r=>Number(r.month))).size!==months.length)throw new Error('Incomplete or duplicated seasonal target: '+method+' '+year);
   if(group.some(r=>!Number.isFinite(Number(r.E))))throw new Error('Invalid saved sales error');
   errors.push(group.reduce((sum,r)=>sum+Number(r.E),0));
  }
  return {method,n:errors.length,months:[...months],RMSE_GWh:Math.sqrt(errors.reduce((sum,e)=>sum+e*e,0)/errors.length),MAE_GWh:errors.reduce((sum,e)=>sum+Math.abs(e),0)/errors.length,bias_GWh:errors.reduce((sum,e)=>sum+e,0)/errors.length};
 });
 const baseline=scores.find(r=>r.method==='R20').RMSE_GWh;
 if(!(baseline>0))throw new Error('Seasonal baseline must have positive RMSE');
 return scores.map(r=>({...r,RMSE_improvement_pct:100*(1-r.RMSE_GWh/baseline),status:'exploratory descriptive follow-up',year_grouping:'months within the same calendar-year forecast; not continuous cross-year winters'}));
}
