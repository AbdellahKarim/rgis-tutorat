"use strict";
const CACHE="rgis-tutorat-v2";
const FILES=["./","./index.html","./style.css","./database.js","./app.js","./pdf.js","./manifest.json","./assets/icons/icon-192.png","./assets/icons/icon-512.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("rgis-tutorat-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),cached=await cache.match(event.request);
  if(cached)return cached;
  try{return await fetch(event.request);}catch(error){
   if(event.request.mode==="navigate")return (await cache.match("./index.html"))||Response.error();
   return Response.error();
  }
 })());
});
