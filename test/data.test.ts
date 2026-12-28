import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {decodeJSON,validatePayload,PublicationClient,AvailabilityError,csvText,yoy,safePath,type Partition,type Row} from '../src/data-core.ts';
import {parseChoices} from '../src/state-core.ts';
const release='EDL-publication-2026-12-27-v1';
const payload={release,dataset:'sample',context:{geography:'IN'},columns:['target','value','flag'],rows:[['2024-01',0,false],['2024-02',null,true],['2024-03',-5,false]]};
const plain=new TextEncoder().encode(JSON.stringify(payload));
const part:Partition={context:{geography:'IN'},rows:3,json_path:'data/sample/IN.json.gz',json_bytes:plain.length,json_decoded_bytes:plain.length,download_path:'downloads/sample/IN.csv.gz',csv_gzip_bytes:42,json_sha256:'fixture',csv_sha256:'fixture'};
const metadata={dataset:'sample',source_id:'sample',source_member:'saved.csv',evidence:'development',units:'GWh',note:'Fixture',columns:['geography',...payload.columns],json_columns:['geography',...payload.columns],partitions:[part]};
function fixtureFetch(body=plain){let calls=0;const urls:string[]=[];const fetcher=(async(input:RequestInfo|URL,init?:RequestInit)=>{calls++;const url=String(input);urls.push(url);init?.signal?.throwIfAborted();return new Response(url.endsWith('.json')?JSON.stringify(metadata):new Uint8Array(body),{status:200});}) as typeof fetch;return {fetcher,get calls(){return calls;},urls};}

test('gzip files and already-decoded HTTP bodies produce identical null/zero/negative/boolean values',async()=>{
 assert.deepEqual(await decodeJSON(new Uint8Array(gzipSync(plain))),payload);
 assert.deepEqual(await decodeJSON(plain),payload);
});
test('corrupt gzip and malformed JSON fail instead of supplying synthetic values',async()=>{
 await assert.rejects(decodeJSON(new Uint8Array([0x1f,0x8b,1,2,3])));
 await assert.rejects(decodeJSON(new TextEncoder().encode('<html>not data</html>')),/valid UTF-8 JSON/);
});
test('decompression has an enforced output budget',async()=>{
 const compressed=new Uint8Array(gzipSync(new TextEncoder().encode('"'+'a'.repeat(10000)+'"')));
 await assert.rejects(decodeJSON(compressed,100),/decoded-size budget/);
});
test('schema rejects mismatched release, selection, row count and ambiguous fields',()=>{
 assert.deepEqual(validatePayload(payload,'sample',release,part),payload);
 for(const bad of [{...payload,release:'other'},{...payload,context:{geography:'OH'}},{...payload,rows:[]},{...payload,columns:['geography','value','flag']}])assert.throws(()=>validatePayload(bad,'sample',release,part),/schema or selection/);
});
test('nested GitHub project prefix is respected for indexes and chunks; cache reuses only matching selection',async()=>{
 const f=fixtureFetch(new Uint8Array(gzipSync(plain)));const client=new PublicationClient('https://example.invalid/electricity-demand-lab/publication/',f.fetcher);
 const first=await client.load('sample',{geography:'IN'});const again=await client.load('sample',{geography:'IN'});
 assert.equal(f.calls,2);assert.equal(first.rows[0].value,0);assert.equal(first.rows[1].value,null);assert.equal(first.rows[2].value,-5);assert.equal(first.rows[0].flag,false);assert.equal(again.cacheHit,true);
 assert.ok(f.urls.every(u=>u.startsWith('https://example.invalid/electricity-demand-lab/publication/')));
 await assert.rejects(client.load('sample',{geography:'OH'}),AvailabilityError);assert.equal(f.calls,2);
});
test('retained-cache budget is enforced without losing the requested result',async()=>{
 const f=fixtureFetch();const client=new PublicationClient('https://example.invalid/publication/',f.fetcher,10);
 assert.equal((await client.load('sample',{geography:'IN'})).rows.length,3);
 assert.equal(client.cacheStats().entries,0);assert.equal(client.cacheStats().estimatedBytes,0);
 await client.load('sample',{geography:'IN'});assert.equal(f.calls,3);
});
test('browser-native fetch is called with the global receiver, not the client instance',async()=>{
 const f=fixtureFetch();
 const receiverSensitive=(function(this:typeof globalThis,input:RequestInfo|URL,init?:RequestInit){assert.equal(this,globalThis);return f.fetcher(input,init);}) as typeof fetch;
 const client=new PublicationClient('https://example.invalid/publication/',receiverSensitive);
 assert.equal((await client.load('sample',{geography:'IN'})).rows.length,3);
});
test('aborted selections stop before a partition request and cannot return a stale result',async()=>{
 const f=fixtureFetch();const client=new PublicationClient('https://example.invalid/publication/',f.fetcher);const controller=new AbortController();controller.abort();
 await assert.rejects(client.load('sample',{geography:'IN'},controller.signal),e=>(e as Error).name==='AbortError');
 assert.equal(f.calls,1);
});
test('failed index requests can be retried after the fault is resolved',async()=>{
 const f=fixtureFetch();let fail=true;
 const client=new PublicationClient('https://example.invalid/publication/',(async(input,init)=>fail?new Response('',{status:503}):f.fetcher(input,init)) as typeof fetch);
 await assert.rejects(client.load('sample',{geography:'IN'}),/HTTP 503/);fail=false;
 assert.equal((await client.load('sample',{geography:'IN'})).rows.length,3);
});
test('CSV preserves unrounded values, zero, false and missingness; quotes text safely',()=>{
 const csv=csvText([{value:0,flag:false,text:'a,"b"\nc',missing:null,precise:1.23456789012345}]);
 assert.match(csv,/0,false,"a,""b""\nc",,1.23456789012345/);assert.ok(csv.endsWith('\r\n'));
});
test('YoY uses the same calendar month, not a preceding available row or a zero denominator',()=>{
 const rows:Row[]=[{period:'2022-01',sales_mwh:100},{period:'2022-03',sales_mwh:0},{period:'2023-01',sales_mwh:110},{period:'2023-02',sales_mwh:50},{period:'2023-03',sales_mwh:1}];
 const values=yoy(rows,'sales_mwh','M');assert.ok(Math.abs(Number(values[2].display_value)-10)<1e-10);assert.equal(values[3].display_value,null);assert.equal(values[4].display_value,null);
});
test('scope-gated URL state reports a geography fallback explicitly and rejects unsupported levels',()=>{
 const result=parseChoices('?geo=CA&level=99&unused=1',{geo:{default:'IN',values:['IN','US']},level:{default:'90',values:['80','90','95']}});
 assert.deepEqual(result.choices,{geo:'IN',level:'90'});assert.equal(result.messages.length,2);assert.match(result.messages[0],/CA is outside/);
});
test('publication paths cannot escape the packaged static directory',()=>{
 assert.equal(safePath('data/point_forecasts/M/IN/AR-D1.json.gz'),'data/point_forecasts/M/IN/AR-D1.json.gz');
 for(const p of ['../private','https://outside.example/a','/root','data/../../x'])assert.throws(()=>safePath(p),/Invalid publication path/);
});
test('accepted real EIA, weather and interval extracts decode through the production loader',async()=>{
 const root=new URL('../public/publication/',import.meta.url);
 const local=(async(input:RequestInfo|URL)=>{const path=String(input).split('/publication/')[1];try{return new Response(new Uint8Array(await readFile(new URL(path,root))));}catch{return new Response('',{status:404});}}) as typeof fetch;
 const client=new PublicationClient('https://example.invalid/publication/',local);
 const eia=await client.load('eia_history',{geography:'IN',frequency:'M'});
 const jan=eia.rows.find(r=>r.period==='2015-01'&&r.sector==='ALL');assert.equal(jan?.sales_mwh,9759972);
 const w=await client.load('weather_profiles',{geography:'IN',element:'HDD65',method:'MIX'});assert.equal(w.rows.filter(r=>r.start_year===2024&&r.horizon==='month').length,12);
 const iv=await client.load('interval_paths',{period:'development',frequency:'M',geography:'IN',model:'AR-D1',method:'expanding_absolute',level:90});
 assert.ok(iv.rows.length>0);assert.ok(iv.rows.every(r=>Number(r.cal_n)>=24&&Number(r.lo)<=Number(r.hi)&&String(r.last_resolved_target)<=String(r.origin)));
 await assert.rejects(client.load('interval_paths',{period:'development',frequency:'M',geography:'IL',model:'CAL-DAMP_MIX',method:'expanding_absolute',level:90}),AvailabilityError);
});
