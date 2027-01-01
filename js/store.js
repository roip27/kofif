// שכבת הנתונים. אותו ממשק לשני מצבים: במכשיר הזה בלבד, או משפחה משותפת ב-Firebase.
import { FIREBASE, GOOGLE_CLIENT } from './config.js';
import { uid } from './core.js';
const KEY = 'kofif.v1', WAY = 'kofif.signin';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const clean = (o) => JSON.parse(JSON.stringify(o));
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const code = () => { const out = []; while (out.length < 10) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && out.length < 10) out.push(CODE[b % 31]); return out.join(''); };

export const hasCloud = !!FIREBASE;
export const D = { ready: false, mode: null, user: null, fam: null, txs: [], weeks: {}, secrets: {}, role: null, me: null, error: null, drops: [], arrived: [] };
let cb = () => {}, A, F, auth, db, stops = [], famStop = null;
const emit = () => cb(D);

// ---- במכשיר הזה ----
const local = {
  read() { const v = load(KEY, null); if (!v?.fam) return false; Object.assign(D, { mode: 'local', fam: v.fam, txs: Object.values(v.txs || {}), weeks: v.weeks || {}, secrets: v.secrets || {}, me: v.me || v.fam.people[0]?.id, role: 'parent' }); return true; },
  save() { localStorage.setItem(KEY, JSON.stringify({ fam: D.fam, txs: Object.fromEntries(D.txs.map((t) => [t.id, t])), weeks: D.weeks, secrets: D.secrets, me: D.me })); emit(); },
  create(f, me) { Object.assign(D, { mode: 'local', fam: f, txs: [], weeks: {}, secrets: {}, me, role: 'parent' }); this.save(); },
  patch(p) { D.fam = { ...D.fam, ...p }; this.save(); },
  put(list) { const m = new Map(D.txs.map((t) => [t.id, t])); for (const t of list) m.set(t.id, t); D.txs = [...m.values()]; this.save(); },
  del(id) { D.txs = D.txs.filter((t) => t.id !== id); delete D.secrets[id]; this.save(); },
  week(s, w) { if (w) D.weeks = { ...D.weeks, [s]: w }; else { D.weeks = { ...D.weeks }; delete D.weeks[s]; } this.save(); },
  secret(id, text) { D.secrets[id] = text; this.save(); }, setMe(id) { D.me = id; this.save(); }
};

// ---- בענן ----
const famRef = () => F.doc(db, 'families', D.fam.id);
const sub = (c, id) => F.doc(db, 'families', D.fam.id, c, id);
const fail = (e) => { console.error(e); D.error = e.code === 'permission-denied' ? 'אין הרשאה לפעולה הזו' : 'השמירה לא הצליחה. בדקו את החיבור ונסו שוב'; emit(); D.error = null; };
const run = (p) => { p.catch(fail); }; // השמירה מופיעה מיד גם בלי רשת, ומסתנכרנת כשהיא חוזרת
const cloud = {
  patch(p) { run(F.updateDoc(famRef(), clean(p))); },
  put(list) { for (const t of list) run(F.setDoc(sub('tx', t.id), clean(t))); },
  del(id) { run(F.deleteDoc(sub('tx', id))); if (D.secrets[id]) run(F.deleteDoc(F.doc(db, 'users', D.user.uid, 'secrets', id))); },
  week(s, w) { run(w ? F.setDoc(sub('weeks', s), clean(w)) : F.deleteDoc(sub('weeks', s))); },
  secret(id, text) { run(F.setDoc(F.doc(db, 'users', D.user.uid, 'secrets', id), { text })); }, setMe() {}
};
const be = () => (D.mode === 'cloud' ? cloud : local);
export const patchFam = (p) => be().patch(p);
export const putTx = (...l) => be().put(l.flat());
export const delTx = (id) => be().del(id);
export const setWeek = (s, w) => be().week(s, w);
export const setSecret = (id, t) => be().secret(id, t);
export const setMe = (id) => be().setMe(id);
export const createLocal = (f, me) => local.create(f, me);
export const wipeLocal = () => { localStorage.removeItem(KEY); };
const dropBaks = () => localStorage.removeItem('kofif.bak'); // העותקים שייכים למשפחה, לא למי שייכנס אחר כך
export const localCopy = () => load(KEY, null);

function dropFam() { stops.forEach((s) => s()); stops = []; boxStop(); }
// ---- חיובים מקורא ההודעות: לכל טלפון תיבה, והורה שפותח את קופיף מרוקן אותה לתקציב ----
let boxes = {}, boxList = null; const boxStop = () => { boxList?.(); boxList = null; Object.values(boxes).forEach((b) => b.stop()); boxes = {}; D.drops = []; D.arrived = []; };
const spill = () => { D.arrived = Object.values(boxes).flatMap((b) => b.list); emit(); };
function watchBoxes(id) {
  if (D.role !== 'parent') return; const quiet = (e) => console.warn('box', e.code);
  boxList = F.onSnapshot(F.collection(db, 'families', id, 'drops'), (s) => {
    D.drops = s.docs.map((d) => ({ key: d.id, ...d.data() })); const live = new Set(D.drops.map((d) => d.key));
    for (const k of Object.keys(boxes)) if (!live.has(k)) { boxes[k].stop(); delete boxes[k]; }
    for (const d of D.drops) if (!boxes[d.key]) { const b = { list: [], stop: () => {} }; boxes[d.key] = b; b.stop = F.onSnapshot(F.collection(db, 'families', id, 'drops', d.key, 'in'), (q) => { b.list = q.docs.map((x) => ({ ...x.data(), id: x.id, key: d.key, pid: d.pid })); spill(); }, quiet); }
    spill();
  }, quiet);
}
export async function openBox() { const key = [...crypto.getRandomValues(new Uint8Array(20))].map((x) => x.toString(16).padStart(2, '0')).join(''); await F.setDoc(sub('drops', key), { uid: D.user.uid, pid: D.me || '', at: Date.now() }); return key; }
export const closeBox = (key) => F.deleteDoc(sub('drops', key));
// רק מכשיר אחד רושם כל חיוב, גם כששני הורים פתוחים יחד
export const claim = async (x) => { if (D.mode !== 'cloud') { const had = D.arrived.some((y) => y.id === x.id); D.arrived = D.arrived.filter((y) => y.id !== x.id); return had; } const r = F.doc(db, 'families', D.fam.id, 'drops', x.key, 'in', x.id); return F.runTransaction(db, async (t) => { if (!(await t.get(r)).exists()) return false; t.delete(r); return true; }); };
function watchFam(id) {
  const from = D.fam.base?.date || '';
  // האזנה שנדחתה לא חוזרת לבד: מנסים שוב כל עוד אנחנו במשפחה הזו
  const bad = (e) => { if (e.code !== 'permission-denied') return fail(e); setTimeout(() => { if (D.mode === 'cloud' && D.fam?.id === id) { dropFam(); watchFam(id); } }, 3000); };
  stops = [
    F.onSnapshot(F.query(F.collection(db, 'families', id, 'tx'), F.where('date', '>=', from)), (s) => { D.txs = s.docs.map((d) => d.data()); D.txReady = true; settle(); }, bad),
    F.onSnapshot(F.collection(db, 'families', id, 'weeks'), (s) => { D.weeks = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); D.wkReady = true; settle(); }, bad),
    F.onSnapshot(F.collection(db, 'users', D.user.uid, 'secrets'), (s) => { D.secrets = Object.fromEntries(s.docs.map((d) => [d.id, d.data().text])); emit(); }, bad)
  ];
  watchBoxes(id);
}
const settle = () => { D.synced = D.txReady && D.wkReady; emit(); };
function watchUser(u) {
  famStop?.(); dropFam(); let cur = null, base = null;
  famStop = F.onSnapshot(F.query(F.collection(db, 'families'), F.where('members', 'array-contains', u.uid)), { includeMetadataChanges: true }, (s) => {
    const d = s.docs[0];
    // עד שהשרת אישר את הפתיחה או את ההצטרפות, הוא ידחה כל קריאה
    if (d && d.id !== cur && d.metadata.hasPendingWrites) return;
    if (!d) { if (s.metadata.fromCache && !D.fam) return; if (cur) { dropFam(); cur = null; } Object.assign(D, { mode: 'cloud', fam: null, txs: [], weeks: {}, role: null, me: null, ready: true, synced: false }); return emit(); }
    const f = { ...d.data(), id: d.id }; Object.assign(D, { mode: 'cloud', fam: f, role: f.roles[u.uid], me: f.links[u.uid] || null, ready: true });
    const b = f.base?.date || '';
    if (cur !== d.id || base !== b) { dropFam(); cur = d.id; base = b; Object.assign(D, { txReady: false, wkReady: false, synced: false }); watchFam(d.id); }
    emit();
  }, (e) => { D.ready = true; fail(e); });
}

export async function connect(onChange) {
  cb = onChange;
  if (!hasCloud) { local.read(); D.ready = true; return emit(); }
  if (local.read()) { D.ready = true; emit(); }
  const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
  try {
    const [P, a, f] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
    A = a; F = f; const app = P.initializeApp(FIREBASE); auth = A.getAuth(app); auth.languageCode = 'he';
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    if (FIREBASE.emulator) { F.connectFirestoreEmulator(db, '127.0.0.1', 8080); A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); window.__signIn = (n) => A.signInWithCredential(auth, A.GoogleAuthProvider.credential(JSON.stringify({ sub: n, email: n + '@x.test', email_verified: true, name: n }))); }
    let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 15000) F.disableNetwork(db).then(() => F.enableNetwork(db)).catch(console.error); });
    try { await back(); } catch (e) { fail(e); }
    A.onAuthStateChanged(auth, (u) => {
      D.user = u && { uid: u.uid, email: u.email || '', name: (u.displayName || (u.email || '').split('@')[0] || '').slice(0, 40) };
      if (u) { Object.assign(D, { ready: false, fam: null, txs: [], weeks: {}, secrets: {} }); emit(); watchUser(u); }
      else { famStop?.(); famStop = null; dropFam(); Object.assign(D, { mode: null, fam: null, txs: [], weeks: {}, secrets: {}, role: null }); local.read(); D.ready = true; emit(); }
    });
  } catch (e) { console.error(e); D.ready = true; D.offline = true; emit(); }
}

// ---- כניסה ----
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
export const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const isIOS = IOS;
export const inApp = () => /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|; wv\)/.test(UA) || (IOS && !standalone() && !/Safari\//.test(UA));
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
function leave() {
  const w = { state: code() + code(), nonce: code() + code(), at: Date.now(), hash: location.hash }; localStorage.setItem(WAY, JSON.stringify(w));
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: GOOGLE_CLIENT, redirect_uri: home(), response_type: 'id_token', scope: 'openid email profile', state: w.state, nonce: w.nonce, prompt: 'select_account', hl: 'he' }));
  return new Promise(() => {});
}
async function back() {
  const h = new URLSearchParams(location.hash.slice(1)), t = h.get('id_token'); if (!t) return;
  const w = load(WAY, null); localStorage.removeItem(WAY); history.replaceState(null, '', home() + (w?.hash || ''));
  const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))));
  if (!w || w.state !== h.get('state') || w.nonce !== c.nonce || Date.now() - w.at > 36e5) throw new Error('sign-in state mismatch');
  await A.signInWithCredential(auth, A.GoogleAuthProvider.credential(t));
}
export function signIn() {
  if (!auth) return Promise.reject({ code: 'app/offline' });
  if (GOOGLE_CLIENT && (IOS || standalone() || /[?&]signin=tab/.test(location.search))) return leave();
  const p = new A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
  return A.signInWithPopup(auth, p).catch((e) => { if (GOOGLE_CLIENT && e.code === 'auth/popup-blocked') return leave(); throw e; });
}
export async function signOut() {
  await Promise.race([pushOff(), new Promise((r) => setTimeout(r, 3000))]);
  await Promise.race([F.waitForPendingWrites(db), new Promise((r) => setTimeout(r, 4000))]); // קודם שולחים מה שעוד לא נשלח
  famStop?.(); famStop = null; dropFam(); dropBaks(); await A.signOut(auth);
  try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch (e) { console.warn(e); } // שלא יישארו נתונים במכשיר
  location.reload();
}

// ---- התראות מהשירות: רושמים את הטלפון הזה במשפחה, ומוחקים כשמכבים או יוצאים ----
const PUSH = 'kofif.push';
export async function pushOn(reg) {
  if (D.mode !== 'cloud' || !D.fam || !reg?.pushManager) return false;
  const M = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js'); if (!(await M.isSupported())) return false;
  const token = await M.getToken(M.getMessaging(A.getAuth().app), { serviceWorkerRegistration: reg }); if (!token) return false;
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join(''), path = D.fam.id + '/' + id, was = load(PUSH, null); if (was?.path === path && Date.now() - was.at < 7 * 864e5) return true;
  if (was && was.path !== path) await pushOff(); await F.setDoc(sub('push', id), { token, uid: D.user.uid, at: Date.now() }); localStorage.setItem(PUSH, JSON.stringify({ path, at: Date.now() })); return true;
}
export async function pushOff() { const was = load(PUSH, null); localStorage.removeItem(PUSH); if (was && F) { const [f, id] = was.path.split('/'); await F.deleteDoc(F.doc(db, 'families', f, 'push', id)).catch(console.warn); } }

// ---- משפחה משותפת ----
export async function createCloud(f, me, copy) {
  const id = uid() + uid(), u = D.user.uid, { id: _, ...rest } = clean(f);
  await F.setDoc(F.doc(db, 'families', id), { ...rest, owner: u, members: [u], roles: { [u]: 'parent' }, links: { [u]: me } });
  if (copy) {
    const all = [...Object.values(copy.txs || {}).map((t) => ['tx', t.id, { ...t, by: u }]), ...Object.entries(copy.weeks || {}).map(([s, w]) => ['weeks', s, w])];
    for (let i = 0; i < all.length; i += 400) { const b = F.writeBatch(db); for (const [c, k, v] of all.slice(i, i + 400)) b.set(F.doc(db, 'families', id, c, k), clean(v)); await b.commit(); }
    for (const [k, text] of Object.entries(copy.secrets || {})) await F.setDoc(F.doc(db, 'users', u, 'secrets', k), { text });
  }
}
export async function invite(pid, role) {
  const c = code(); await F.setDoc(F.doc(db, 'invites', c), { fam: D.fam.id, name: D.fam.name, pid, role, from: D.user.uid, expires: F.Timestamp.fromMillis(Date.now() + 47.9 * 36e5) });
  return { code: c, url: home() + '#join=' + c };
}
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function getInvite(c) { const d = await F.getDoc(F.doc(db, 'invites', c)); if (!d.exists()) return null; const v = d.data(); return v.expires.toMillis() > Date.now() ? { ...v, code: c } : null; }
export async function join(v) {
  const u = D.user.uid, b = F.writeBatch(db);
  b.update(F.doc(db, 'families', v.fam), new F.FieldPath('members'), F.arrayUnion(u), new F.FieldPath('roles', u), v.role, new F.FieldPath('links', u), v.pid, 'via', v.code);
  b.delete(F.doc(db, 'invites', v.code)); await b.commit();
}
export async function removeMember(u) {
  if (u === D.user.uid) await pushOff();
  const roles = { ...D.fam.roles }, links = { ...D.fam.links }; delete roles[u]; delete links[u];
  await F.updateDoc(famRef(), { members: D.fam.members.filter((x) => x !== u), roles, links });
}
export async function deleteFamily() {
  if (D.mode !== 'cloud') { wipeLocal(); Object.assign(D, { fam: null, txs: [], weeks: {}, secrets: {}, mode: null, role: null }); return emit(); }
  const id = D.fam.id; dropFam();
  for (const c of ['tx', 'weeks', 'push']) { const s = await F.getDocs(F.collection(db, 'families', id, c)); for (let i = 0; i < s.docs.length; i += 400) { const b = F.writeBatch(db); s.docs.slice(i, i + 400).forEach((d) => b.delete(d.ref)); await b.commit(); } }
  await F.deleteDoc(F.doc(db, 'families', id));
}
