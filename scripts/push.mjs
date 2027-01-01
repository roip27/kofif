// שולח התראות לטלפונים. רץ ב-GitHub Actions, קורא בלבד ממסד הנתונים, ומזדהה באישור זמני בלי שום מפתח שמור.
// הקוד ציבורי וגם היומנים: לא מדפיסים כאן שמות, סכומים או מזהים
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';
import * as C from '../js/core.js';
const PROJECT = 'kofif-76a1d', NUMBER = '851795616872', SA = `kofif-push@${PROJECT}.iam.gserviceaccount.com`, AUD = `//iam.googleapis.com/projects/${NUMBER}/locations/global/workloadIdentityPools/github/providers/kofif`;
const nis = (n) => `${Math.round(n).toLocaleString('he-IL')} ₪`;

// מה צריך להגיד לאדם אחד עכשיו. key קובע שכל דבר נאמר פעם אחת
export function plan(f, txs, weeks, uid, today, hour) {
  const out = [], pid = f.links?.[uid], role = f.roles?.[uid]; if (!f.members?.includes(uid) || !pid || hour < 8 || hour > 21) return out;
  const start = C.weekOf(today), w = C.weekView(f, txs, weeks, start, today), r = w.rows.find((x) => x.id === pid);
  if (r && r.budget > 0) { const lvl = r.left < 0 ? 100 : r.spent >= r.budget * 0.9 ? 90 : r.spent >= r.budget * 0.5 ? 50 : 0, days = w.daysLeft === 1 ? 'היום האחרון בשבוע' : `עוד ${w.daysLeft} ימים לסוף השבוע`;
    if (lvl) out.push({ key: `${start}-${lvl}`, tag: 'kofif-level', go: 'week', t: lvl === 100 ? `חרגת ב־${nis(-r.left)}` : `הגעת ל־${Math.floor((r.spent / r.budget) * 100)}% מהתקציב השבועי`, b: lvl === 100 ? 'בסוף השבוע תבחרו מאיפה להשלים.' : `נשארו ${nis(r.left)}, ${days}.` }); }
  const last = C.addDays(start, -7); if (last >= C.weekOf(f.start) && !weeks[last]) { const v = C.weekView(f, txs, weeks, last, today), over = (id) => Math.max(0, -(v.rows.find((x) => x.id === id)?.left || 0)), me = over(pid), home = role === 'parent' ? over('home') : 0;
    if (me >= 1 || home >= 1) out.push({ key: `${last}-end`, tag: 'kofif-week', go: 'close', t: 'השבוע נגמר בחריגה', b: [me >= 1 && `חרגת ב־${nis(me)}`, home >= 1 && `הבית חרג ב־${nis(home)}`].filter(Boolean).join(', ') + (role === 'parent' ? '. בוחרים מאיפה להשלים: מהיעדים או מהשבוע הבא.' : '. ההורים יבחרו מאיפה להשלים.') }); }
  return out;
}
export const value = (v) => ('mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, value(x)])) : 'arrayValue' in v ? (v.arrayValue.values || []).map(value) : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0]);
const docOf = (d) => ({ path: d.name.split('/documents/')[1], ...value({ mapValue: { fields: d.fields } }) });

async function post(url, body, token) { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${j.error?.status || j.error || ''}`), { status: r.status, code: j.error?.details?.find?.((x) => x.errorCode)?.errorCode }); return j; }
async function login() {
  const id = await (await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${encodeURIComponent('https:' + AUD)}`, { headers: { authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` } })).json();
  const s = await post('https://sts.googleapis.com/v1/token', { grantType: 'urn:ietf:params:oauth:grant-type:token-exchange', audience: AUD, scope: 'https://www.googleapis.com/auth/cloud-platform', requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token', subjectToken: id.value, subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt' });
  return (await post(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${SA}:generateAccessToken`, { scope: ['https://www.googleapis.com/auth/datastore', 'https://www.googleapis.com/auth/firebase.messaging'], lifetime: '600s' }, s.access_token)).accessToken;
}
export async function main(now = new Date(), file = '.push-state/told.json') {
  const today = C.iso(now), hour = now.getHours(), base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`, token = await login();
  const query = async (parent, q) => (await post(`${base}${parent}:runQuery`, { structuredQuery: q }, token)).filter((x) => x.document).map((x) => docOf(x.document));
  const get = async (path) => { const r = await fetch(`${base}/${path}`, { headers: { authorization: `Bearer ${token}` } }); return r.ok ? docOf(await r.json()) : null; };
  let told = {}; try { told = JSON.parse(fs.readFileSync(file)); } catch { /* הרצה ראשונה */ }
  const phones = await query('', { from: [{ collectionId: 'push', allDescendants: true }] }), fams = [...new Set(phones.map((p) => p.path.split('/')[1]))], from = C.addDays(C.weekOf(today), -7); let sent = 0, failed = 0;
  for (const id of fams) try {
    const f = await get('families/' + id); if (!f) continue; const weeks = {}; for (const s of [C.addDays(from, -7), from, C.weekOf(today)]) { const w = await get(`families/${id}/weeks/${s}`); if (w) weeks[s] = w; }
    const txs = await query('/families/' + id, { from: [{ collectionId: 'tx' }], where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'GREATER_THAN_OR_EQUAL', value: { stringValue: from } } } });
    for (const p of phones.filter((x) => x.path.split('/')[1] === id)) for (const m of plan(f, txs, weeks, p.uid, today, hour)) {
      const k = createHash('sha256').update(p.path + m.key).digest('hex').slice(0, 24); if (told[k]) continue;
      try { await post(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { message: { token: p.token, data: { t: m.t, b: m.b, tag: m.tag, go: m.go }, webpush: { headers: { Urgency: 'high', TTL: '43200' } } } }, token); sent++; told[k] = today; } catch (e) { failed++; if (e.code === 'UNREGISTERED' || e.status === 404) told[k] = today; }
    }
  } catch (e) { failed++; console.log('family skipped:', e.message); }
  const old = C.addDays(today, -21); fs.mkdirSync(file.replace(/\/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(told).filter(([, d]) => d > old)))); console.log(`phones ${phones.length}, sent ${sent}, failed ${failed}`); return { sent, failed };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error(e.message); process.exit(1); });
