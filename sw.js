// Guarda o app no celular. A versão nova só assume quando a pessoa toca em Atualizar ou fecha e abre o app.
const V='campo-1.0.3',ARQ=['./','index.html','estilo.css','base.js','excel.js','app.js','inicio.js','manifest.webmanifest','logo.webp','archivo.woff2','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(a=>new Request(a,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('campo-')&&x!=V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data=='assumir')self.skipWaiting()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;
 e.respondWith(caches.open(V).then(async c=>await c.match(e.request.mode=='navigate'?'index.html':e.request,{ignoreSearch:true})||fetch(e.request)))});
