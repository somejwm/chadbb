const prefix='chadbb:'+self.registration.scope+':',name=prefix+version;
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 const cache=await caches.open(name);
 await cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url);
 if(ev.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
 const entry=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
 if(!files.includes(entry))return;
 ev.respondWith((async()=>{const cache=await caches.open(name);
 return (await cache.match(new URL(entry,self.registration.scope)))||fetch(ev.request)})());
});
