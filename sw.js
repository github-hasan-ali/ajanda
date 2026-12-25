// Önce ağ, olmazsa saklanan kopya. Notlara ve GitHub isteklerine dokunmaz.
const AD='ajanda-2', DOSYALAR=['./','index.html','ajanda.css','ayar.js','veri.js','ajanda.js','defter.js','Kutu.ttf','Figtree.ttf','manifest.webmanifest','simge-192.png','simge-512.png','simge-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(AD).then(c=>c.addAll(DOSYALAR)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(a=>a.startsWith('ajanda-')&&a!=AD).map(a=>caches.delete(a)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin) return;
  e.respondWith((async()=>{const c=await caches.open(AD);
    try{const r=await fetch(e.request,{signal:AbortSignal.timeout(4000)});if(r.ok)c.put(e.request,r.clone());return r;}
    catch{return await c.match(e.request,{ignoreSearch:true})||(e.request.mode=='navigate'?await c.match('./'):Response.error());}})());
});
