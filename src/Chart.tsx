import React,{useEffect,useRef,useState} from 'react';
import type {LineSeriesOption,BarSeriesOption} from 'echarts/charts';
import {syncDiagnostics} from './data.ts';
const tooltipFormats=[0,1,2].map(maximumFractionDigits=>new Intl.NumberFormat('en-US',{maximumFractionDigits}));
function tooltipValue(value:unknown,unit:string,precision?:number){
 const digits=precision??(/GWh|MWh|degree-days|accounts|Count|kWh \/ account/.test(unit)?0:unit==='cents / kWh'?2:1);
 return typeof value==='number'?tooltipFormats[digits].format(value):String(value??'—');
}
export type PlotSeries={name:string;values:(number|null)[];color:string;kind?:'line'|'bar';points?:boolean;dash?:boolean;band?:{lo:(number|null)[];hi:(number|null)[]}};
export default function Chart({x,series,unit,description,markers,precision}:{x:string[];series:PlotSeries[];unit:string;description:string;markers?:{at:string;label:string}[];precision?:number}) {
 const ref=useRef<HTMLDivElement>(null);const [error,setError]=useState('');
 useEffect(()=>{let dispose:undefined|(()=>void);let current=true;ref.current?.setAttribute('data-chart-ready','false');
  (async()=>{const {ec}=await import('./chart-runtime.ts');
   if(!current||!ref.current)return;
   const instance=ec.init(ref.current,undefined,{renderer:'svg'});const plotted:(LineSeriesOption|BarSeriesOption)[]=[];
   for(const s of series){if(s.band){plotted.push({type:'line',name:s.name+' lower bound',stack:'range-'+s.name,stackStrategy:'all',data:s.band.lo,symbol:'none',lineStyle:{opacity:0},areaStyle:{opacity:0},silent:true,tooltip:{show:false},emphasis:{disabled:true}});
    plotted.push({type:'line',name:s.name+' interval',stack:'range-'+s.name,stackStrategy:'all',data:s.band.hi.map((n,i)=>n===null||s.band!.lo[i]===null?null:n-s.band!.lo[i]!),symbol:'none',lineStyle:{opacity:0},areaStyle:{color:s.color,opacity:.12},silent:true,tooltip:{show:false},emphasis:{disabled:true}});}
    plotted.push({name:s.name,type:s.kind||'line',data:s.values,showSymbol:true,showAllSymbol:true,symbol:'circle',symbolSize:(_value:unknown,params:{dataIndex:number})=>{const i=params.dataIndex;return s.points||(s.values[i]!=null&&s.values[i-1]==null&&s.values[i+1]==null)?7:0;},connectNulls:false,lineStyle:{width:s.points?0:s.name==='Actual'?2:2.2,type:s.dash?'dashed':'solid'},itemStyle:{color:s.color},...(plotted.length===0&&markers?.length?{markLine:{silent:true,symbol:'none',lineStyle:{type:'dashed',color:'#9b526c'},label:{fontSize:11,formatter:'{b}',position:'insideEndTop'},data:markers.map(m=>({xAxis:m.at,name:m.label}))}}:{}),z:5});}
   instance.setOption({animation:false,aria:{enabled:true,label:{description}},textStyle:{fontFamily:'Arial, sans-serif',fontSize:13,color:'#4b5c6b'},legend:{type:'scroll',data:series.map(s=>s.name),top:0,left:0,itemWidth:20,itemHeight:3,textStyle:{fontSize:13,width:170,overflow:'truncate'}},grid:{left:64,right:20,top:60,bottom:44},tooltip:{trigger:'axis',renderMode:'richText',confine:true,valueFormatter:(value:unknown)=>tooltipValue(value,unit,precision)},xAxis:{type:'category',data:x,boundaryGap:series.some(s=>s.kind==='bar'),axisLine:{lineStyle:{color:'#cbd4dc'}},axisTick:{show:false},axisLabel:{hideOverlap:true}},yAxis:{type:'value',name:unit,nameLocation:'end',nameTextStyle:{align:'left',padding:[0,0,2,-44]},scale:!series.some(s=>s.kind==='bar'),axisLabel:{formatter:(n:number)=>new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n)},splitLine:{lineStyle:{color:'#e7edf1'}}},series:plotted});
   const observer=new ResizeObserver(()=>instance.resize());observer.observe(ref.current);dispose=()=>{observer.disconnect();instance.dispose();};
   ref.current.setAttribute('data-chart-ready','true');
   if(import.meta.env.VITE_QA==='true'&&window.__EDL_A3__)window.__EDL_A3__.chartReadyAt=performance.now();
   syncDiagnostics();
  })().catch(()=>{if(current)setError('The chart could not be rendered. The equivalent data table and CSV remain available.');});
  return()=>{current=false;dispose?.();};
 },[x,series,unit,description,JSON.stringify(markers),precision]);
 return <figure className="chart"><div ref={ref} className="chart-surface" role="img" aria-label={description}/>{error&&<p role="status">{error}</p>}<figcaption>{description}</figcaption></figure>;
}
