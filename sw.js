// קודם מהרשת, כדי שכל עדכון יגיע מיד. בלי רשת: מהעותק השמור
const C = 'kofif-7', CORE = ['./', 'app.css', 'js/app.js', 'js/core.js', 'js/parse.js', 'js/scenes.js', 'js/apes.js', 'js/kinds.js', 'js/figs.js', 'data/emoji-he.json', 'js/store.js', 'js/config.js', 'brand/mark.svg', 'brand/logo.svg', 'fonts/fredoka-hebrew-wght-normal.woff2', 'fonts/fredoka-latin-wght-normal.woff2', 'icons/icon-192.png', 'manifest.webmanifest'];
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
  if (u.origin !== location.origin || !u.href.startsWith(registration.scope) || u.pathname.endsWith('.apk')) return;
  const key = e.request.mode === 'navigate' ? new URL('./', registration.scope).href : e.request;
  e.respondWith(fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' })).then((n) => { if (n.ok) { const k = n.clone(); caches.open(C).then((c) => c.put(key, k)); } return n; }).catch(() => caches.match(key).then((r) => r || Response.error())));
});

// תזכורת בסוף שבוע עם חריגה. המערכת מעירה אותנו כמה פעמים ביום, באפליקציה מותקנת
const pad = (n) => String(n).padStart(2, '0'), day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
async function weekEnd(now = new Date()) {
  const c = await caches.open('state'), r = await c.match('kofif-week'); if (!r) return null; const s = await r.json(); if (!s.on || day(now) <= s.end || !(s.me || s.home) || now.getHours() < 8 || now.getHours() > 21) return null;
  const was = await c.match('told'); if (was && (await was.text()) === s.start) return null; await c.put('told', new Response(s.start));
  const body = [s.me && `חרגת ב־${s.me} ₪`, s.home && `הבית חרג ב־${s.home} ₪`].filter(Boolean).join(', ') + (s.parent ? '. בוחרים מאיפה להשלים: מהיעדים או מהשבוע הבא.' : '. ההורים יבחרו מאיפה להשלים.');
  await registration.showNotification('השבוע נגמר בחריגה', { body, tag: 'kofif-week', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'he', dir: 'rtl', requireInteraction: true, data: { go: 'close' } }); return body;
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'kofif-week') e.waitUntil(weekEnd()); });
self.addEventListener('notificationclick', (e) => { e.notification.close(); const go = e.notification.data?.go === 'close' ? 'close' : ''; e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const w = l.find((x) => x.url.startsWith(registration.scope)); if (w) { if (go) w.postMessage({ go }); return w.focus(); } return clients.openWindow(registration.scope + (go ? '#' + go : '')); })); });
// התראה מהשירות. אותו tag כמו ההתראות המקומיות, כדי שאותה הודעה לא תופיע פעמיים
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json().data || {}; } catch { /* הודעה ריקה */ } e.waitUntil(registration.showNotification(d.t || 'קופיף', { body: d.b || 'יש עדכון בתקציב', tag: d.tag || 'kofif', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'he', dir: 'rtl', data: { go: d.go } })); });
