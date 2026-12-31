import React, {useEffect,useRef,useState} from 'react';
import {AvailabilityError, csvText, type Context, type Loaded, type Row} from './data-core.ts';
import {client,siteURL,markReady,markInteraction} from './data.ts';
import {parseChoices,type Rules} from './state-core.ts';
export const geographies = {IN:'Indiana',IL:'Illinois',MI:'Michigan',OH:'Ohio',WI:'Wisconsin',MW5:'Midwest five-state',US:'United States'};
export const states: Record<string,string> = {AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',US:'United States'};
export const sectors={ALL:'All sectors',RES:'Residential',COM:'Commercial',IND:'Industrial',OTH:'Other (legacy)',TRA:'Transportation'};
export const researchSectors={ALL:'All sectors',RES:'Residential',COM:'Commercial',IND:'Industrial'};
export function useChoices(rules: Rules) {
 const initial=useRef(parseChoices(location.search,rules));
 const [state,setState]=useState(initial.current.choices);const [notices,setNotices]=useState(initial.current.messages);
 const replace=(next:Record<string,string>,push:boolean)=>{const url=new URL(location.href);url.search='';for(const [k,v] of Object.entries(next))url.searchParams.set(k,v);history[push?'pushState':'replaceState'](null,'',url);};
 useEffect(()=>{replace(state,false);const handler=()=>{const next=parseChoices(location.search,rules);setState(next.choices);setNotices(next.messages);};addEventListener('popstate',handler);return()=>removeEventListener('popstate',handler);},[]);
 useEffect(()=>{document.querySelectorAll<HTMLAnchorElement>('a[data-nav]').forEach(a=>{const route=a.dataset.nav||'';const q=new URLSearchParams({geo:state.geo||'IN',sector:state.sector||'ALL'});a.href=siteURL(route)+(route.includes('?')?'&':'?')+q;});},[state.geo,state.sector]);
 const set=(key:string,value:string)=>{if(!rules[key]?.values.includes(value))return;markInteraction();setState(old=>{const next={...old,[key]:value};replace(next,true);return next;});setNotices([]);};
 const reset=()=>{markInteraction();const next=Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default]));replace(next,true);setState(next);setNotices([]);};
 return {state,set,reset,notices};
}
export function Select({label,value,onChange,options}:{label:string;value:string;onChange:(v:string)=>void;options:Record<string,string>}) {
 const id=React.useId();return <label className="field" htmlFor={id}><span>{label}</span><select id={id} value={value} onChange={e=>onChange(e.target.value)}>{Object.entries(options).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
}
export function useArchive(requests:{id:string;context:Context}[], archiveClient=client) {
 const key=archiveClient.base+archiveClient.release+JSON.stringify(requests);const [attempt,retry]=useState(0);const [result,setResult]=useState<{key:string;data:Loaded[];error:Error|null;busy:boolean}>({key,data:[],error:null,busy:true});
 useEffect(()=>{const controller=new AbortController();let current=true;document.getElementById('app')?.setAttribute('data-ready','false');setResult({key,data:[],error:null,busy:true});
  Promise.all(requests.map(r=>archiveClient.load(r.id,r.context,controller.signal))).then(data=>{if(current){setResult({key,data,error:null,busy:false});requestAnimationFrame(markReady);}}).catch(error=>{if(current&&error.name!=='AbortError'){setResult({key,data:[],error,busy:false});requestAnimationFrame(markReady);}});
  return()=>{current=false;controller.abort();};},[key,attempt]);
 return {...(result.key===key?result:{key,data:[],error:null,busy:true}),retry:()=>retry(n=>n+1)};
}
export function LoadState({busy,error,retry,children}:{busy:boolean;error:Error|null;retry:()=>void;children:React.ReactNode}) {
 if(busy)return <div className="load-state" role="status"><span className="loading-line"/>Loading archived observations…</div>;
 if(error)return <div className="load-state error" role="alert"><h3>{error instanceof AvailabilityError?'No archived result for this selection':'Data could not be loaded'}</h3><p>{error.message}</p>{!(error instanceof AvailabilityError)&&<button className="button secondary" onClick={retry}>Retry loading</button>}<a href={siteURL('methods/index.html')}>View coverage and sources</a></div>;
 return <>{children}</>;
}
export function Notice({items}:{items:string[]}) {return items.length?<div className="notice" role="status">{items.map(t=><p key={t}>{t}</p>)}</div>:null;}
export function Evidence({kind,children}:{kind:string;children:React.ReactNode}) {return <div className="evidence"><span className="evidence-label">{kind}</span><span>{children}</span></div>;}
export function Tools({reset,rows,filename}:{reset:()=>void;rows?:Row[];filename?:string}) {
 const [message,setMessage]=useState('');const [link,setLink]=useState(false);
 const share=async()=>{try{await navigator.clipboard.writeText(location.href);setMessage('Link copied.');}catch{setLink(true);setMessage('Copy the link below.');}};
 const download=()=>{if(!rows?.length)return;const blob=new Blob([csvText(rows)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename||'displayed-data.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Displayed-data CSV prepared.');};
 return <div className="tools"><div className="button-group"><button className="button secondary" onClick={reset}>Reset</button><button className="button secondary" onClick={share}>Copy link</button>{rows&&<button className="button primary" disabled={!rows.length} onClick={download}>Download displayed CSV</button>}</div><span className="tool-status" role="status">{message}</span>{link&&<input className="share-link" aria-label="Shareable view link" readOnly value={location.href} onFocus={e=>e.target.select()}/>}</div>;
}
export function fmt(v:unknown,decimals=2):string {return v===null||v===undefined?'—':typeof v==='number'?new Intl.NumberFormat('en-US',{maximumFractionDigits:decimals}).format(v):typeof v==='boolean'?(v?'Yes':'No'):String(v);}
export type Column={key:string;label:string;digits?:number;format?:'plain'};
export function DataTable({rows,columns,caption}:{rows:Row[];columns:Column[];caption:string}) {
 const [page,setPage]=useState(0);useEffect(()=>setPage(0),[rows]);const length=24;const pages=Math.max(1,Math.ceil(rows.length/length));const safe=Math.min(page,pages-1);const visible=rows.slice(safe*length,(safe+1)*length);
 return <div className="table-block"><div className="table-scroll" role="region" aria-label={caption} tabIndex={0}><table><caption>{caption}</caption><thead><tr>{columns.map(c=><th key={c.key} scope="col">{c.label}</th>)}</tr></thead><tbody>{visible.map((r,i)=><tr key={i}>{columns.map(c=><td key={c.key}>{c.format==='plain'?String(r[c.key]??'—'):fmt(r[c.key],c.digits)}</td>)}</tr>)}</tbody></table></div>{rows.length>length&&<div className="pagination"><span>Rows {safe*length+1}–{Math.min((safe+1)*length,rows.length)} of {rows.length.toLocaleString()}</span><div><button className="button secondary" disabled={safe===0} onClick={()=>setPage(p=>p-1)}>Previous rows</button><button className="button secondary" disabled={safe===pages-1} onClick={()=>setPage(p=>p+1)}>Next rows</button></div></div>}</div>;
}
export function Tabs({id,items,active,onChange}:{id:string;items:Record<string,string>;active:string;onChange:(v:string)=>void}) {
 const keys=Object.keys(items);return <div className="tabs" role="tablist" aria-label={id+' sections'}>{Object.entries(items).map(([key,label],i)=><button key={key} id={id+'-'+key} role="tab" aria-selected={active===key} aria-controls={id+'-panel'} tabIndex={active===key?0:-1} onClick={()=>onChange(key)} onKeyDown={e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%keys.length;else if(e.key==='ArrowLeft')n=(i-1+keys.length)%keys.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=keys.length-1;else return;e.preventDefault();onChange(keys[n]);document.getElementById(id+'-'+keys[n])?.focus();}}>{label}</button>)}</div>;
}
export function Deferred({title,children}:{title:string;children:React.ReactNode}) {useEffect(markReady,[]);return <section className="deferred"><span className="eyebrow">Later exhibit · navigation preview</span><h3>{title}</h3><p>{children}</p><p className="small">The accepted archive is preserved. This A3 prototype does not calculate or fill missing research results.</p></section>;}
export function Provenance({data,archiveClient=client}:{data:Loaded[];archiveClient?:typeof client}) {return <details className="provenance"><summary>Sources, coverage and interpretation</summary>{data.map((d,i)=><div key={i}><strong>{d.dataset.source_id.toUpperCase()} · {Object.values(d.partition.context).join(" · ")||d.dataset.dataset}</strong><p>{d.dataset.note}</p><p className="small">{d.partition.rows.toLocaleString()} records in this archive partition. Source member: <code>{d.dataset.source_member}</code>.</p><a href={archiveClient.url(d.partition.download_path)} download>Download complete source partition (.csv.gz)</a></div>)}<p>Publication release: {archiveClient.release}. Revised historical data; not a true issue-vintage operational backtest.</p></details>;}
