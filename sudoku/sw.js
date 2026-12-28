// Keeps the game on the phone so it opens without a connection, and picks up a new version in the background.
const NAME='daybreak-66ce2b67d3',FILES=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('daybreak-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;const page=r.mode==='navigate';e.respondWith(caches.open(NAME).then(c=>c.match(page?'./':r).then(hit=>hit||fetch(r))))});
