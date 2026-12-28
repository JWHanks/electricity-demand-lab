import {PublicationClient, metrics} from './data-core.ts';
export const siteBase = import.meta.env.BASE_URL;
export const client = new PublicationClient(new URL(siteBase + 'publication/', window.location.origin).href);
export function siteURL(path: string) { return siteBase + path; }
declare global { interface Window { __EDL_A3__?: { metrics: typeof metrics; client: PublicationClient; stage: string; readyAt?: number; chartReadyAt?: number; interactionAt?:number } } }
const qaEnabled=import.meta.env.VITE_QA==='true';
if(qaEnabled)window.__EDL_A3__ = { metrics, client, stage: 'A9 verification build' };
export function syncDiagnostics() {
 if(!qaEnabled||!window.__EDL_A3__)return;
 const app=document.getElementById('app');if(!app)return;
 const memory=(performance as Performance & {memory?:{usedJSHeapSize:number;totalJSHeapSize:number}}).memory;
 const qa=window.__EDL_A3__;
 app.setAttribute('data-diagnostics',JSON.stringify({stage:qa.stage,userAgent:navigator.userAgent,width:innerWidth,height:innerHeight,
  pageOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,readyAt:qa.readyAt,chartReadyAt:qa.chartReadyAt,
  lastInteractionMs:qa.interactionAt&&qa.chartReadyAt?qa.chartReadyAt-qa.interactionAt:null,cache:client.cacheStats(),
  resources:performance.getEntriesByType('resource').map(entry=>{const r=entry as PerformanceResourceTiming;return {path:new URL(r.name).pathname,transfer:r.transferSize,encoded:r.encodedBodySize,decoded:r.decodedBodySize,duration:r.duration};}),
  heapUsed:memory?.usedJSHeapSize,heapTotal:memory?.totalJSHeapSize}));
}
export function markReady() { if(qaEnabled&&window.__EDL_A3__)window.__EDL_A3__.readyAt = performance.now(); document.getElementById('app')?.setAttribute('data-ready','true');syncDiagnostics(); }
export function markInteraction(){if(qaEnabled&&window.__EDL_A3__)window.__EDL_A3__.interactionAt=performance.now();}
if(qaEnabled)addEventListener('resize',syncDiagnostics);
