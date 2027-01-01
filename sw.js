// קודם מהרשת, כדי שכל עדכון יגיע מיד. בלי רשת: מהעותק השמור
const C = 'kofif-2', CORE = ['./', 'app.css', 'js/app.js', 'js/core.js', 'js/parse.js', 'js/scenes.js', 'data/emoji-he.json', 'js/store.js', 'js/config.js', 'brand/mark.svg', 'brand/logo.svg', 'fonts/fredoka-hebrew-wght-normal.woff2', 'fonts/fredoka-latin-wght-normal.woff2', 'icons/icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('kofif-') && x !== C).map((x) => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // הודעה ששותפה לאפליקציה נשארת במכשיר: היא לא נשלחת לשום שרת
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    return e.respondWith(e.request.formData().then((f) => Response.redirect(new URL('./#sms=' + encodeURIComponent([f.get('title'), f.get('text')].filter(Boolean).join(' ')), registration.scope).href, 303)));
  }
  if (e.request.method !== 'GET') return;
  const lib = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
  if (lib) return e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => { if (n.ok) { const k = n.clone(); caches.open(C).then((c) => c.put(e.request, k)); } return n; })));
  if (u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  const key = e.request.mode === 'navigate' ? new URL('./', registration.scope).href : e.request;
  e.respondWith(fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then((n) => { if (n.ok) { const k = n.clone(); caches.open(C).then((c) => c.put(key, k)); } return n; }).catch(() => caches.match(key).then((r) => r || Response.error())));
});
