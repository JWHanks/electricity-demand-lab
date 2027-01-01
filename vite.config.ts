import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
  base: process.env.SITE_BASE || '/',
  build: {
    target: 'es2022',
    rolldownOptions: { input: Object.fromEntries(['index.html','data/index.html','weather/index.html','weather/research.html','normal-weather/index.html','normal-weather/research.html','forecast/index.html','forecast/research.html','methods/index.html'].map(p => [p,resolve(process.cwd(),p)])) }
  }
});
