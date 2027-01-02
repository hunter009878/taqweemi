const CACHE='tq-v10-3';
const FILES=['./','./index.html','./guide.dat','./fonts/plex-ar-400.woff2','./fonts/plex-ar-600.woff2','./fonts/plex-ar-700.woff2','./fonts/plex-la-400.woff2','./fonts/ruqaa-ar-700.woff2','./fonts/amiri-ar-400.woff2'];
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

/* v9: push notifications. The message only says which one (m/e/test); the text is written here from data kept on the phone. */
const kvGet=k=>new Promise(res=>{try{const r=indexedDB.open('taqweemi',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>res(null);r.onsuccess=()=>{try{const q=r.result.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)}catch(e){res(null)}}}catch(e){res(null)}});
const kvSet=(k,v)=>new Promise(res=>{try{const r=indexedDB.open('taqweemi',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>res(false);r.onsuccess=()=>{try{const tx=r.result.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)}catch(e){res(false)}}}catch(e){res(false)}});
const badge=async n=>{try{const o=JSON.parse(await kvGet('tqo')||'{}');if(o.badge!==0&&self.navigator&&self.navigator.setAppBadge)await self.navigator.setAppBadge(n)}catch(x){}};
/* v10: her scheduled message. The push only says «w»; the message itself is picked here from the list kept on the phone. */
async function waPick(){let q=null;try{q=JSON.parse(await kvGet('waq')||'null')}catch(x){}
 if(!q||!Array.isArray(q.list)||!q.list.length)return{title:'💌 رسالتها',body:'ما فيه رسائل للحين. اكتبها من «عنها ← رسائل»'};
 if(!q.on)return{title:'💌 الرسائل المجدولة موقفة',body:'إذا تبي توقف إشعارها نهائياً، أرسل لـ Claude إنك وقفتها'};
 const L=q.list,n=L.length;let i;
 if(q.mode==='rnd'){const last=parseInt(await kvGet('wal'),10);i=Math.floor(Math.random()*n);if(n>1&&i===last)i=(i+1+Math.floor(Math.random()*(n-1)))%n;await kvSet('wal',String(i))}
 else{i=(parseInt(await kvGet('wai'),10)||0)%n;await kvSet('wai',String(i+1))}
 await kvSet('wap',L[i]);return{title:'💌 وقت رسالتها',body:L[i]}}
const dk=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
self.addEventListener('push',e=>{let p={};try{p=e.data?e.data.json():{}}catch(x){}
 e.waitUntil((async()=>{let day=null;try{day=(JSON.parse(await kvGet('ntfq')||'null')||{})[dk()]||null}catch(x){}
  const t=p.t==='e'||p.t==='test'||p.t==='w'?p.t:'m';let title,body,url,tag;
  if(t==='w'){const w=await waPick();title=w.title;body=w.body;url='./#wa';tag='wa'}
  else if(t==='e'){title='🌇 أذكار المساء';body=(day&&day.a?'أذان العصر '+day.a+'. ':'')+'ابدأ ولو بذكر واحد، واضغط تسمعها بصوت العفاسي';url='./#adhkar-e';tag='adk-e'}
  else if(t==='test'){title='✅ تقويمي';body='الإشعارات شغالة! تنبيه أذكار الصباح بيوصلك مع أذان الفجر إن شاء الله';url='./#adhkar-m';tag='tq-test'}
  else{title='🌅 أذكار الصباح';body=(day&&day.f?'أذان الفجر '+day.f+'. ':'')+'ابدأ ولو بذكر واحد، واضغط تسمعها بصوت العفاسي';url='./#adhkar-m';tag='adk-m'}
  if(t==='m'&&day&&day.n&&day.n.length)body+='\n'+day.n.join('\n');
  await self.registration.showNotification(title,{body,tag,lang:'ar',dir:'rtl',data:{url}});
  if(t==='m'||t==='e')await Promise.race([badge(1),new Promise(r=>setTimeout(r,1500))])})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href,go=new URL(url).hash;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus'in c){c.postMessage({go});return c.focus()}}return self.clients.openWindow(url)}))});
