import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
test('תזכורת סוף שבוע מהרקע: פעם אחת, רק בחריגה ורק ביום', async () => {
  const map = new Map(), shown = [], on = {}, caches = { open: async () => ({ match: async (k) => map.has(k) ? new Response(map.get(k)) : undefined, put: async (k, r) => map.set(k, await r.text()) }) };
  const ctx = vm.createContext({ caches, Response, Request, URL, location: { origin: 'x' }, registration: { scope: 'x/', showNotification: async (t, o) => shown.push(t + ' ' + o.body) }, clients: {}, self: { addEventListener: (k, f) => { on[k] = f; } }, console }); vm.runInContext(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8') + ';self.weekEnd=weekEnd', ctx);
  const run = (d) => ctx.self.weekEnd(new Date(d)), put = (o) => map.set('kofif-week', JSON.stringify({ end: '2027-01-09', start: '2027-01-03', me: 45, home: 0, parent: true, on: true, ...o }));
  assert.equal(await run('2027-01-10T10:00'), null); put({}); assert.equal(await run('2027-01-09T20:00'), null); assert.equal(await run('2027-01-10T03:00'), null); put({ on: false }); assert.equal(await run('2027-01-10T10:00'), null); put({ me: 0 }); assert.equal(await run('2027-01-10T10:00'), null);
  put({ home: 20 }); assert.match(await run('2027-01-10T10:00'), /45 ₪, הבית חרג ב־20/); assert.equal(await run('2027-01-10T16:00'), null); assert.equal(shown.length, 1); assert.ok(on.periodicsync && on.notificationclick);
});
