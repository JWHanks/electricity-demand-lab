export type SeasonalSalesScore={method:string;n:number;months:number[];RMSE_GWh:number;MAE_GWh:number;bias_GWh:number;RMSE_improvement_pct:number;status:string;year_grouping:string};
export function summarizeSeasonalSales(rows:Record<string,unknown>[],months:number[]):SeasonalSalesScore[];
