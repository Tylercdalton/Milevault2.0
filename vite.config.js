import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
export default defineConfig({
 base:'./',
 server:{proxy:{'/api':'http://localhost:8787'}},
 plugins:[{name:'milevault-pwa',apply:'build',generateBundle(_opts,bundle){
  const files=Object.keys(bundle);
  const rev=createHash('sha256').update(files.join('|')+files.map(k=>bundle[k].code||String(bundle[k].source||'')).join('')).digest('hex').slice(0,12);
  const sw=fs.readFileSync('sw.js','utf8').replace('__CACHE_VERSION__',rev).replace('__PRECACHE__',JSON.stringify(['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-512-maskable.png','./apple-touch-icon.png',...files.map(f=>'./'+f)]));
  this.emitFile({type:'asset',fileName:'sw.js',source:sw});
 }}]
});
