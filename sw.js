// Кэш оболочки: приложение открывается мгновенно, каталог и заказы всегда идут на сервер.
const V="one-v1", SHELL=["/","/logo.jpg","/icon-192.png","/manifest.webmanifest"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.startsWith("/api/")||u.pathname.startsWith("/admin")) return;
  /* страницу всегда сверяем с сайтом, чтобы обновления приходили сразу */
  e.respondWith(fetch(e.request,e.request.mode==="navigate"?{cache:"no-cache"}:undefined).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("/"))));
});
