'use strict';
const SHELL='recipes-pro-ios-shell-1.2.1-2';
const PHOTOS='recipes-pro-ios-photos-v1';
const FILES=['./','./index.html','./style.css','./catalog.js','./bridge.js','./app.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(SHELL);await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('recipes-pro-ios-shell-')&&key!==SHELL)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.origin===location.origin&&r.mode==='navigate'){event.respondWith(caches.open(SHELL).then(c=>c.match('./index.html')).then(x=>x||fetch(r)));return;}
  if(u.origin===location.origin&&FILES.some(f=>new URL(f,self.registration.scope).href===u.href)){event.respondWith(caches.open(SHELL).then(c=>c.match(r)).then(x=>x||fetch(r)));return;}
  if(r.destination==='image'&&(u.origin===location.origin||u.hostname==='raw.githubusercontent.com'||u.hostname==='theunitools.com')){
    event.respondWith((async()=>{const c=await caches.open(PHOTOS);const cached=await c.match(r);if(cached)return cached;const response=await fetch(r);if(response.ok||response.type==='opaque'){try{await c.put(r,response.clone());const keys=await c.keys();if(keys.length>500)await c.delete(keys[0]);}catch{}}return response;})());
  }
});
