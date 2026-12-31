// Same-origin fallback for the two public readers. Only the HTML and its
// encrypted opening bundle are saved. The invitation stays in the URL fragment.
const scope = self.registration.scope;
const cacheName = 'm9kr-readers-v1';

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

async function navigate(request, path) {
  const cache = await caches.open(cacheName);
  const previous = await cache.match(path);
  if (!previous) return fetch(request);
  const online = fetch(request).then(r=>r.ok?r:previous).catch(()=>previous);
  const timeout = new Promise(resolve=>setTimeout(()=>resolve(previous),2600));
  return Promise.race([online,timeout]);
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET' || !request.url.startsWith(scope)) return;
  const url=new URL(request.url);
  const path=url.pathname.slice(new URL(scope).pathname.length);
  if(request.mode==='navigate' && (path==='' || path==='recap/')) {
    event.respondWith(navigate(request,scope+path));
  } else if(/^(recap\/)?[a-f0-9]{20}\.bin$/.test(path) && !url.search && request.cache!=='reload') {
    event.respondWith(caches.open(cacheName).then(cache=>cache.match(request)).then(hit=>hit||fetch(request)));
  }
});
