/* Service worker: siempre intenta traer la versión nueva; el caché solo sirve sin internet. */
const V="bw-v9";
const CORE=["./","index.html","admin.html","manifest.webmanifest","admin.webmanifest","css/main.css","css/order.css","css/theme-dark.css","css/track.css","css/admin.css","js/config.js","js/util.js","js/location.js","js/print.js","js/catalog.js","js/store.js","js/cart.js","js/templates.js","js/ui.js","js/track.js","js/privacy.js","js/pwa.js","js/main.js","js/admin.js","img/icons.svg","img/brand/logo.png","img/brand/icon-192.png","img/brand/icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("message",e=>{if(e.data==="skip")self.skipWaiting()});
/* Solo se guardan archivos estáticos de la app; nunca datos de clientes. */
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith(
    fetch(r,{cache:"no-cache"}).then(res=>{
      if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}
      return res;
    }).catch(()=>caches.match(r,{ignoreSearch:true}).then(h=>h||(r.mode==="navigate"?caches.match("index.html"):null)||Response.error()))
  );
});
