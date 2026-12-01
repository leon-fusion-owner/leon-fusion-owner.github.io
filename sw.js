/* push notifications (FCM). Wrapped so a failure here can never break the app shell. */
try{
  importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyC8mGXoxIeSAQ0dxrlfnoHS2gioWJ8hPDI',authDomain:'leon-fusion-push.firebaseapp.com',projectId:'leon-fusion-push',messagingSenderId:'83328725301',appId:'1:83328725301:web:fa96a0b03e18c7ee11dc7c'});
  var __lfm=firebase.messaging();
  __lfm.onBackgroundMessage(function(p){
    var d=(p&&p.data)||{};
    return self.registration.showNotification(d.title||'ليون فيوجن',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:'lf-req',renotify:true,dir:'rtl',lang:'ar',data:{url:d.url||'./'}});
  });
}catch(err){}
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var u=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if(cs[i].url.indexOf(self.location.origin)===0&&'focus' in cs[i])return cs[i].focus();}
    return self.clients.openWindow(u);
  }));
});

const CACHE = 'lf-owner-v6';
const ASSETS = ['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-192.png','./icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(()=>{})).then(()=>self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    try {
      const cs = await self.clients.matchAll({type:'window'});
      cs.forEach(c => { try { c.navigate(c.url); } catch (err) {} });
    } catch (err) {}
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  const isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
  if (isDoc) {
    // network first: always try the newest page, fall back to cache offline
    e.respondWith(
      fetch(req, {cache:'no-store'}).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // static assets: cache first, refresh in background
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{}); }
      return res;
    }).catch(() => hit))
  );
});
