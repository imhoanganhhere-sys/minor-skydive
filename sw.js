const prefix='minor-skydive-shell-',cache=prefix+'1'
const files=['./','index.html','app.js','protocol.js','app.css','icon.svg','app.webmanifest','webp_enc.js','webp_enc.wasm','meta.js','webp-license.txt']
const urls=new Set(files.map(f=>new URL(f,self.registration.scope).href))
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&urls.has(e.request.url))e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request))||fetch(e.request)))
}
