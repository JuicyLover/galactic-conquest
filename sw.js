// Cache only this deployment's versioned, fully installed app shell.
// No activation until the old client is closed or the user accepts the update.
const SCOPE=self.registration.scope;
const CACHE='gc-v1-live-1:'+encodeURIComponent(SCOPE);
const FILES=['./index.html','./data.js','./supply.js','./engine.js','./storage10.js','./v02.js','./v02.css','./manifest.webmanifest','./icon.svg','./icon-180.png','./icon-192.png','./icon-512.png','./icon-maskable.png'];
const URLS=FILES.map(p=>new URL(p,SCOPE).href);
const INDEX=URLS[0],ROOT=new URL('./',SCOPE).href;
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{await cache.addAll(URLS.map(u=>new Request(u,{cache:'reload'})))}catch(error){await caches.delete(CACHE);throw error}})());
});
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE_RELEASE')event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 const currentScopeSuffix=':'+encodeURIComponent(SCOPE);
 // Delete only versioned caches of this exact scope; leave the other channel and unrelated sites alone.
 await Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('gc-v1-')&&k.endsWith(currentScopeSuffix)).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const u=new URL(req.url);u.search='';u.hash='';
 const navigation=req.mode==='navigate'&&(u.href===ROOT||u.href===INDEX);
 const key=navigation?INDEX:u.href;
 if(!navigation&&!URLS.includes(key))return;
 // Exact scope and exact shell assets only: root worker must never intercept /test/ assets.
 event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(key);if(hit)return hit;return fetch(req)})());
});
