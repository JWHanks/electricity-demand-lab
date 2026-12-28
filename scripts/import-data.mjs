import {cp,readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const source=process.argv[2];
if(!source) throw new Error('Usage: npm run prepare:data -- /path/to/EDL-publication-2026-12-27-v1');
const root=resolve(source);
const index=JSON.parse(await readFile(resolve(root,'index.json'),'utf8'));
if(index.release!=='EDL-publication-2026-12-27-v1') throw new Error('The accepted A2 release is required.');
const sums=(await readFile(resolve(root,'SHA256SUMS'),'utf8')).trim().split('\n');
for(const line of sums){
 const [hash,path]=line.split('  ');const full=resolve(root,path);
 if(!full.startsWith(root+'/'))throw new Error('Unsafe manifest path');
 const actual=createHash('sha256').update(await readFile(full)).digest('hex');
 if(actual!==hash)throw new Error('Accepted source checksum mismatch: '+path);
}
await mkdir('public',{recursive:true});await cp(root,'public/publication',{recursive:true});
console.log('Copied accepted publication release; verified '+sums.length+' source hashes.');
