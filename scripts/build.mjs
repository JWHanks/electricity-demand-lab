import './generate-pages.mjs';
import {build} from 'vite';
import {writeFile,mkdir,copyFile} from 'node:fs/promises';
const base=process.env.SITE_BASE||'/';
if (!/^\/[a-zA-Z0-9_/-]*\/$/.test(base) && base!=='/') throw new Error('SITE_BASE must be an absolute slash-delimited site prefix.');
await build({base});
await writeFile('dist/build-meta.json',JSON.stringify({version:'0.9.0-rc.1',stage:'Normal Weather Study integration candidate',public_release:process.env.PUBLIC_RELEASE==='true',base,data_release:'EDL-publication-2026-12-27-v1',research_release:'NW-study-2026-12-30-v1'})+'\n');

if(process.env.VITE_QA==='true'){await mkdir('dist/qa',{recursive:true});await copyFile('scripts/qa/responsive.html','dist/qa/responsive.html');}
