import {readFile,readdir,stat,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const root=resolve('dist');const meta=JSON.parse(await readFile(root+'/build-meta.json','utf8'));const checks=[];
const ck=(name,pass)=>{checks.push({name,passed:!!pass});if(!pass)throw new Error(name);};
const pages=['index.html','data/index.html','weather/index.html','weather/research.html','normal-weather/index.html','normal-weather/research.html','forecast/index.html','forecast/research.html','methods/index.html'];
for(const route of pages){const html=await readFile(root+'/'+route,'utf8');
 ck(route+': shared masthead',html.includes('class="edl-masthead"')&&html.includes('site-header.css'));
 ck(route+': readable static title',/<h1>[^<]+<\/h1>/.test(html));
 ck(route+': navigation and skip link',html.includes('aria-label="Main navigation"')&&html.includes('href="#main"'));
 ck(route+': exactly one current nav item',(html.match(/aria-current="page"/g)||[]).length===1);
 ck(route+': release labeling',meta.public_release?!html.includes('Archived research · 2026')&&!html.includes('Private release candidate'):html.includes('Private release candidate'));
 for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  const href=match[1];if(href.startsWith('#')||href.startsWith('data:')||href.startsWith('http'))continue;
  const url=new URL(href,'https://example.invalid'+meta.base+route);ck('same-prefix link '+href,url.pathname.startsWith(meta.base));
  const path=url.pathname.slice(meta.base.length);ck('packaged target '+path,(await stat(root+'/'+path)).isFile());
 }
}
const methods=await readFile(root+'/methods/index.html','utf8');
for(const word of ['Origin-safe evaluation','Retrospective explanation','Exposed reserve','coverage.csv','source_manifest.csv'])ck('methods works without JavaScript: '+word,methods.includes(word));
const manifest=(await readFile(root+'/publication/SHA256SUMS','utf8')).trim().split('\n');
for(const line of manifest){const [expected,path]=line.split('  ');const bytes=await readFile(root+'/publication/'+path);ck('A2 bytes unchanged: '+path,createHash('sha256').update(bytes).digest('hex')===expected);}
const researchManifest=(await readFile(root+'/normal-weather-v1/SHA256SUMS','utf8')).trim().split('\n');
for(const line of researchManifest){const [expected,path]=line.split('  ');ck('New research bytes unchanged: '+path,createHash('sha256').update(await readFile(root+'/normal-weather-v1/'+path)).digest('hex')===expected);}
const assets=[];for(const name of await readdir(root+'/assets')){const bytes=await readFile(root+'/assets/'+name);assets.push({name,bytes:bytes.length,gzip_bytes:gzipSync(bytes).length});}
const total=assets.reduce((sum,a)=>sum+a.bytes,0);ck('All shell JS/CSS combined <1.5 MB without HTTP compression',total<1_500_000);
ck('Jekyll processing disabled',(await stat(root+'/.nojekyll')).isFile());
ck('No server/model entry point in build',!(await readdir(root)).includes('server'));
ck('Private QA harness excluded from release',process.env.VITE_QA==='true'||!(await readdir(root)).includes('qa'));
const mainAssets=await Promise.all((await readdir(root+'/assets')).filter(n=>n.endsWith('.js')).map(n=>readFile(root+'/assets/'+n,'utf8')));
ck('Diagnostics excluded from release',process.env.VITE_QA==='true'||!mainAssets.some(s=>s.includes('data-diagnostics')||s.includes('__EDL_A3__')));
const result={base:meta.base,checks:checks.length,passed:true,source_hash_checks:manifest.length,assets,total_shell_asset_bytes:total,total_shell_asset_gzip_bytes:assets.reduce((n,a)=>n+a.gzip_bytes,0)};
await mkdir('../review',{recursive:true});await writeFile('../review/build-checks.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
