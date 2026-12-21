// Админка всегда берёт свежие данные с сервера; этот файл нужен только для установки как приложения.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",()=>{});
