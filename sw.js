const CACHE='tq-v6-1';
const FILES=['./','./index.html','./guide.dat'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{const ready=caches.keys().then(ks=>{const old=ks.filter(k=>k!==CACHE);return Promise.all(old.map(k=>caches.delete(k))).then(()=>self.clients.claim()).then(()=>old.length)});e.waitUntil(ready);ready.then(n=>{if(!n)return;setTimeout(()=>self.clients.matchAll({type:'window'}).then(cs=>cs.forEach(c=>{if(c.navigate)c.navigate(c.url).catch(()=>{})})),300)})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(new Request(r.url,{cache:'no-cache',credentials:'same-origin'})).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp))}return res}).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(m=>m||fetch(r)));
});
