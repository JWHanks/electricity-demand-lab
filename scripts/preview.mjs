import {preview} from 'vite';
import {readFile} from 'node:fs/promises';
const meta=JSON.parse(await readFile('dist/build-meta.json','utf8'));
const args=process.argv.slice(2);
const flag=(name,fallback)=>{const item=args.find(a=>a.startsWith(name+'='));if(item)return item.slice(name.length+1);const i=args.indexOf(name);return i>=0?args[i+1]:fallback;};
const host=flag('--host','127.0.0.1');
const port=Number(flag('--port',process.env.PORT||'5173'));
const server=await preview({base:meta.base,preview:{host,port,strictPort:true}});
server.printUrls();
