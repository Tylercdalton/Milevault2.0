const CACHE='milevault-shell-__CACHE_VERSION__';
const PRECACHE=__PRECACHE__;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()) if((key.startsWith('milevault-shell-')||key==='milevault-v3')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return;
 if(req.mode==='navigate'){
   event.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(req)));
   return;
 }
 event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(r=>r||fetch(req)));
});
