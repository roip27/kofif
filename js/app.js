import { kindOf as payKind, kindIcon } from './kinds.js';
import * as C from './core.js';
import * as P from './parse.js';
import * as S from './store.js';
import { ape, den, head as apeHead, WHO, FURS, COLS, KINDS as GEAR, MOVES, mark as kofi } from './apes.js';
import { fig, figHead, FSHAPES, FGEAR, FMOVES, TREATS, treatIcon } from './figs.js';
import { scene, kindOf, scenesFor, pictures, loadPictures } from './scenes.js';
import { VERSION } from './config.js';
const { D } = S, $ = (q, r = document) => r.querySelector(q);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }), nis = (n) => fmt.format(Math.abs(n) < 0.005 ? 0 : n) + ' ₪';
const today = () => C.iso(new Date());
const short = (d) => { const [, m, x] = d.split('-'); return +x + '.' + +m; };
const when = (d) => { const n = C.daysBetween(d, today()); return n === 0 ? 'היום' : n === 1 ? 'אתמול' : n === -1 ? 'מחר' : short(d); };
const toNum = (s) => { const n = Number(String(s).replace(/[^\d.]/g, '')); return Number.isFinite(n) ? Math.min(Math.round(n * 100) / 100, 9999999) : 0; };

// ---- ציורים ----
const SHAPES = { home: 'M24 5 L43 21 V39 Q43 43 39 43 H9 Q5 43 5 39 V21Z', square: 'M14 5 H34 Q43 5 43 14 V34 Q43 43 34 43 H14 Q5 43 5 34 V14 Q5 5 14 5Z', round: 'M24 5 A19 19 0 0 1 24 43 A19 19 0 0 1 24 5Z', drop: 'M24 4 Q29 12 36 13 Q44 18 43 28 Q41 43 24 43 Q7 43 5 28 Q4 18 12 13 Q19 12 24 4Z', bean: 'M15 6 Q24 2 33 6 Q45 12 42 26 Q40 43 24 43 Q8 43 6 26 Q3 12 15 6Z' };
const LOOKS = [['square', '#ff9b85'], ['round', '#5ccbae'], ['drop', '#b9a2f5'], ['bean', '#f5c451'], ['square', '#8fc1ff'], ['round', '#f4a6c6'], ['drop', '#9ad17b'], ['bean', '#c9b199']];
const MOUTH = { happy: 'M17 30 Q24 37 31 30', flat: 'M18 32 H30', sad: 'M17 34 Q24 28 31 34' };
const look = (id) => { if (id === 'home') return ['home', '#7db8ff']; const l = LOOKS[Math.max(0, D.fam.people.findIndex((p) => p.id === id)) % LOOKS.length], a = D.fam.av?.[id], c = COLS[looks() === 'apes' ? a?.c : a?.fig?.c]; return c ? [l[0], c] : l; };
// הפרצוף הקטן בכל המסכים: הקוף או הדמות שכל אחד בחר, לפי המראה שנבחר במכשיר. lk: לפני שיש משפחה
const face = (id, n = 44, m = 'happy', lk = null) => { const st = m === 'sad' ? 'over' : m === 'flat' ? 'fast' : 'ok', left = st === 'over' ? -1 : 1, p = !lk && id !== 'home' && member(id); return lk || (!p && id !== 'home') ? plain(n, m, lk || look(id)) : `<span class="face" style="width:${n}px;height:${n}px">${p && looks() === 'apes' ? apeHead(apeKind(id), look(id)[1], left, 1, st) : !p && looks() === 'apes' ? den(look(id)[1], left, 1, st, 0) : figHead(p ? figKind(id) : { s: 'home' }, look(id)[1], left, st)}</span>`; };
const plain = (n, m, lk) => `<svg class="face" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 48 48"><path d="${SHAPES[lk[0]]}" fill="${lk[1]}" stroke="${lk[1]}" stroke-width="4" stroke-linejoin="round"/><circle cx="17" cy="23" r="2.6" fill="#17403d"/><circle cx="31" cy="23" r="2.6" fill="#17403d"/><path d="${MOUTH[m]}" fill="none" stroke="#17403d" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const I = {
  coin: 'M12 3 a9 9 0 1 0 .1 0 M12 7.5 V16.5 M8.5 13 L12 16.5 L15.5 13', home: 'M4 10.5 L12 4 L20 10.5 V19 Q20 20 19 20 H5 Q4 20 4 19Z', media: 'M4 5 H20 V16 H4Z M9 20 H15', kids: 'M4 9 L12 5 L20 9 L12 13Z M7 11 V16 Q12 19 17 16 V11', ins: 'M12 3 L19 6 V12 Q19 18 12 21 Q5 18 5 12 V6Z',
  jar: 'M7 4 H17 M8 4 V7 Q5 9 5 12 V18 Q5 20 7 20 H17 Q19 20 19 18 V12 Q19 9 16 7 V4', super: 'M2 4 H5 L8 15 H18 L21 7 H6 M9 19.5 v.1 M17 19.5 v.1', car: 'M4 16 V11 L6.5 6 H17.5 L20 11 V16Z M4 11 H20 M7 16 V19 M17 16 V19', fun: 'M4 7 H20 V10.5 a1.8 1.8 0 0 0 0 3.5 V17 H4 V14 a1.8 1.8 0 0 0 0 -3.5Z M14 8.5 V15.5', tag: 'M4 4 H12 L20 12 L12 20 L4 12Z M8 8 v.1',
  plus: 'M12 4 V20 M4 12 H20', wallet: 'M5 7 H19 Q20 7 20 8 V18 Q20 19 19 19 H5 Q4 19 4 18 V6 Q4 5 5 5 H16 M15.5 13 H16', family: 'M9 11 a3.2 3.2 0 1 0 -0.1 0 M3 19 Q3 14 9 14 Q15 14 15 19 M16 11 a2.6 2.6 0 1 0 -0.1 0 M17.5 14 Q21 14.5 21 18.5'
};
const ico = (d, n = 23) => `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const disc = (d, c, n = 32) => `<svg class="face" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="${c}"/><path d="${d}" transform="translate(6 6) scale(.84)" fill="none" stroke="#17403d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const bar = (pct, c, track) => `<div class="bar"${track ? ` style="background:${track}"` : ''}><i style="width:${Math.max(0, Math.min(100, pct))}%;background:${c}"></i></div>`;

// ---- מצב המסך ----
const U = { screen: 'week', open: null, text: '', dest: null, bill: null, cat: null, date: null, undo: null, setup: { name: '', people: [{ id: C.uid(), name: '', kind: 'parent' }] }, code: '', inbox: [], filter: 'all', month: null, busy: false, rec: null };
const parent = () => D.role === 'parent', canAdd = () => D.role === 'parent' || (D.role === 'child' && D.me);
const member = (id) => D.fam.people.find((p) => p.id === id);
// ילד עם חשבון משלו משנה את היעדים והקוף שלו. נדלק רק אחרי פרסום firestore.rules עם kidEdit
const KIDS_OWN = false;
// כל אחד משנה את שלו ואת של הבית. למי שאין חשבון משלו, כמו ילדה בלי טלפון, ההורים משנים
const hasOwn = (id) => shared() && Object.values(D.fam.links || {}).includes(id), mayOwn = (id) => (parent() && (!id || id === D.me || !hasOwn(id))) || (KIDS_OWN && D.role === 'child' && (!id || id === D.me));
const shared = () => D.mode === 'cloud';
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };
const txName = (t) => (t.secret ? D.secrets[t.id] || 'הפתעה' : t.text || t.cat);
const billLabel = (id) => { const b = D.fam.bills.find((x) => x.id === id); return b ? C.billName(D.fam, b) : 'חשבונות'; };
const destName = (to, billId) => (to === 'bills' ? billLabel(billId) : to === 'ev' ? 'קופת אירועים' : to === 'fix' ? 'קופת תיקונים' : to === 'fund' ? 'קופת היעדים המשפחתית' : to.startsWith('fund:') ? 'היעדים של ' + (member(to.slice(5))?.name || '') : C.isShared(to) ? D.fam.shared.find((s) => 'shared:' + s.id === to)?.name || 'הבית' : member(to.slice(7))?.name || 'לא משויך');
const destColor = (to) => (to === 'bills' ? '#569be8' : to === 'ev' ? '#b9a2f5' : to === 'fix' ? '#3fb496' : to.startsWith('fund') ? '#f5b83d' : C.isShared(to) ? '#7db8ff' : look(to.slice(7))[1]);
const week = (start = C.weekOf(today())) => C.weekView(D.fam, D.txs, D.weeks, start, today());
const bal = () => C.balances(D.fam, D.txs, D.weeks, today());
const plan = (n = 12) => C.monthPlan(D.fam, D.txs, bal().bills, today(), n);
const show = (s) => { if (U.rec) { U.rec.dead = true; U.rec.abort?.(); U.rec = null; } if (s !== U.screen) { U.miss = ''; U.sect = null; } U.screen = s; U.undo = U.for = U.last = U.sect = U.n = null; U.fix = false; U.more = U.edit = false; render(); scrollTo(0, 0); };
// כפתור אחורה של הטלפון: כל מסך נרשם בהיסטוריה. מתחת לכולם יש רישום "דלת", ומי שמגיע אליו נשאל אם לצאת
const snap = (n = history.state?.n || 1) => ({ k: 's', n, screen: U.screen, who: U.who, pot: U.pot, closing: U.closing, open: U.open, month: U.month, payb: U.payb, at: scrollY });
const mark = () => { if (history.state?.k === 's') history.replaceState(snap(), ''); };
const go = (s) => { const same = s === U.screen && s !== 'person' && s !== 'close', was = U.leaveAs || null; U.leaveAs = null; show(s); if (unwind || history.state?.k !== 's' || same) return unwind || mark(); const n = history.state.n || 1;
  // "השבוע" הוא הבית: חוזרים לתחילת המסלול, כדי שלא יצטברו עשרות מסכים עד היציאה
  if (s === 'week') { if (n > 1) { unwind = true; return history.go(1 - n); } return mark(); } if (was) history.replaceState(was, ''); history.pushState(snap(n + 1), ''); };
let unwind = false;

// ---- מסכים ----
const V = {};
const head = (t, s) => `<div class="head"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div>`;

V.welcome = () => `<div class="stack narrow" style="margin:0 auto;max-width:480px"><div style="text-align:center;padding:12px 0"><img src="brand/mark.svg" width="150" height="150" alt=""><h1 style="font-size:44px">קופיף</h1><p style="font-size:18px;color:var(--mut)">התקציב השבועי של המשפחה, בכיס</p></div>
${D.offline ? '<div class="card sun">אין חיבור לענן כרגע. בדקו את האינטרנט ורעננו.</div>' : ''}
${S.hasCloud ? (D.user ? V.start() : `${U.code ? '<div class="card sun"><b>הוזמנתם להצטרף למשפחה</b><p>נכנסים עם Google, וממשיכים להצטרפות.</p></div>' : ''}<button class="btn wide" data-a="signin">כניסה עם Google</button><p class="mut" style="text-align:center">כך התקציב נשמר ומשותף לכל הטלפונים של הבית</p><button class="link" style="text-align:center" data-a="local">לנסות קודם רק במכשיר הזה</button>`) : V.newFam()}</div>`;
V.start = () => `${U.inv ? V.joinCard() : ''}
<details class="more" ${U.code && !U.inv ? 'open' : ''}><summary>יש לי קוד הצטרפות</summary><div class="card"><label><span>יש לי קוד הצטרפות מהמשפחה</span><div class="row"><input id="code" data-k="code" value="${esc(U.code)}" autocomplete="off" autocapitalize="characters" dir="ltr" style="text-align:center;font-weight:600"><button class="btn sm" data-a="lookup">המשך</button></div></label></div></details>
${U.inv ? '' : V.newFam()}<button class="link" data-a="signout" style="text-align:center">יציאה מהחשבון ${esc(D.user.email)}</button>`;
V.joinCard = () => `<div class="card sun stack"><h2>להצטרף למשפחה ״${esc(U.inv.name)}״?</h2><p>תראו את התקציב שלה, ותוכלו ${U.inv.role === 'view' ? 'לצפות בו' : 'לרשום הוצאות'}.</p><button class="btn" data-a="join">הצטרפות</button></div>`;
V.newFam = () => `<div class="card stack"><h2>פותחים משפחה חדשה</h2><label><span>שם המשפחה</span><input id="fname" data-k="setup.name" value="${esc(U.setup.name)}" maxlength="40" autocomplete="off"></label>
<div><span class="mut" style="margin:0 6px">מי בבית? השורה הראשונה היא אתם</span>${U.setup.people.map((p, i) => `<div class="row" style="margin-top:8px">${face('', 40, 'happy', LOOKS[i % LOOKS.length])}<input id="p${i}" aria-label="שם" data-k="setup.people.${i}.name" value="${esc(p.name)}" maxlength="20" autocomplete="off"><button class="chip" data-a="kind" data-v="${i}" ${i ? '' : 'disabled'}>${p.kind === 'parent' ? 'הורה' : 'ילד/ה'}</button>${i ? `<button class="x" data-a="rmsetup" data-v="${i}" aria-label="הסרה">×</button>` : ''}</div>`).join('')}
${U.setup.people.length < 12 ? '<button class="link" data-a="addsetup">הוספת בן משפחה</button>' : ''}</div><button class="btn" data-a="create" ${U.busy ? 'disabled' : ''}>מתחילים</button></div>`;

const stateOf = (r, w) => (r.left < 0 ? ['over', 'חריגה'] : !r.budget ? ['none', 'בלי תקציב'] : r.left / r.budget < w.pace - 0.001 ? ['fast', 'מהר מדי'] : ['ok', 'בקצב']);
const gaugeOf = (w, k = looks()) => {
  const st = stateOf(w, w)[0], day = C.daysBetween(w.start, today()), per = w.daysLeft ? Math.floor(Math.max(0, w.left) / w.daysLeft) : 0;
  const say = !w.budget ? 'עוד לא חילקתם תקציב לשבוע' : w.left < 0 ? 'עוצרים ונושמים. בסוף השבוע תבחרו מאיפה לכסות.' : w.daysLeft === 1 ? `היום האחרון. אפשר עוד ${nis(per)}` : `אפשר להוציא ${nis(per)} ביום עד שבת`;
  return `<div class="hero gauge ${st}"><div class="days" aria-hidden="true">${['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'].map((d, i) => `<span class="${i === day ? 'now' : i < day ? 'past' : ''}">${d}</span>`).join('')}</div><small>${w.left < 0 ? 'חרגנו יחד ב' : 'נשאר לכולנו השבוע'}</small><b class="sum">${nis(Math.abs(Math.round(w.left)))}</b><div class="tank"><i style="width:${w.budget > 0 ? Math.max(0, Math.min(100, (w.left / w.budget) * 100)) : 0}%">${k === 'apes' ? kofi(w.left < 0) : figHead(D.me && member(D.me) ? figKind(D.me) : { s: 1 }, D.me && member(D.me) ? look(D.me)[1] : '#8fc1ff', w.left)}</i></div><div class="ends"><span>תקציב ${nis(Math.round(w.budget))}</span><span>הוצאנו ${nis(Math.round(w.rows.reduce((t, x) => t + x.spent, 0)))}</span></div><p class="say">${say}</p></div>`;
};
const faceMood = (r, w) => (r.left < 0 ? 'sad' : r.budget && r.left / r.budget < w.pace - 0.001 ? 'flat' : 'happy');
const txIcon = (t, n = 38) => kindIcon(t.kind === 'in' || t.kind === 'move' ? ['🪙', '#ffe9a8'] : t.secret ? ['🎁', '#ffd9d9'] : payKind(txName(t), t.cat, t.to, t.to === 'bills' || C.isShared(t.to) ? destName(t.to, t.billId) : ''), n);
const txItem = (t) => { const mine = t.kind === 'out' && (parent() || t.by === myUid()); return `<button class="item" ${mine ? `data-a="edit" data-v="${esc(t.id)}"` : 'disabled style="opacity:1"'}>${txIcon(t)}<span class="grow">${esc(txName(t))}<small>${destName(t.to, t.billId) === txName(t) ? '' : esc(destName(t.to, t.billId)) + ', '}${when(t.date)}${t.inst ? `, תשלום ${t.inst.i} מתוך ${t.inst.n}` : ''}</small></span><span class="num">${t.kind === 'in' ? '+' : ''}${nis(t.amount)}</span></button>`; };
const myUid = () => (shared() ? D.user?.uid : 'local');

// המראה של "השבוע": עץ בננות, או הדמויות מקודם. נבחר לכל מכשיר
let trying = null; const as = (k, f) => { trying = k; try { return f(); } finally { trying = null; } };
const LOOKN = { apes: 'קופים', classic: 'דמויות' }, looks = () => { if (trying) return trying; const v = store('kofif.look'); return Object.hasOwn(LOOKN, v || '') ? v : 'apes'; };
// הקוף של כל אחד: לפי הסדר במשפחה, או מה שנבחר במסך שלו
const apeKind = (id) => { const p = D.fam.people.find((x) => x.id === id), same = D.fam.people.filter((x) => (x.kind === 'child') === (p.kind === 'child')).indexOf(p); const kid = p.kind === 'child', g = p.ape ?? (kid ? [2, 6, 4, 7] : [0, 1, 3, 5])[same % 4]; return { t: (kid ? 2 : 0) + (kid ? [1, 0] : [0, 1])[same % 2], f: 0, g, m: 0, ...D.fam.av?.[id] }; };
// הדמות נשמרת לצד הקוף, כך שמעבר בין המראות זוכר את שתי הבחירות
const figKind = (id) => ({ s: Math.max(0, D.fam.people.findIndex((p) => p.id === id)) % 4, g: 0, m: 0, k: 0, ...D.fam.av?.[id]?.fig });
const apeOf = (r, w, draw = ape) => { const st = stateOf(r, w)[0], c = look(r.id)[1]; const span = Math.round(7 * C.factor(D.fam, w.start)); if (looks() !== 'apes') return fig(r.id === 'home' ? { s: 'home', k: D.me && member(D.me) ? figKind(D.me).k : 0 } : figKind(r.id), c, r.left, r.budget, st, span); return r.id === 'home' ? den(c, r.left, r.budget, st, span) : draw(apeKind(r.id), c, r.left, r.budget, st, span); };
const apeCard = (r, w) => { const [st] = stateOf(r, w), c = look(r.id)[1], per = w.daysLeft ? Math.floor(Math.max(0, r.left) / w.daysLeft) : 0;
  return `<button class="acard" data-a="person" data-v="${esc(r.id)}"><span class="stage" style="background:${c}3d">${apeOf(r, w)}</span><span class="txt"><span class="nmz">${esc(r.name)}</span><span class="num ${r.left < 0 ? 'bad' : ''}">${r.left < 0 ? 'חריגה ' : ''}${nis(Math.abs(Math.round(r.left)))}</span><small>${st === 'none' ? (parent() ? 'לוחצים כדי לקבוע תקציב' : 'בלי תקציב') : r.left < 0 ? `הוצאו ${fmt.format(Math.round(r.spent))} מתוך ${fmt.format(Math.round(r.budget))}` : `נשארו מתוך ${fmt.format(Math.round(r.budget))}`}</small>${st === 'ok' || st === 'fast' ? `<span class="tag ${st}">${w.daysLeft === 1 ? 'היום האחרון' : `${nis(per)} ליום`}</span>` : ''}</span></button>`; };
const lookOf = (w, k) => `${gaugeOf(w, k)}<div><div class="grid2">${w.rows.map((r) => apeCard(r, w)).join('')}</div>${Object.keys(D.weeks).length < 2 ? `<p class="mut" style="text-align:center;padding-top:10px">${k === 'apes' ? 'כל בננה היא' : 'כל ציור קטן למטה הוא'} התקציב של יום אחד</p>` : ''}</div>`;
// תצוגה מקדימה: המסך האמיתי של המשפחה, מוקטן ובלי כפתורים
const peek = (k) => as(k, () => lookOf(week(), k)).replace(/<button\b/g, '<div').replace(/<\/button>/g, '</div>').replace(/ (?:data-a|data-v|aria-label)="[^"]*"/g, '');
function pickLook() {
  dialog(`<h2>קופים או דמויות?</h2><p class="mut">אפשר לעבור בכל רגע. קופיף זוכר מה כל אחד בחר בשניהם.</p><div class="looks">${Object.entries(LOOKN).map(([k, n]) => `<button class="lookopt" value="${k}" aria-pressed="${looks() === k}"><span class="peek" aria-hidden="true"><span class="peekin">${peek(k)}</span></span><b>${n}</b><small>${looks() === k ? 'נבחר' : ''}</small></button>`).join('')}</div><button class="link" value="no" style="text-align:center">סגירה</button>`, (f, k) => { store('kofif.look', k); go('week'); });
  $('#dlg').addEventListener('close', () => $('#dlg .looks')?.remove(), { once: true });
  for (const p of document.querySelectorAll('#dlg .peek')) p.firstChild.style.transform = `scale(${p.clientWidth / 374})`;
}
V.week = () => {
  const w = week(), late = C.openWeeks(D.fam, D.weeks, today()), m = C.monthly(D.fam);
  const look0 = toCheck().length + twins().length, notes = [
    !m.income && parent() ? `<div class="card sun row"><img src="brand/mark.svg" width="60" height="60" alt=""><div class="grow"><b>מתחילים בתקציב</b><p class="mut">ממלאים הכנסות וחשבונות, ורואים כמה פנוי</p></div><button class="btn sm" data-a="go" data-v="budget">קדימה</button></div>` : '',
    late.length && parent() && D.synced !== false ? `<button class="card sun row" data-a="close" data-v="${late[0]}" style="text-align:start;width:100%"><span class="badge">${late.length}</span><span class="grow"><b>${late.length === 1 ? 'שבוע מחכה לסגירה' : 'שבועות מחכים לסגירה'}</b><br>${short(late[0])} עד ${short(C.addDays(late[0], 6))}</span></button>` : '',
    payWait().slice(0, 1).map((p) => `<div class="card mint stack"><div><b>${esc(incName(p.x))} נכנסה?</b><p class="mut">${p.x.day === '0' ? 'החודש מסתיים' : `אמורה להיכנס ב־${short(p.at)}`}. רושמים כמה נכנס בפועל.</p></div><div class="row"><button class="btn sm grow" data-a="paid" data-v="${esc(p.x.id)}|${p.month}">כן, נכנסה</button><button class="btn sm white" data-a="payno" data-v="${esc(p.x.id)}|${p.month}">עוד לא</button></div></div>`).join(''),
    look0 ? `<button class="card sun row" style="width:100%;text-align:right" data-a="go" data-v="auto"><span class="grow"><b>${look0 === 1 ? 'חיוב אחד מחכה לבדיקה' : look0 + ' חיובים מחכים לבדיקה'}</b><small style="display:block">הגיעו מהודעות SMS</small></span></button>` : '',
    parent() && m.income && C.alloc(D.fam).st === 'over' ? `<button class="card row" style="background:var(--pink);width:100%;text-align:right" data-a="go" data-v="budget"><span class="grow"><b>הקציתם יותר ממה שנכנס</b><small style="display:block">חסרים ${nis(Math.round(-C.alloc(D.fam).left))} בחודש. לחיצה מראה איפה</small></span></button>` : '',
    parent() && m.income && m.rest > 0 && (!m.given || D.fam.people.some((x) => x.kind === 'parent' && !x.amount)) ? `<div class="card sun row"><div class="grow"><b>${nis(m.rest)} בשבוע מחכים לחלוקה</b><p class="mut">קובעים כמה לכל אחד וכמה לבית</p></div><button class="btn sm" data-a="go" data-v="split">מחלקים</button></div>` : '',
    cutCard(w.start),
    C.factor(D.fam, w.start) < 1 && w.budget > 0 ? `<div class="card sky"><b>השבוע הראשון חלקי</b><p class="mut">התחלתם באמצע השבוע, אז התקציב חושב רק לימים שנשארו בו. ביום ראשון, ${short(C.addDays(w.start, 7))}, מתחיל שבוע מלא.</p></div>` : '',
    canNotify() && D.me && Notification.permission !== 'denied' && !notifyOn() && !store('kofif.noask') && m.given ? '<div class="card row"><div class="grow"><b>התראות לטלפון הזה?</b><p class="mut">ב־50%, ב־90%, ובסוף שבוע עם חריגה</p></div><button class="btn sm" data-a="notify">להפעיל</button><button class="x" data-a="noask" aria-label="לא עכשיו">×</button></div>' : ''
  ].filter(Boolean), rec = [...w.txs].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 3);
  return `<div class="stack"><div class="row head"><div class="grow"><h1>השבוע שלנו</h1><p>${short(w.start)} עד ${short(w.end)}</p></div></div>
${tightCard()}${notes.slice(0, U.notes ? 99 : 2).join('')}${!U.notes && notes.length > 2 ? `<button class="link" style="text-align:center" data-a="notes">${notes.length === 3 ? 'עוד הודעה אחת' : `עוד ${notes.length - 2} הודעות`}</button>` : ''}
<div class="wide2 stack">${lookOf(w, looks())}
${weekBills()}<div class="card full"><div class="row"><h2 class="grow">הוצאות אחרונות</h2><button class="link" data-a="go" data-v="history">הכול</button></div>${rec.length ? rec.map(txItem).join('') : '<p class="mut">שבוע נקי. לוחצים על הפלוס כדי לרשום.</p>'}</div></div>
</div>`;
};

const accIcons = { inc: [I.coin, '#c9ebe2'], home: [I.home, '#7db8ff'], car: [I.car, '#8fe3cd'], media: [I.media, '#ffe2a8'], kids: [I.kids, '#b9a2f5'], ins: [I.ins, '#ff9b85'], sav: [I.jar, '#5ccbae'] };
const acc = (id, title, total, body) => `<div class="card acc"><button data-a="acc" data-v="${id}" aria-expanded="${U.open === id}">${disc(...accIcons[id])}<span class="grow">${title}</span><span>${nis(Math.round(total))}</span></button>${U.open === id ? `<div style="padding-bottom:8px">${body}</div>` : ''}</div>`;
const amt = (path, v, label = 'סכום') => `<input class="amt" id="f-${path}" inputmode="decimal" aria-label="${esc(label)}" data-c="${path}" data-n value="${v ? fmt.format(v) : ''}" placeholder="0">`;
// שורת הכנסה שייכת לאדם (משכורת) או שיש לה שם ברור. שם כללי בלי שיוך מבקש הבהרה
const incName = (x) => (x.who && member(x.who) ? (x.name === 'משכורת' ? 'משכורת ' : x.name + ' של ') + member(x.who).name : x.name);
const vague = (x) => !x.who && ['משכורת', 'הכנסה'].includes(x.name.trim());
// מזונות: מי שמקבל רושם הכנסה, מי שמשלם רושם חשבון. שואלים של מי רק כשיש כמה מבוגרים
const ALIMONY = 'מזונות';
function alimonyWho(title, save) {
  const adults = D.fam.people.filter((p) => p.kind === 'parent'); if (adults.length === 1) return save(adults[0]);
  setTimeout(() => dialog(`<h2>${title}</h2>${adults.map((p) => `<button class="opt" style="background:var(--bg);border-color:var(--bg)" value="${esc(p.id)}">${face(p.id, 36)}<b>${esc(p.name)}</b></button>`).join('')}<button class="link" value="no" style="text-align:center">ביטול</button>`, (f, v) => void save(member(v))), 0);
}
function incWhat(id) {
  const old = D.fam.incomes.find((x) => x.id === id), adults = D.fam.people.filter((p) => p.kind === 'parent'), kids = D.fam.people.filter((p) => p.kind === 'child'), has = (p) => D.fam.incomes.some((x) => x.who === p.id && x.id !== id && x.name !== ALIMONY);
  const save = (o) => S.patchFam({ incomes: old ? D.fam.incomes.map((x) => (x.id === id ? { ...x, ...o } : x)) : [...D.fam.incomes, { id: C.uid(), amount: 0, ...o }] });
  const row = (v, pic, t) => `<button class="opt" style="background:var(--bg);border-color:var(--bg)" value="${v}">${pic}<b>${t}</b></button>`;
  const salary = (p) => row('who:' + esc(p.id), face(p.id, 36), (has(p) ? 'עבודה שנייה של ' : 'משכורת ') + esc(p.name)), take = (v) => { const p = member(v.slice(4)); save({ who: p.id, name: has(p) ? 'עבודה שנייה' : 'משכורת' }); };
  dialog(`<h2>של מי ההכנסה?</h2>${adults.map(salary).join('')}${kids.length ? row('kids', face(kids[0].id, 36), 'ילד/ה שעובד/ת') : ''}${D.fam.people.length < 12 ? row('new', disc(I.plus, '#c9ebe2', 36), 'בן משפחה שעוד לא ברשימה') : ''}<button class="opt" style="background:var(--bg);border-color:var(--bg)" value="alimony">${disc(I.family, '#e4dbff', 36)}<b>מזונות שמקבלים</b></button><p class="mut">או הכנסה של כל הבית</p><div class="chips">${['קצבת ילדים', 'שכר דירה', 'עסק'].map((n) => `<button class="chip" value="is:${n}">${n}</button>`).join('')}<button class="chip" value="other">אחר</button></div><button class="link" value="no" style="text-align:center">ביטול</button>`, (f, v) => {
    if (v.startsWith('who:')) return void take(v);
    if (v === 'kids') return void setTimeout(() => dialog(`<h2>מי עובד/ת?</h2><p class="mut">רושמים רק את מה שנכנס לתקציב של הבית, לא כסף שנשאר אצל הילד/ה.</p>${kids.map(salary).join('')}<button class="link" value="no" style="text-align:center">ביטול</button>`, (g, w) => take(w)), 0);
    if (v === 'alimony') return void alimonyWho('מי מקבל/ת את המזונות?', (p) => save({ who: p.id, name: ALIMONY }));
    if (v.startsWith('is:')) return void save({ name: v.slice(3) });
    const isNew = v === 'new'; // שאלת המשך אחת: שם
    setTimeout(() => dialog(`<h2>${isNew ? 'מי מצטרף למשפחה?' : 'איזו הכנסה זו?'}</h2><label><span>שם</span><input name="name" maxlength="${isNew ? 20 : 40}" autocomplete="off"></label>${isNew ? '<p class="mut">ייפתחו לו משכורת ותקציב אישי. הזמנה לאפליקציה שולחים אחר כך, ממסך ״משפחה״.</p>' : ''}<div class="row">${isNew ? '<button class="btn grow" value="parent">מבוגר</button><button class="btn grow" value="child">ילד/ה</button>' : '<button class="btn grow" value="ok">הוספה</button>'}<button class="btn soft" value="no">ביטול</button></div>`, (g, kind) => {
      const n = g.get('name').trim(); if (!n) { toast('חסר שם'); return false; } if (!isNew) return void save({ name: n });
      const p = { id: C.uid(), name: n, kind, amount: 0 }, o = { who: p.id, name: 'משכורת' };
      S.patchFam({ people: [...D.fam.people, p], incomes: old ? D.fam.incomes.map((x) => (x.id === id ? { ...x, ...o } : x)) : [...D.fam.incomes, { id: C.uid(), amount: 0, ...o }] }); toast(`${n} ברשימת המשפחה`);
    }), 0);
  });
}
// חשבון מגיע בערך באותו חודש, לא ביום קבוע. לכן בוחרים חודש, והוא תמיד מוצג
const ym = (d) => d.slice(0, 7), monthName = (d) => { const o = { month: 'long' }; if (d.slice(0, 4) !== today().slice(0, 4)) o.year = 'numeric'; return new Intl.DateTimeFormat('he', o).format(C.toDate(ym(d) + '-01')); };
const dueWhen = (d) => (ym(d) === ym(today()) ? 'החודש' : monthName(d));
const dayPick = (x, i) => `<select class="mon ${x.day ? '' : 'none'}" id="f-pd${i}" data-c="incomes.${i}.day" aria-label="מתי נכנסת ${esc(incName(x))}"><option value="">מתי נכנסת?</option>${Array.from({ length: 31 }, (_, d) => `<option value="${d + 1}" ${Number(x.day) === d + 1 ? 'selected' : ''}>ב־${d + 1} לחודש</option>`).join('')}<option value="0" ${x.day === '0' ? 'selected' : ''}>אין יום קבוע</option></select>`;
// נכנסה משכורת: כמה באמת, ומה עושים עם ההפרש
const payWait = () => { const no = store('kofif.payno') || {}; return parent() && D.synced !== false ? C.payDue(D.fam, today()).filter((p) => no[p.x.id + p.month] !== today()) : []; };
function payAsk(id, month) {
  const x = D.fam.incomes.find((y) => y.id === id); if (!x) return;
  dialog(`<h2>${esc(incName(x))}, ${monthName(month + '-01')}</h2><label><span>כמה נכנס בפועל?</span><input name="amount" inputmode="decimal" autocomplete="off" value="${x.amount}"></label><p class="mut">התקציב בנוי על ${nis(x.amount)}</p><div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => {
    const a = toNum(f.get('amount')); if (!a) { toast('חסר סכום'); return false; } const mine = Object.fromEntries(Object.entries({ ...(D.fam.paid?.[id] || {}), [month]: a }).sort().slice(-12)); S.patchFam({ paid: { ...(D.fam.paid || {}), [id]: mine } });
    const diff = Math.round((a - x.amount) * 100) / 100; if (Math.abs(diff) < 20) return void toast('נרשם, בדיוק לפי התקציב'); setTimeout(() => payDiff(x, diff, a), 0);
  });
}
function payDiff(x, diff, a) {
  const up = diff > 0, n = Math.abs(diff), b = bal(), low = C.lowest(D.fam, x.id), who = x.who && member(x.who) ? 'fund:' + x.who : null, opt = (v, t, d) => `<button class="btn soft opt" value="${v}"><span class="grow">${t}<small style="display:block">${d}</small></span></button>`;
  const base = up ? (low && low > x.amount + 20 ? low : 0) : a;
  dialog(`<h2>${up ? `נכנסו ${nis(n)} יותר` : `נכנסו ${nis(n)} פחות`}</h2><p>${up ? 'מה עושים עם התוספת?' : 'איך משלימים?'}</p>${up ? opt('fund', 'ליעדים של המשפחה', `בקופה יהיו ${nis(b.fund + n)}`) + (who ? opt(who, `ליעדים של ${esc(member(x.who).name)}`, `בקופה יהיו ${nis((b[who] || 0) + n)}`) : '') : b.fund >= 1 ? opt('fund', 'מהיעדים של המשפחה', b.fund >= n ? `יישארו בקופה ${nis(b.fund - n)}` : `יש בה רק ${nis(b.fund)}`) : ''}${base ? opt('base', up ? 'להגדיל את התקציב הקבוע' : 'לבנות את התקציב לפי הסכום הזה', `${up ? 'זה הכי נמוך ב־3 החודשים האחרונים: ' : ''}${nis(base)} בחודש. הכסף הפנוי לשבוע ${base > x.amount ? 'יעלה' : 'ירד'} ב־${nis(Math.round((Math.abs(base - x.amount) * 12) / 52))}`) : ''}<button class="link" value="leave" style="text-align:center">${up ? 'להשאיר בבנק' : 'נסתדר, יש כסף בבנק'}</button>`, (f, v) => {
    if (v === 'base') { S.patchFam({ incomes: D.fam.incomes.map((y) => (y.id === x.id ? { ...y, amount: base } : y)) }); toast('התקציב עודכן'); if (C.alloc(D.fam).st === 'over') go('budget'); return; }
    if (v === 'leave') return void toast('נרשם'); const amount = up ? n : Math.min(n, Math.floor(b.fund * 100) / 100);
    S.putTx(withAl({ id: C.uid(), kind: up ? 'in' : 'out', to: v, amount, date: today(), text: up ? `תוספת מ${incName(x)}` : `השלמה ל${incName(x)}`, cat: 'קופה', by: myUid(), src: 'manual', ts: Date.now() })); toast(up ? 'נכנס ליעדים' : 'הושלם מהיעדים');
  });
}
function monthPick(b, i) {
  const first = ym(today()) + '-01', list = Array.from({ length: 13 }, (_, n) => C.addMonths(first, n)); if (b.due && !list.some((d) => ym(d) === ym(b.due))) list.unshift(ym(b.due) + '-01');
  return `<select class="mon ${b.due ? '' : 'none'}" id="f-d${i}" data-c="bills.${i}.due" aria-label="החודש הבא של ${esc(b.name)}"><option value="">מתי הבא?</option>${list.map((d) => `<option value="${d}" ${b.due && ym(b.due) === ym(d) ? 'selected' : ''}>הבא: ${monthName(d)}</option>`).join('')}</select>`;
}
const IDEAS = {
  home: [['ועד בית', 1], ['עוזרת בית', 1], ['פנסיה לעוזרת', 12], ['ביטוח לאומי לעוזרת', 3], ['מי שתייה', 1], ['גינון', 1], ['אזעקה ומוקד', 1], ['תחזוקת מזגנים', 12], ['הדברה', 12], ['הלוואה', 1]],
  car: [['צמיגים', 12], ['כביש 6', 1], ['מנוי חניה', 1], ['ליסינג או הלוואה', 1]],
  media: [['סטרימינג', 1], ['מוזיקה', 1], ['אחסון בענן', 1], ['עיתון', 1]],
  kids: [['מזונות שמשלמים', 1], ['שיעורים פרטיים', 1], ['קייטנות', 12], ['ציוד לבית הספר', 12], ['בייביסיטר', 1], ['הסעות', 1], ['תנועת נוער', 12]],
  ins: [['ביטוח דירה', 12], ['ביטוח משכנתא', 1], ['ביטוח שיניים', 1], ['ביטוח סיעודי', 1]]
};
// לשוניות רכבים: מוצג רק הרכב שנבחר, כדי שהרשימה תישאר קצרה
const curCar = () => D.fam.cars.find((c) => c.id === U.car) || D.fam.cars[0];
function carTabs(ro) {
  const cars = D.fam.cars || []; if (!D.fam.bills.some((b) => b.group === 'car')) return '';
  if (!cars.length) return ro ? '' : '<div class="brow"><input class="nm" style="background:var(--bg);padding:0 14px" id="f-car" aria-label="שם הרכב" data-c="newcar" placeholder="איך קוראים לרכב? למשל מאזדה" maxlength="20" autocomplete="off"></div>';
  const c = curCar(), i = cars.indexOf(c);
  return `<div class="chips" style="padding:4px 0 6px">${cars.map((x) => `<button class="chip" data-a="car" data-v="${esc(x.id)}" aria-pressed="${x === c}">${esc(x.name)}</button>`).join('')}${ro || cars.length > 5 ? '' : '<button class="chip" data-a="addcar" aria-label="הוספת רכב">+</button>'}</div>${U.edit ? `<div class="brow"><input class="nm" style="background:var(--bg);padding:0 14px" id="f-car" aria-label="שם הרכב" data-c="cars.${i}.name" value="${esc(c.name)}" maxlength="20">${cars.length > 1 ? `<button class="link bad" data-a="rmcar" data-v="${esc(c.id)}">הסרת הרכב</button>` : ''}</div>` : ''}`;
}
const CARBILLS = ['טיפולים', 'אגרת טסט', 'ביטוח חובה', 'מקיף או צד ג'];
function addCar() {
  const cars = D.fam.cars || [], first = cars.length < 2;
  dialog(`<h2>מוסיפים רכב</h2><label><span>איך קוראים לו?</span><input name="name" maxlength="20" autocomplete="off" placeholder="טויוטה"></label><div class="row"><button class="btn grow" value="ok">הוספה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => {
    const n = f.get('name').trim(); if (!n) { toast('חסר שם לרכב'); return false; } if (cars.some((c) => c.name.trim() === n)) { toast('כבר יש רכב בשם הזה'); return false; }
    const c = { id: C.uid(), name: n }, base = cars.length ? cars : [{ id: C.uid(), name: 'הרכב הראשון' }]; U.car = c.id;
    S.patchFam({ cars: [...base, c], bills: [...D.fam.bills.map((b) => (first && b.group === 'car' ? { ...b, car: base[0].id } : b)), ...CARBILLS.map((name) => ({ id: C.uid(), group: 'car', car: c.id, name, amount: 0, freq: 12, due: '' }))] });
  });
}
function rmCar(id) {
  const c = D.fam.cars.find((x) => x.id === id);
  ask(`להסיר את ${esc(c.name)}?`, 'החשבונות שלו יוסרו מהתקציב. הוצאות שכבר נרשמו נשארות.', 'הסרה', () => { const bills = D.fam.bills.filter((b) => C.carOf(D.fam, b)?.id !== id), cars = D.fam.cars.filter((x) => x.id !== id); U.car = null; U.edit = false; S.patchFam({ bills, cars }); }, true);
}
function addBill(g) {
  const ideas = IDEAS[g].filter(([n]) => !(n === 'עוזרת בית' && D.fam.shared.some((s) => s.id === 'clean')) && !D.fam.bills.some((b) => b.name.trim() === n && (g !== 'car' || !(D.fam.cars?.length > 1) || C.carOf(D.fam, b)?.id === curCar().id))), add = (name, freq, more) => S.patchFam({ bills: [...D.fam.bills, { id: C.uid(), group: g, name, amount: 0, freq, due: '', ...more, ...(g === 'car' && D.fam.cars?.length > 1 ? { car: curCar().id } : {}) }] });
  dialog(`<h2>מה מוסיפים?</h2><div class="chips">${ideas.map(([n, q]) => `<button class="chip" value="i:${q}:${n}">${n}</button>`).join('')}</div><label><span>משהו אחר</span><input name="name" maxlength="40" autocomplete="off"></label><div class="row"><button class="btn grow" value="name">הוספה</button><button class="btn soft" value="no">ביטול</button></div>`, (f, v) => {
    if (v.startsWith('i:')) { const [, q, n] = v.split(':'); if (n === 'עוזרת בית') return void setTimeout(cleaner, 0); if (n.startsWith(ALIMONY)) return void alimonyWho('מי משלם/ת את המזונות?', (p) => add(`${ALIMONY}, ${p.name}`, 1, { who: p.id })); return void add(n, Number(q)); } const n = f.get('name').trim(); if (!n) { toast('כותבים שם לחשבון'); return false; } add(n, 1);
  });
}
// עוזרת בית: לא תמיד באה ולא תמיד לאותן שעות. מחשבים ממוצע לשבוע, ומה שנשאר מחכה לשבוע הבא
const isHelp = (b) => /עוזרת|ני?קיון/.test(b.name) && !/פנסי|לאומי|הבראה|פיצוי|ביטוח/.test(b.name); // התשלומים השנתיים שלה נשארים חשבונות
function cleaner() {
  const old = D.fam.shared.find((s) => s.id === 'clean'), bill = D.fam.bills.find(isHelp);
  dialog(`<h2>עוזרת בית</h2><p class="mut">הערכה מספיקה. את הסכום האמיתי רושמים בכל פעם שהיא באה.</p><div class="grid2"><label><span>כמה לשעה?</span><input name="rate" inputmode="decimal" autocomplete="off" value="${old?.rate || ''}" placeholder="60"></label><label><span>כמה שעות, בערך?</span><input name="hours" inputmode="decimal" autocomplete="off" value="${old?.hours || ''}" placeholder="3"></label></div>${bill ? `<p class="mut">השורה ״${esc(bill.name)}״ תעבור לכאן מהחשבונות הקבועים.</p>` : ''}<p>כל כמה זמן היא באה?</p><div class="row"><button class="btn grow" value="1">כל שבוע</button><button class="btn grow" value="0.5">כל שבועיים</button></div><button class="btn soft" value="0.75">משתנה, לפעמים ככה ולפעמים ככה</button><button class="link" value="no" style="text-align:center">ביטול</button>`, (f, v) => {
    const rate = toNum(f.get('rate')), hours = toNum(f.get('hours')); if (!(rate > 0 && hours > 0)) { toast('ממלאים מחיר לשעה ושעות'); return false; }
    const x = { rate, hours, amount: Math.ceil((rate * hours * Number(v)) / 5) * 5 };
    S.patchFam({ shared: old ? D.fam.shared.map((s) => (s.id === 'clean' ? { ...s, ...x } : s)) : [...D.fam.shared, { id: 'clean', name: 'עוזרת בית', roll: true, ...x }], ...(bill ? { bills: D.fam.bills.filter((b) => b !== bill) } : {}) });
    if (!['split', 'person'].includes(U.screen)) { U.who = 'home'; go('person'); } toast(`${nis(x.amount)} בשבוע לעוזרת בית`);
  });
}
// תקציב של הוצאה משתנה אחת, ישר מתוך הבית
function editLine(id) {
  const std = C.HOME.find((x) => x[0] === id), real = D.fam.shared.find((x) => x.id === id), s = real || { id, name: std ? std[1] : '', amount: 0, roll: !!std?.[2] }, m = C.monthly(D.fam);
  dialog(`<h2>${real || std ? esc(s.name) : 'על מה עוד מוציאים?'}</h2>${std ? '' : `<label><span>שם</span><input name="name" maxlength="20" autocomplete="off" value="${esc(s.name)}"></label>`}<label><span>כמה בשבוע, בממוצע?</span><input name="amount" inputmode="decimal" autocomplete="off" value="${s.amount || ''}" placeholder="0"></label><p class="mut">${m.rest + s.amount >= 0 ? `אפשר לתת לזה עד ${nis(m.rest + s.amount)} בשבוע` : 'כל התקציב השבועי כבר מחולק'}</p><label class="row"><input type="checkbox" name="roll" ${s.roll ? 'checked' : ''} style="width:22px;min-height:22px;flex:none"> <span class="grow" style="margin:0">לא קורה בכל שבוע. מה שנשאר מחכה לשבוע הבא</span></label>${id === 'clean' ? '<button class="link" value="hours" style="text-align:start">חישוב לפי שעות</button>' : ''}<div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn soft" value="no">ביטול</button></div>${real && !std ? '<button class="link bad" value="rm" style="text-align:center">הסרה</button>' : ''}`, (f, v) => {
    if (v === 'hours') return void setTimeout(cleaner, 0); if (v === 'rm') return void A.rmshared(id);
    const name = std ? s.name : f.get('name').trim(); if (!name) { toast('חסר שם'); return false; } const x = { ...s, name, amount: toNum(f.get('amount')), roll: !!f.get('roll') };
    S.patchFam({ shared: real ? D.fam.shared.map((y) => (y.id === id ? x : y)) : [...D.fam.shared, x] });
  });
}
const openLine = (id) => (id === 'clean' && !D.fam.shared.some((x) => x.id === id) ? cleaner() : editLine(id || C.uid()));
// רשימה אחת של כל מה שמשתנה בבית. plan: במסך החלוקה רואים תקציב, בשבוע רואים גם כמה יצא
function homeList(lines, plan) {
  const p = parent(), row = (l) => { const set = l.amount || l.kept; return `<button class="hline" data-a="line" data-v="${esc(l.id)}" ${p ? '' : 'disabled'} aria-label="${esc(l.name)}, ${set ? nis(l.amount) + ' בשבוע. שינוי' : 'קביעת תקציב'}"><div class="row">${kindIcon(payKind(l.name), 36)}<span class="grow">${esc(l.name)}${set ? (plan && l.roll ? '<small class="mut" style="display:block">מה שנשאר מחכה לשבוע הבא</small>' : '') : C.hint(l.id) ? `<small class="mut" style="display:block">${C.hint(l.id)}</small>` : ''}</span>${set ? `<span class="num ${!plan && l.spent > l.budget ? 'bad' : ''}">${plan ? nis(l.amount) : `${nis(l.spent)} מתוך ${nis(l.budget)}`}</span>` : `${l.spent && !plan ? `<span class="num bad">${nis(l.spent)}</span>` : ''}<span class="${p ? 'set' : 'mut'}">${p ? 'קובעים תקציב' : 'בלי תקציב'}</span>`}</div>${set && !plan ? bar(l.budget ? (l.spent / l.budget) * 100 : 0, '#7db8ff') : ''}${l.kept && !plan ? `<p class="mut">כולל ${nis(l.kept)} שחיכו מהשבוע שעבר</p>` : ''}</button>`; };
  const all = C.homeRows(lines), show_ = plan ? all : all.filter((l) => l.amount || l.spent || l.kept); return `<div class="card hlist">${show_.map(row).join('')}${p && !plan ? '<button class="hline set" data-a="go" data-v="split">שינוי והוספת קטגוריה</button>' : ''}${p && plan ? '<button class="hline set" data-a="line" data-v="">משהו אחר</button>' : ''}</div>${p && plan ? '<p class="mut" style="padding:0 6px">לא חייבים למלא הכול. הוצאה בלי תקציב משלה יורדת מהתקציב הכללי של הבית.</p>' : ''}`;
}
const where = () => dialog(`<h2>מה נכנס לאן?</h2>${[['#7db8ff', 'משותף בשבוע', 'כל מה שמשתנה: סופר, דלק, טעינה חשמלית בדרך, אוטובוס ורכבת, עוזרת בית'], ['#ff9b85', 'אישי בשבוע', 'כל המותרות: קפה, מסעדות, סרטים, בגדים ונעליים, גם של הילדים, צעצועים ומתנות לילדים, דברים לבית'], ['#569be8', 'חשבונות', 'חשמל, ארנונה, גן, חוגים, ביטוחים, וברכב: טיפולים, טסט וביטוח'], ['#b9a2f5', 'קופת אירועים', 'חתונות, בר מצווה, מתנות לאחרים'], ['#3fb496', 'קופת תיקונים', 'מכשיר שהתקלקל, בעל מקצוע'], ['#f5b83d', 'קופת יעדים', 'מה שנשאר בסוף השבוע: מהבית ליעדי המשפחה, ומכל אחד ליעדים שלו']].map(([c, t, d]) => `<div class="row" style="align-items:flex-start"><span class="dot" style="background:${c};margin-top:5px"></span><div><b>${t}</b><p class="mut">${d}</p></div></div>`).join('')}<button class="btn" value="no">הבנתי</button>`, () => {});
const editBar = (act, v) => `<div class="row"><button class="link grow" data-a="${act}" data-v="${v}">הוספה</button><button class="link" data-a="editmode">${U.edit ? 'סיום' : 'עריכה'}</button></div>`;
// כל ההכנסה מול כל מה שהוקצה: כמה אחוזים תפוסים, ומה נשאר או חסר
function sumCard(x, est, ro) {
  const parts = [['חשבונות קבועים', x.bills, '#7db8ff', est ? `מתוכם ${nis(est)} בערך` : ''], ['חיסכון וקופות', x.save, '#ffd668'], ['הוצאות משתנות לבית', x.home, '#8fe3cd'], ['התקציב האישי של כולם', x.people, '#cdbcf9']], base = Math.max(x.income, x.used, 1), n = Math.abs(Math.round(x.left)), w = Math.abs(Math.round(x.week));
  const top = !x.income ? ['מתחילים מההכנסות', '', 'רושמים כמה נכנס בחודש, ורואים כאן כמה נשאר'] : x.st === 'over' ? ['חריגה בתכנון', nis(n) + ' בחודש', `הקציתם יותר ממה שנכנס. צריך להוריד ${nis(w)} בשבוע, או חשבון קבוע`] : x.st === 'free' ? ['כסף פנוי שעוד לא הוקצה', nis(n) + ' בחודש', `שהם ${nis(w)} בשבוע`] : ['הכול מוקצה', 'בדיוק בתקציב', 'אין חריגה, ואין כסף פנוי'];
  return `<div class="card teal stack ${x.st}" id="sumcard"><div><p>${top[0]}</p>${top[1] ? `<div class="sumbig">${top[1]}</div>` : ''}<p>${top[2]}</p></div>
${x.income ? `<div><div class="alloc" aria-hidden="true">${parts.map(([, a, c]) => `<i style="width:${(a / base) * 100}%;background:${c}"></i>`).join('')}${x.st === 'over' ? `<b style="right:${(x.income / base) * 100}%"></b>` : ''}</div><p style="margin-top:6px">הקציתם ${x.pct}% מתוך ${nis(Math.round(x.income))} שנכנסים</p></div>` : ''}
<div class="sums">${parts.map(([t, a, c, sub]) => `<span><i class="dot" style="background:${c}"></i>${t}${sub ? `<small style="display:block;opacity:.85;padding-right:18px">${sub}</small>` : ''}</span><b>${nis(Math.round(a))}</b>`).join('')}</div>${x.income ? `<button class="btn white" data-a="go" data-v="split">${ro ? 'החלוקה השבועית' : x.st === 'over' ? 'לתקן את החלוקה' : x.st === 'free' ? 'לחלק את מה שנשאר' : 'לשנות את החלוקה'}</button>` : ''}</div>`;
}
V.budget = () => {
  const f = D.fam, m = C.monthly(f), ro = !parent();
  const inc = '<p class="mut">מה שנכנס לבנק בכל חודש, אחרי כל הניכויים</p>' + f.incomes.map((x, i) => `<div class="brow"><div class="nmx">${x.who && member(x.who) ? `<span class="nm" style="display:flex;align-items:center;gap:8px">${face(x.who, 30)}${esc(incName(x))}</span>` : vague(x) && !ro ? `<button class="nm link" data-a="incwhat" data-v="${esc(x.id)}">${esc(x.name)}: של מי?</button>` : `<input class="nm" id="f-i${i}" aria-label="שם ההכנסה" data-c="incomes.${i}.name" value="${esc(x.name)}" maxlength="40">`}<span class="sub">${x.amount ? dayPick(x, i) : ''}</span></div>${amt(`incomes.${i}.amount`, x.amount, incName(x))}${U.edit ? `<button class="x" data-a="rm" data-v="incomes.${i}" aria-label="מחיקת ${esc(incName(x))}">×</button>` : ''}</div>`).join('') + editBar('incwhat', '');
  const bills = (g) => (g === 'car' ? carTabs(ro) : '') + f.bills.map((b, i) => (b.group !== g || (g === 'car' && f.cars?.length > 1 && C.carOf(f, b).id !== curCar().id) ? '' : `<div class="brow"><div class="nmx"><input class="nm" id="f-b${i}" aria-label="שם החשבון" data-c="bills.${i}.name" value="${esc(b.name)}" maxlength="40"><span class="sub">${b.freq > 1 ? monthPick(b, i) : ''}${U.edit ? '' : payPill(b, ro)}${b.amount && U.edit ? `<button class="est ${C.isEst(b) ? 'on' : ''}" data-a="est" data-v="${esc(b.id)}" aria-label="${esc(b.name)}: סכום ${C.isEst(b) ? 'משוער' : 'מדויק'}. לחיצה מחליפה">${C.isEst(b) ? 'משוער' : 'מדויק'}</button>` : ''}</span></div><button class="fq ${b.freq === 1 ? '' : b.freq < 12 ? 'f2' : 'f12'}" data-a="freq" data-v="${i}" aria-label="תדירות: ${C.FREQ[b.freq]}. לחיצה מחליפה">${C.FREQ[b.freq]}</button>${amt(`bills.${i}.amount`, b.amount, b.name)}${U.edit ? `<button class="x" data-a="rm" data-v="bills.${i}" aria-label="מחיקת ${esc(b.name)}">×</button>` : ''}</div>`)).join('') + (g === 'car' && !f.bills.some((b) => b.group === 'car') && !ro ? '<button class="btn soft sm wide" data-a="carlist">יש לנו רכב</button>' : editBar('addbill', g)) + (g === 'car' && !ro && !(f.cars?.length > 1) && f.bills.some((b) => b.group === 'car') ? '<button class="link" data-a="addcar">יש לנו עוד רכב</button>' : '');
  const sav = `<div class="brow"><span class="grow">חיסכון קבוע</span>${amt('saving', f.saving, 'חיסכון קבוע')}</div><div class="brow"><span class="grow">קופת אירועים ומתנות</span>${amt('potM.ev', f.potM.ev, 'אירועים')}</div><div class="brow"><span class="grow">קופת תיקונים ובלאי</span>${amt('potM.fix', f.potM.fix, 'תיקונים')}</div>`;
  const est = Math.round(f.bills.filter(C.isEst).reduce((t, b) => t + C.perMonth(b), 0));
  const tot = (g) => f.bills.filter((b) => b.group === g).reduce((t, b) => t + C.perMonth(b), 0);
  return `<div class="stack narrow">${head('לאן הולך הכסף?')}${sumCard(C.alloc(f), est, ro)}<h2 class="head">הפירוט, מחושב לחודש</h2><fieldset ${ro ? 'disabled' : ''} class="stack" style="border:0;margin:0;padding:0">${acc('inc', 'הכנסות נטו', m.income, inc)}${Object.entries(C.GROUPS).map(([g, t]) => acc(g, t, tot(g), bills(g))).join('')}${acc('sav', 'חיסכון וקופות', f.saving + m.pots, sav)}</fieldset></div>`;
};
V.split = () => {
  const f = D.fam, m = C.monthly(f), ro = !parent();
  const line = (key, i, x, pic, what) => `<div class="card row" style="padding:8px 12px">${pic}<div class="grow"><b>${esc(x.name)}</b><p class="mut" style="font-size:14px">${what}</p></div><button class="pm" data-a="step" data-v="${key}.${i}.-50" aria-label="להוריד 50">−</button><input class="amt" id="f-${key}${i}" inputmode="decimal" aria-label="${esc(x.name)}" data-c="${key}.${i}.amount" data-n value="${x.amount ? fmt.format(x.amount) : ''}" placeholder="0" style="width:66px;padding:4px;text-align:center;background:none;font-weight:600"><button class="pm" data-a="step" data-v="${key}.${i}.50" aria-label="להוסיף 50">+</button></div>`;
  const all = [...f.shared.map((s) => [s.amount, '#7db8ff']), ...f.people.map((p) => [p.amount, look(p.id)[1]])], base = Math.max(m.week, m.given, 1);
  return `<div class="stack narrow">${head('התקציב השבועי', `יש ${nis(Math.max(0, m.week))} לחלק בכל שבוע. <button class="link" style="min-height:32px" data-a="where">מה נכנס לאן?</button>`)}<div aria-hidden="true" style="display:flex;gap:3px;height:32px;border-radius:16px;overflow:hidden;background:#fff">${all.map(([a, c]) => `<i style="width:${(a / base) * 100}%;background:${c}"></i>`).join('')}</div>
<div class="card row restbar ${m.rest < 0 ? 'bad0' : 'sun'}"><div class="grow"><b>${m.rest < 0 ? 'חילקתם יותר מדי בשבוע' : m.rest ? 'נשאר לחלק בשבוע' : 'הכול מחולק'}</b><p>${m.rest < 0 ? 'ככה נכנסים למינוס. צריך להוריד.' : m.rest ? 'כדאי לחלק, או להגדיל את החיסכון' : 'בדיוק מה שצריך'}</p></div><span class="num" style="font-size:26px">${nis(Math.abs(m.rest))}</span></div>
<fieldset ${ro ? 'disabled' : ''} class="stack" style="border:0;margin:0;padding:0;gap:9px"><div class="row head" style="font-size:18px"><h2 class="grow" style="font-size:18px">הוצאות משתנות, לבית</h2><b>${nis(f.shared.reduce((t, x) => t + x.amount, 0))}</b></div>${homeList(f.shared, true)}<h2 class="head" style="font-size:18px;margin-top:6px">מותרות, לכל אחד</h2>${f.people.map((p, i) => line('people', i, p, face(p.id), p.kind === 'parent' ? 'בשבוע' : 'דמי כיס בשבוע')).join('')}</fieldset>
<div class="row"><button class="btn grow" data-a="go" data-v="week">לשבוע</button></div></div>`;
};

// ---- דיווח מהיר ----
function draft() {
  const at = U.for && U.for !== 'home' ? U.for : null, I = P.payments(U.text), named = P.payer(I.text, D.fam), me = at || D.me || D.fam.people[0]?.id; let q = P.understand(I.text, D.fam, me);
  if (!U.for && !U.dest) q = P.mineFirst(q, named?.id || me, I.text);
  if (at && !named) { q.to = 'person:' + at; q.billId = null; q.sure = true; } // נכנסו דרך האדם: הכול אצלו
  if (U.for === 'home' && !U.dest && !C.isShared(q.to)) { q.ask = 'home'; q.sure = false; }
  if (U.dest) { q.to = U.dest; q.sure = true; q.ask = null; q.billId = U.dest === 'bills' ? U.bill ?? q.billId ?? null : null; }
  if (!parent() && C.isPerson(q.to)) q.to = 'person:' + D.me; q.date = U.date || today(); q.n = Number(U.n) || I.n; return q;
}
const choices = () => [...(D.me ? [['person:' + D.me, 'אישי שלי']] : []), ...D.fam.shared.map((s) => ['shared:' + s.id, s.name]), ...(parent() ? [...D.fam.people.filter((p) => p.id !== D.me).map((p) => ['person:' + p.id, p.name]), ['bills', 'חשבונות'], ['ev', 'אירועים'], ['fix', 'תיקונים']] : [])];
function roomText(to, amount, done) {
  if (C.isWeekly(to)) { const r = week().rows.find((x) => x.id === C.groupOf(to)); if (!r) return ''; const left = r.left - (done ? 0 : amount); return left < 0 ? `<span class="bad">${done ? 'יש' : 'תהיה'} חריגה של ${nis(-left)} בתקציב של ${esc(r.name)}</span>` : `${done ? 'נשארו' : 'יישארו'} ${nis(left)} בתקציב של ${esc(r.name)}`; }
  const left = (bal()[to] || 0) - (done ? 0 : amount); return left < 0 ? `<span class="bad">בקופה ${done ? 'חסרים' : 'יחסרו'} ${nis(-left)}</span>` : `${done ? 'נשארו' : 'יישארו'} ${nis(left)} בקופה`;
}
// מאיזה תקציב זה יורד: קודם מי (פרצופים), ורק אם זה הבית או אחר שואלים על מה
const sectOf = (to) => (C.isPerson(to) ? to : C.isShared(to) ? 'home' : 'other');
const destLine = (to, billId) => (C.isPerson(to) ? `מהתקציב של ${esc(destName(to))}` : C.isShared(to) ? `מהתקציב של הבית, ${esc(homeName(to))}` : to === 'bills' ? `מהחשבונות, ${esc(destName(to, billId))}` : `מ${esc(destName(to))}`);
const homeName = (to) => D.fam.shared.find((s) => 'shared:' + s.id === to)?.name || C.HOME.find((h) => 'shared:' + h[0] === to)?.[1] || 'הבית';
function picker(to, sect, act, pre) {
  const v = (id) => esc(pre ? pre + '|' + id : id), now = sect || sectOf(to), p = parent(), people = p ? D.fam.people : D.fam.people.filter((x) => x.id === D.me);
  const tile = (id, pic, t) => `<button class="who" data-a="${act}" data-v="${v(id)}" aria-pressed="${now === id}">${pic}<span>${t}</span></button>`;
  const subs = now === 'home' ? (p ? C.homeRows(D.fam.shared) : D.fam.shared.filter((x) => x.id !== 'fun' || x.amount)).map((x) => ['shared:' + x.id, x.name]) : now === 'other' ? [['bills', 'חשבון קבוע'], ['ev', 'אירוע או מתנה'], ['fix', 'תיקון בבית']] : [];
  return `<div class="whos" role="group" aria-label="מאיזה תקציב זה יורד">${people.map((x) => tile('person:' + x.id, face(x.id, 40), esc(x.name))).join('')}${tile('home', face('home', 40), 'הבית')}${p ? tile('other', disc(I.jar, '#ece5ff', 40), 'אחר') : ''}</div>${subs.length ? `<div class="chips">${subs.map(([id, n]) => `<button class="chip" data-a="${act}" data-v="${v(id)}" aria-pressed="${!sect && to === id}">${esc(n)}</button>`).join('')}</div>` : ''}`;
}
const sect = (q) => U.sect || q.ask || null;
const payPick = (n, at) => `<select ${at} aria-label="מספר תשלומים">${Array.from({ length: Math.max(36, n || 1) }, (_, k) => `<option value="${k + 1}" ${(n || 1) === k + 1 ? 'selected' : ''}>${k ? k + 1 : 'תשלום אחד'}</option>`).join('')}</select>`;
const split = (q) => q.n > 1 && C.isWeekly(q.to), perPay = (q) => (split(q) ? C.installments({ amount: q.amount, date: today() }, q.n)[0].amount : q.amount);
const payText = (q) => (!(q.n > 1) ? '' : split(q) ? `<b>${q.n} תשלומים של ${nis(perPay(q))}</b>, אחד בכל חודש. ` : '<b>הקופה משלמת הכול עכשיו</b>, כי הכסף כבר שמור בה. ');
const result = () => {
  if (U.undo) { const t = D.txs.find((x) => x.id === U.undo); if (t) return `<div class="card stack"><div class="row">${txIcon(t, 48)}<div class="grow"><p class="ok">נשמר</p><h2 style="font-size:22px">${esc(txName(t))}</h2></div><span class="big" style="font-size:36px">${nis(t.amount)}</span></div><div><p><b>ירד ${destLine(t.to, t.billId)}</b></p><p class="mut">${t.inst ? `<b>תשלום 1 מתוך ${t.inst.n}</b>, סך הכול ${nis(t.inst.total)}. השאר יירדו לבד בכל חודש. ` : ''}${roomText(t.to, t.amount, true)}</p></div>${U.last?.q.hint && !U.fix && t.to !== U.last.q.hint && hintOk(U.last.q.hint) ? `<button class="btn soft" data-a="move" data-v="${esc(U.last.q.hint)}">להעביר ל${esc(destName(U.last.q.hint))}, ולזכור</button>` : ''}${U.last ? (U.fix ? `<div><p class="mut" style="margin-bottom:6px">${U.sect === 'home' ? 'על מה בבית?' : U.sect ? 'מאיפה?' : 'לאן להעביר?'}</p>${picker(t.to, U.sect, 'move', '')}</div>` : '<button class="link" data-a="fix">לא נכון? העברה לתקציב אחר</button>') : ''}<div class="row"><button class="btn soft grow" data-a="edit" data-v="${esc(t.id)}">תיקון סכום או שם</button><button class="btn soft" data-a="undo">ביטול</button></div></div>`; }
  if (!U.text.trim()) return '';
  const q = draft(), S_ = sect(q);
  return `<div class="card stack"><div class="row">${U.secret ? '' : kindIcon(payKind(U.text, q.cat, q.to), 48)}<div class="grow"><p class="mut">${q.amount ? (q.sure ? 'ההוצאה' : 'לא בטוח של מי זה') : 'כמה זה עלה?'}</p><h2 style="font-size:22px">${esc(q.cat)}</h2></div><span class="big" style="font-size:36px">${q.amount ? nis(q.amount) : ''}</span></div>
${q.sure && !S_ && !U.fix ? '' : `<div><p class="mut" style="margin-bottom:6px">מאיזה תקציב זה יורד?</p>${picker(q.to, S_, 'dest', '')}</div>`}
${q.to === 'bills' && !S_ ? `<label><span>איזה חשבון?</span><select id="qbill" data-a2="bill"><option value="">חשבון אחר</option>${D.fam.bills.map((b) => `<option value="${esc(b.id)}" ${q.billId === b.id ? 'selected' : ''}>${esc(C.billName(D.fam, b))}</option>`).join('')}</select></label>` : ''}
<div class="row" style="flex-wrap:wrap" ${U.more ? '' : 'hidden'}><label class="grow"><span>מתי</span><input type="date" id="qdate" value="${q.date}" max="${today()}" data-a2="date"></label><label class="grow"><span>תשלומים</span>${payPick(q.n, 'data-a2="n" id="qn"')}</label><label class="row chip" style="margin-top:22px"><input type="checkbox" id="qsecret" data-a2="secret" ${U.secret ? "checked" : ""} style="width:20px;min-height:20px"> הפתעה</label></div>
${S_ ? `<p><b>${S_ === 'home' ? 'על מה בבית?' : 'מאיפה?'}</b> בוחרים למעלה</p>` : `<div class="row"><b class="grow">יורד ${destLine(q.to, q.billId)}</b>${q.sure && !U.fix ? '<button class="link" data-a="fix">שינוי</button>' : ''}</div>`}${q.hint && !S_ && hintOk(q.hint) ? `<button class="link" data-a="dest" data-v="${esc(q.hint)}">לרשום ב${esc(destName(q.hint))}, ולזכור?</button>` : ''}<p class="mut">${q.amount ? (S_ ? '' : payText(q) + roomText(q.to, perPay(q))) : q.hours ? 'מוסיפים סכום, למשל: עוזרת 180' : 'מוסיפים סכום למשפט, למשל: קפה 16'}</p><button class="btn" data-a="save" ${q.amount && !S_ ? '' : 'disabled'}>שמירה</button>${U.more ? '' : '<button class="link" style="text-align:center" data-a="destmore" data-v="">תשלומים, תאריך או הפתעה</button>'}</div>`;
};
// בוחרים למי לפני שמדברים. בלי בחירה: סופר ודלק לבית, והשאר אצל מי שמחובר
function whoFirst() {
  const list = [...(parent() ? D.fam.people : D.fam.people.filter((x) => x.id === D.me)).map((x) => [x.id, x.name]), ['home', 'הבית']], me = member(D.me)?.name;
  return `<div><p class="mut" style="padding:0 6px 6px">${U.for === 'home' ? 'נרשם בבית' : U.for ? `נרשם אצל ${esc(member(U.for).name)}` : 'של מי ההוצאה?'}</p><div class="whos onbg2" role="group" aria-label="של מי ההוצאה">${list.map(([id, n]) => `<button class="who" data-a="forwho" data-v="${esc(id)}" aria-pressed="${U.for === id}">${face(id, 40)}<span>${esc(n)}</span></button>`).join('')}</div>${U.for || !me ? '' : `<p class="mut" style="padding:6px 6px 0">לא סימנתם? יורד מהתקציב של ${esc(me)}</p>`}</div>`;
}
V.quick = () => `<div class="stack narrow">${head('מה קנינו?')}${U.rec ? '' : whoFirst()}<button class="mic ${U.rec ? 'on' : ''}" data-a="mic" aria-label="${U.rec ? 'עצירת ההקלטה' : 'הקלטת הוצאה'}"><svg aria-hidden="true" width="52" height="52" viewBox="0 0 24 24"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#fff"/><path d="M5 11.5 a7 7 0 0 0 14 0 M12 18.5 V21.5 M8.5 21.5 H15.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></button>${U.rec ? `<div class="card live" id="live" role="status">${live()}</div><p class="mut" style="text-align:center">סיימת? לוחצים על הכפתור האדום</p></div>` : `${U.miss ? `<p class="card" role="alert" style="background:var(--pink)">${U.miss}</p>` : ''}${U.undo && U.heard ? `<p class="mut" style="text-align:center">שמעתי: ״${esc(U.heard)}״</p>` : ''}
<div class="onbg">${U.voice && U.text ? '<label for="qtext"><span>זה מה ששמעתי. משלימים או מתקנים כאן</span></label>' : ''}<input id="qtext" aria-label="תיאור ההוצאה" value="${esc(U.text)}" placeholder="או כותבים: קפה 16" maxlength="100" autocomplete="off" enterkeyhint="done"></div><div id="result">${result()}</div>
${!U.text && parent() && D.fam.bills.some((x) => x.freq > 1 && x.amount > 0) ? '<button class="btn soft" data-a="payany">שילמתי חשמל, מים או חשבון אחר</button>' : ''}<button class="link" style="text-align:center" data-a="go" data-v="inbox">יש הודעת חיוב? מדביקים כאן</button></div>`}`;

const inboxCard = (x, i) => {
  const dup = x.dup && D.txs.find((t) => t.id === x.dup);
  if (dup) return `<div class="card sun stack"><h2>רגע, זה לא נרשם כבר?</h2><div class="grid2"><div class="card"><p class="mut">${dup.src === 'sms' ? 'מהודעה קודמת' : 'נרשם ידנית'}</p><b style="font-size:22px">${nis(dup.amount)}</b><p>${esc(txName(dup))}, ${when(dup.date)}</p></div><div class="card"><p class="mut">${x.src === 'sms' ? 'מההודעה' : 'עכשיו'}</p><b style="font-size:22px">${nis(x.amount)}</b><p>${esc(x.shop)}, ${when(x.date)}</p></div></div><div class="row"><button class="btn sm grow" data-a="same" data-v="${i}">אותה קנייה</button><button class="btn sm white grow" data-a="two" data-v="${i}">שתי קניות</button></div></div>`;
  return `<div class="card stack"><div class="row"><div class="grow"><h2>${esc(x.shop)}</h2><p class="mut">${when(x.date)}. ${x.refund ? 'נראה כמו זיכוי' : x.sure ? 'סווג לבד' : 'לאן לשייך? אזכור לפעם הבאה'}</p></div><b style="font-size:22px;white-space:nowrap">${nis(x.amount)}</b></div>${x.refund ? '<p>זיכוי לא נרשם כהוצאה. אם צריך, מוחקים את הקנייה המקורית.</p>' : `${x.sure && !x.more_ ? `<div class="row"><b class="grow">יורד ${destLine(x.to, x.billId)}</b><button class="link" data-a="idestmore" data-v="${i}">שינוי</button></div>` : picker(x.to, x.sect, 'idest', String(i))}<p class="mut">${x.sect ? 'בוחרים על מה' : roomText(x.to, x.amount)}</p>`}<div class="row">${x.refund ? '' : `<button class="btn sm grow" data-a="iok" data-v="${i}" ${x.sect ? 'disabled' : ''}>אישור</button>`}<button class="btn sm soft" data-a="iskip" data-v="${i}">לא לרשום</button></div></div>`;
};
V.inbox = () => `<div class="stack narrow">${head('חיובים מהודעות', 'ההודעה נשארת בטלפון. נשמרים רק סכום, עסק ותאריך.')}${U.inbox.map(inboxCard).join('')}
<div class="card stack"><label><span>הודעת החיוב</span><textarea id="sms" placeholder="מדביקים כאן"></textarea></label><div class="row"><button class="btn grow" data-a="readsms">זיהוי</button>${navigator.clipboard?.readText ? '<button class="btn soft" data-a="paste">הדבקה</button>' : ''}</div></div></div>`;

// ---- חיובים שנרשמים לבד ----
const toCheck = () => (parent() ? D.txs.filter((t) => t.chk) : []), twin = (x) => C.findDuplicate({ id: 'sms-' + x.id, kind: 'out', to: '', amount: x.amount, date: x.date, src: 'sms', sig: x.sig }, D.txs), twins = () => (parent() ? D.arrived.map((x) => [x, twin(x)]).filter(([, t]) => t) : []);
const taken = new Set(); let taking = false;
async function record(x) { if (!(await S.claim(x))) return; const mine = member(x.pid) ? x.pid : D.me || D.fam.people[0].id, q0 = P.understand('', D.fam, mine, x.shop), q = P.mineFirst(q0, mine, ''); commit({ ...q, amount: x.amount, label: x.shop, date: x.date > today() ? today() : x.date }, { id: 'sms-' + x.id, src: 'sms', sig: x.sig, key: q.key || '', ...(q.hint && q0.sure ? { hint: q.hint } : {}), ...(q0.sure && !q.hint ? {} : { chk: true }) }); }
async function takeAll() {
  if (taking || !parent() || !D.fam || D.synced === false || !D.arrived.length || navigator.onLine === false) return; taking = true;
  try { for (const x of [...D.arrived].sort((a, b) => (a.date < b.date ? -1 : 1))) { if (taken.has(x.id) || twin(x)) continue; taken.add(x.id); try { await record(x); } catch (e) { taken.delete(x.id); throw e; } } } catch (e) { console.warn(e); } taking = false;
}
const hintOk = (to) => choices().some(([x]) => x === to);
V.auto = () => { const two = twins(), list = toCheck(); return `<div class="stack narrow">${head('חיובים לבדיקה', 'מה שבוחרים כאן נזכר לפעם הבאה')}${two.map(([x, t]) => `<div class="card sun stack"><h2>רגע, זה לא נרשם כבר?</h2><p>מההודעה: <b>${esc(x.shop)}, ${nis(x.amount)}</b>, ${when(x.date)}</p><p>כבר רשום: <b>${esc(txName(t))}, ${nis(t.amount)}</b>, ${when(t.date)}</p><div class="row"><button class="btn grow" data-a="twinsame" data-v="${esc(x.id)}">אותה הוצאה</button><button class="btn soft grow" data-a="twintwo" data-v="${esc(x.id)}">שתי הוצאות</button></div></div>`).join('')}${list.map((t) => { const s = U.autoSect?.[t.id]; return `<div class="card stack"><div class="row">${txIcon(t)}<button class="grow evb" data-a="edit" data-v="${esc(t.id)}"><b>${esc(txName(t))}</b><small>${when(t.date)}, ירד ${destLine(t.to, t.billId)}</small></button><b style="font-size:22px;white-space:nowrap">${nis(t.amount)}</b></div>${t.hint && t.hint !== t.to && hintOk(t.hint) ? `<button class="btn soft sm" data-a="autodest" data-v="${esc(t.id)}|${esc(t.hint)}">להעביר ל${esc(destName(t.hint))}, ולזכור</button>` : ''}${picker(t.to, s, 'autodest', t.id)}<button class="btn sm" data-a="autook" data-v="${esc(t.id)}" ${s ? 'disabled' : ''}>נכון</button></div>`; }).join('')}${two.length + list.length ? '' : '<p class="card">הכול מסודר. חיובים חדשים יירשמו לבד.</p>'}</div>`; };
V.smsauto = () => {
  const droid = /Android/.test(navigator.userAgent), mine = D.drops.filter((d) => d.uid === D.user?.uid), others = D.drops.filter((d) => d.uid !== D.user?.uid), row = (d) => `<div class="card row"><div class="grow"><b>הוגדר חיבור ל${esc(member(d.pid)?.name || 'טלפון')}</b><p class="mut">מאז ${short(C.iso(new Date(d.at)))}</p></div><button class="btn sm soft" data-a="boxoff" data-v="${esc(d.key)}">ניתוק</button></div>`;
  return `<div class="stack narrow">${head('חיובים מ־SMS, לבד', 'מתקינים פעם אחת בכל טלפון, ומשם זה קורה לבד')}${D.drops.length ? [...mine, ...others].map(row).join('') : ''}
${droid ? `<div class="card stack"><b>1. מורידים ומתקינים</b><p class="mut">אנדרואיד יזהיר שזה לא מחנות Google, כי היא נבנתה במיוחד לקופיף. מאשרים התקנה מהדפדפן.</p><a class="btn" href="app/kofif-sms.apk" download="kofif-sms.apk">הורדה</a></div><div class="card stack"><b>2. מחברים ומאשרים</b><p class="mut">חוזרים לכאן אחרי ההתקנה, לוחצים על חיבור, ומאשרים לקרוא הודעות.</p><button class="btn" data-a="boxlink">חיבור</button></div>` : '<p class="card">את ההתקנה עושים מטלפון אנדרואיד: פותחים בו את קופיף, משפחה, ״חיובים מ־SMS״.</p>'}
<p class="mut head">נוסח ההודעות לא יוצא מהטלפון. נשלחים רק סכום, עסק ותאריך, ורק מהודעות חיוב.</p></div>`;
};
V.pots = () => {
  const b = bal(), p = parent(), g = groupsOf();
  const small = (k, t, s, n) => `<button class="card pcard" data-a="go" data-v="${k}">${disc(k === 'ev' ? I.fun : I.home, k === 'ev' ? '#cdbcf9' : '#8fe3cd', 44)}<small style="margin-top:6px;font-size:16px">${t}</small><span class="num ${b[k] < 0 ? 'bad' : ''}" style="font-size:26px">${nis(b[k])}</span><small class="mut">${s}</small></button>`, evs = C.eventsOf(D.fam), cap = D.fam.fixCap || 0;
  return `<div class="stack">${head('הקופות שלנו')}<div class="wide2 stack"><div class="card sky stack"><button class="row" style="text-align:start;width:100%" data-a="go" data-v="bills"><span class="grow"><span style="font-size:17px">קופת החשבונות</span><span class="big ${b.bills < 0 ? 'bad' : ''}" style="font-size:40px;display:block">${nis(Math.round(b.bills))}</span>${g.due.length ? `${g.due.length === 1 ? 'חשבון אחד מחכה' : g.due.length + ' חשבונות מחכים'} לתשלום` : 'אין חשבון שמחכה לתשלום'}</span><span class="go">לחשבונות</span></button>${gapNow() ? `<button class="gapline" data-a="go" data-v="tidy"><i aria-hidden="true">!</i><span class="grow">ב${monthName(today())} חסרים <b>${nis(Math.ceil(gapNow().gap))}</b></span><span class="go">לטפל</span></button>` : ''}${p ? '<button class="link" style="min-height:32px;font-size:15px" data-a="pot" data-v="bills">הסכום לא נכון?</button>' : ''}</div>
<div class="stack"><div class="grid2">${small('ev', 'אירועים ומתנות', evs.length ? `${esc(evs[0].name)}, ${evDue(evs[0].due)}` : nis(D.fam.potM.ev) + ' בחודש', 0)}${small('fix', 'תיקונים ובלאי', cap ? (b.fix >= cap - 0.5 ? 'הקופה מלאה' : `מתוך ${nis(cap)}`) : nis(D.fam.potM.fix) + ' בחודש', 0)}</div>${V.goalsPart(b)}</div></div></div>`;
};
const evDue = (d) => (ym(d) < ym(today()) ? 'עבר התאריך' : ym(d) === ym(today()) ? 'החודש' : 'ב' + monthName(d));
const jarTop = (k, col, title, sub, n) => `<div class="card stack" style="background:${col}"><div><p style="font-size:17px">${title}</p><div class="big ${n < 0 ? 'bad' : ''}" style="font-size:40px">${nis(n)}</div>${sub ? `<p>${sub}</p>` : ''}${parent() ? `<button class="link" style="min-height:40px;font-size:15px" data-a="pot" data-v="${k}">הסכום לא נכון?</button>` : ''}</div>${n < -0.5 && parent() ? `<button class="btn" data-a="cover" data-v="${k}">מאיפה מכסים?</button>` : ''}</div>`;
const jarAvg = (k, name) => { const a = C.potSpend(D.fam, D.txs, k, today()), m = D.fam.potM[k]; return a && a.avg && Math.abs(a.avg - m) >= Math.max(50, m * 0.15) ? `<div class="card sun stack"><p>ב־${a.n} החודשים האחרונים יצאו על ${name} ${nis(a.avg)} בחודש בממוצע, ואתם מפרישים ${nis(m)}.</p>${parent() ? `<button class="btn sm" data-a="jarset" data-v="${k}:${a.avg}">לעדכן ל־${nis(a.avg)}</button>` : ''}</div>` : ''; };
const weekShift = (k, n) => { const was = C.monthly(D.fam).week, now = C.monthly({ ...D.fam, potM: { ...D.fam.potM, [k]: n } }).week; return was === now ? '' : `הכסף הפנוי לשבוע ${now < was ? 'ירד' : 'יעלה'} ב־${nis(Math.abs(now - was))}.`; };
V.ev = () => {
  const f = D.fam, b = bal(), p = parent(), list = C.eventsOf(f), plan = C.eventPlan(f, b.ev, today(), D.txs.find((t) => t.id === 'dep-' + ym(today()))?.ev), low = plan.need > f.potM.ev;
  return `<div class="stack narrow">${head('אירועים ומתנות')}${jarTop('ev', 'var(--lil)', 'יש בקופה', 'מצטבר מחודש לחודש, ומחכה לאירוע הבא', b.ev)}
<fieldset ${p ? '' : 'disabled'} class="card" style="border:0;margin:0"><div class="brow"><span class="grow">מפרישים בחודש</span>${amt('potM.ev', f.potM.ev, 'מפרישים לאירועים בחודש')}</div><div class="brow"><span class="grow">מתוכם לאירועים לא ידועים<small class="mut" style="display:block">חתונה שעוד לא הוזמנתם אליה</small></span>${amt('evExtra', f.evExtra || 0, 'לאירועים לא ידועים')}</div></fieldset>
${plan.miss || low ? `<div class="card sun stack"><div><b>${plan.miss ? `חסרים ${nis(Math.ceil(plan.miss.sum))} עד ${esc(plan.miss.e.name)}` : 'כדאי להפריש קצת יותר'}</b>${low ? `<p>כדי שיהיה כסף לכל האירועים צריך להפריש <b style="white-space:nowrap">${nis(plan.need)}</b> בחודש. ${weekShift('ev', plan.need)}</p>` : '<p>האירוע החודש, אז הגדלת ההפרשה כבר לא תעזור. אפשר להעביר מקופה אחרת.</p>'}</div>${!p ? '' : low ? `<button class="btn sm" data-a="jarset" data-v="ev:${plan.need}">לעדכן ל־${nis(plan.need)}</button>` : `<button class="btn sm" data-a="cover" data-v="ev:${Math.ceil(plan.miss.sum)}">מאיפה מביאים?</button>`}</div>` : list.length ? '<p class="head">יש מספיק לכל מה שמתוכנן.</p>' : jarAvg('ev', 'אירועים')}
<h2 class="head">מה מתוכנן?</h2>${list.length ? `<div class="card" style="padding:6px 14px">${list.map((e) => `<div class="item"><button class="grow evb" data-a="event" data-v="${esc(e.id)}" ${p ? '' : 'disabled'}>${esc(e.name)}<small>${evDue(e.due)}${e.yearly ? ', כל שנה' : ''}</small></button><span class="num">${nis(e.amount)}</span>${p ? `<button class="btn sm soft" data-a="evpay" data-v="${esc(e.id)}">שולם</button>` : ''}</div>`).join('')}</div>` : '<p class="card mut">עוד לא רשמתם אירועים. רושמים חתונה, בר מצווה או יום הולדת, וקופיף מחשב כמה להכין.</p>'}
${p ? '<button class="btn wide" data-a="event" data-v="">אירוע חדש</button>' : ''}</div>`;
};
// ---- מעקב תשלומים ----
const upDown = (c) => (!c ? '' : Math.abs(c.diff) < 1 ? 'כמו ' + (c.year ? 'בשנה שעברה' : 'בפעם הקודמת') : `${nis(Math.abs(Math.round(c.diff)))} ${c.diff > 0 ? 'יותר' : 'פחות'} ${c.year ? 'מהשנה שעברה' : 'מהפעם הקודמת'}`);
const shortMonth = (d) => `${Number(d.slice(5, 7))}/${d.slice(2, 4)}`;
const shortDay = (d) => new Intl.DateTimeFormat('he', { day: 'numeric', month: 'long', ...(d.slice(0, 4) !== today().slice(0, 4) ? { year: 'numeric' } : {}) }).format(C.toDate(d));
const bigBills = () => D.fam.bills.filter((b) => b.freq > 1 && b.amount > 0), stateOfBill = (b) => { const log = C.payLog(b, D.txs); return { b, log, ...C.billState(b, log, today()) }; };
const CHECK = '<svg class="ck" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0f766e"/><path d="M6.8 12.4 L10.6 16 L17.4 8.6" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const billIcon = (b, n = 42) => { const k = payKind(b.name); return k[0] === '🛍️' ? disc(...(accIcons[b.group] || accIcons.home), n) : kindIcon(k, n); };
// שורה אחת לכל חשבון, אותה שורה בכל המסכים: רואים אם שולם, כמה ומתי, ולחיצה פותחת את כל התשלומים
function billRow({ b, log, st, last }) {
  const paid = st === 'paid', c = paid ? C.payCompare(log, log.findIndex((x) => x.id === last.id)) : null;
  const say = paid ? `שולם ב־${shortDay(last.d)}${last.n > 1 ? `, ${last.n} תשלומים` : ''}` : st === 'late' ? `היה צריך להגיע ב${monthName(b.due)}` : st === 'now' ? 'החודש' : st === 'wait' ? `יגיע ב${monthName(b.due)}` : 'צריך לבחור חודש';
  return `<div class="bill ${st}"><button class="bmain" data-a="paybill" data-v="${esc(b.id)}"><span class="bic">${billIcon(b)}${paid ? CHECK : ''}</span><span class="grow"><b>${esc(C.billName(D.fam, b))}</b><small class="say">${say}</small>${c ? `<small>${upDown(c)}</small>` : ''}</span><span class="num">${nis(paid ? last.a : b.amount)}${paid ? '' : '<small>בערך</small>'}</span></button>${(st === 'now' || st === 'late') && parent() ? `<button class="btn sm" data-a="pay" data-v="${esc(b.id)}" aria-label="שילמתי ${esc(b.name)}">שילמתי</button>` : ''}</div>`;
}
const groupsOf = () => { const all = bigBills().map(stateOfBill), by = (f) => (x, y) => (f(x) < f(y) ? -1 : 1); return { due: all.filter((x) => x.st === 'late' || x.st === 'now').sort(by((x) => x.b.due)), paid: all.filter((x) => x.st === 'paid').sort(by((x) => x.last.d + (x.last.ts || 0))).reverse(), later: all.filter((x) => x.st === 'wait' || x.st === 'none').sort(by((x) => (x.st === 'none' ? '9' : x.b.due))) }; };
// n שורות: קודם מה שמחכה, ואז מה ששולם לאחרונה
function billRows(n) {
  const g = groupsOf(), list = [...g.due.slice(0, n), ...g.paid.filter((x) => C.daysBetween(x.last.d, today()) < 45).slice(0, Math.max(1, n - g.due.length))]; for (const x of g.later) if (list.length < n && x.st === 'wait') list.push(x);
  return list.length ? `<div class="bills">${list.map(billRow).join('')}</div>${g.due.length > n ? `<p class="mut">ועוד ${g.due.length - n} שמחכים לתשלום</p>` : ''}` : '<p>אין חשבונות גדולים בקרוב</p>';
}
function datesCard() {
  const p = parent(), nodue = bigBills().filter((x) => !x.due), odd = bigBills().filter((x) => C.oddDue(x, today())); return `${nodue.length && p ? `<div class="card row" style="background:#fff"><div class="grow"><b>${nodue.length === 1 ? 'חשבון אחד' : nodue.length + ' חשבונות'} בלי חודש תשלום</b><p class="mut">${nodue.slice(0, 3).map((x) => esc(C.billName(D.fam, x))).join(', ')}${nodue.length > 3 ? ' ועוד' : ''}. בלי חודש, הם לא נספרים כאן.</p></div><button class="btn sm soft" data-a="nodue">לבחור</button></div>` : ''}${odd.length && p ? `<div class="card row" style="background:#fff"><div class="grow"><b>${odd.length === 1 ? 'מועד אחד נראה' : odd.length + ' מועדים נראים'} רחוק מדי</b><p class="mut">${odd.slice(0, 3).map((x) => `${esc(C.billName(D.fam, x))}: ${monthName(x.due)}`).join(', ')}${odd.length > 3 ? ' ועוד' : ''}</p></div><button class="btn sm soft" data-a="nodue">לתקן</button></div>` : ''}`;
}
// בשורת התקציב: שולם או עוד לא, בלי להיכנס לשום מקום
function payPill(b, ro) {
  const { st, last, log } = stateOfBill(b), l = log.at(-1), open = (k, t) => `<button class="pill ${k}" data-a="paybill" data-v="${esc(b.id)}">${t}</button>`;
  if (b.freq === 1) return last ? open('', `אחרון: ${nis(last.a)}, ${shortDay(last.d)}`) : ''; if (!b.amount) return '';
  if (st === 'paid') return open('ok', `${CHECK}שולם ${nis(last.a)} ב־${short(last.d)}`);
  return (ro ? '' : `<button class="pill do" data-a="pay" data-v="${esc(b.id)}" aria-label="שילמתי ${esc(b.name)}">שילמתי</button>`) + (l ? open('', `אחרון: ${nis(l.a)}`) : '');
}
const weekBills = () => { if (!parent() || !bigBills().length) return ''; const g = groupsOf(), due = g.due.slice(0, 2), last = g.paid[0], more = g.due.length - due.length;
  return `<div class="card full stack"><div class="row"><h2 class="grow">חשבונות</h2><button class="link" data-a="go" data-v="bills">${more > 0 ? `ועוד ${more}` : 'הכול'}</button></div>${due.length ? `<div class="bills">${due.map(billRow).join('')}</div>` : `<p>אין חשבון שמחכה לתשלום.${last ? ` האחרון: ${esc(C.billName(D.fam, last.b))}, ${nis(last.last.a)}.` : ''}</p>`}</div>`; };
// ---- תמונת החודש ----
// חסר כסף לחשבונות החודש. ההודעה תמיד באותו מקום: גדולה, ואחרי "לא עכשיו" שורה קטנה שנשארת עד שזה מסתדר
const gapNow = () => { if (!parent() || !C.monthly(D.fam).income) return null; const p = plan(1)[0]; return p.gap > 5 ? p : null; };
const tightCard = () => { const p = gapNow(); if (!p) return ''; const z = store('kofif.later'), small = z?.m === p.m && C.daysBetween(z.at, today()) < 7 && p.gap <= z.gap + 50, top = [...p.items].sort((a, b) => b.a - a.a)[0], n = nis(Math.ceil(p.gap));
  if (small) return `<button class="gapline" data-a="go" data-v="tidy"><i aria-hidden="true">!</i><span class="grow">ב${monthName(p.d)} חסרים <b>${n}</b> לחשבונות</span><span class="go">לטפל</span></button>`;
  return `<div class="card sun stack gapcard"><button class="row" style="width:100%;text-align:start" data-a="go" data-v="bills"><i aria-hidden="true">!</i><span class="grow"><b>ב${monthName(p.d)} חסרים ${n} לחשבונות</b><small style="display:block">${top ? `בעיקר ${esc(top.name)}, ${nis(top.a)}` : ''}</small></span></button><div class="row"><button class="btn sm grow" data-a="go" data-v="tidy">מאיפה נשלם?</button><button class="btn sm white" data-a="sqlater">לא עכשיו</button></div></div>`; };
const cutCard = (start) => { const c = C.cutOf(D.fam, start); return c ? `<div class="card sky"><b>החודש התקציב האישי קטן ב־${c}%</b><p class="mut">כך בחרתם, כדי לכסות את החשבונות הגדולים. בחודש הבא הוא חוזר לרגיל.</p></div>` : ''; };
// מאיפה משלמים כשחסר בקופה. בוחרים כרטיס אחד, ורואים את הפס מתמלא ומה ישתנה. מה שלא נבחר נשאר על הכסף שבבנק, כך שהסכום תמיד נסגר
const SQ = { free: ['#ffd34d', 'הכסף הפנוי'], saving: ['#5ccbae', 'החיסכון'], people: ['#b9a2f5', 'התקציב האישי'], bank: ['#ff9b85', 'הבנק'] };
function sqInfo() {
  const list = plan(12), x = list.find((y) => y.m === U.pm) || list[0], q = D.fam.squeeze?.[ym(today())] || {}, need = Math.ceil(x.gap), w = C.weeksLeft(D.fam, today()), now = x === list[0];
  const cap = { free: Math.max(0, Math.floor(C.alloc(D.fam).left) - (q.free || 0)), saving: Math.max(0, Math.round(D.fam.saving - list[0].cut) - (q.saving || 0)), people: Math.max(0, Math.round(w.people) - (q.people || 0)) };
  const free = Math.min(need, cap.free), mix = { free, saving: need - free, people: 0 }, pct = (n) => Math.min(100, Math.ceil(((n + (q.people || 0)) / (w.people || 1)) * 100));
  const opts = [];
  if (need - free <= cap.saving && need > free && free > 0) opts.push(['mix', '🧩', 'מהפנוי ומהחיסכון', `${nis(free)} שעוד לא חילקתם, ו־${nis(need - free)} מהחיסכון`, mix]); else if (free === need) opts.push(['mix', '🪙', 'מהכסף הפנוי', 'כסף שעוד לא חילקתם. שום דבר אחר לא משתנה', mix]);
  if (cap.saving >= need) opts.push(['saving', '🐷', 'מהחיסכון של החודש', `ייכנסו לחיסכון ${nis(cap.saving - need)} במקום ${nis(D.fam.saving)}`, { free: 0, saving: need, people: 0 }]);
  opts.push(['bank', '🏦', 'מכסף שכבר יש בבנק', 'התקציב והחיסכון לא משתנים', { free: 0, saving: 0, people: 0 }]);
  if (cap.people >= need && pct(need) <= 50) opts.push(['people', '🐵', 'מהתקציב האישי', `כל אחד ${pct(need)}% פחות, ${w.n} שבועות`, { free: 0, saving: 0, people: need }]);
  return { x, q, need, w, cap, opts, pct, now };
}
const sqNow = (I) => { const v = U.sq?.v || I.opts[0][4], f = Math.min(v.free, I.cap.free, I.need), a = Math.min(v.saving, I.cap.saving, I.need - f), p = Math.min(v.people, I.cap.people, I.need - f - a); return { free: f, saving: a, people: p, bank: I.need - f - a - p }; };
const sqBar = (I, v) => { const tot = I.need + I.x.pot + Math.max(0, I.x.due - I.need), pot = Math.max(0, tot - I.need), part = (n, c, t) => (n > 0.5 ? `<i style="width:${(n / tot) * 100}%;background:${c}" title="${t}"></i>` : ''); return `<div class="sqbar">${part(pot, '#8fc4f5', 'הקופה')}${Object.entries(SQ).map(([k, [c, t]]) => part(v[k], c, t)).join('')}</div><div class="sqkey">${pot > 0.5 ? `<span><i style="background:#8fc4f5"></i>הקופה ${nis(Math.round(pot))}</span>` : ''}${Object.entries(SQ).filter(([k]) => v[k] > 0.5).map(([k, [c, t]]) => `<span><i style="background:${c}"></i>${t} ${nis(Math.round(v[k]))}</span>`).join('')}</div>`; };
const sqSay = (I, v) => { const row = (e, t, d, same) => `<div class="item"><span style="font-size:22px">${e}</span><span class="grow">${t}</span><span class="num ${same ? 'mut' : ''}">${d}</span></div>`, left = I.cap.saving - v.saving;
  return (v.free ? row('🪙', 'מהכסף שעוד לא חולק', nis(v.free)) : '') + (v.saving ? row('🐷', 'החודש לחיסכון', `${nis(left)} <small style="display:inline">במקום ${nis(D.fam.saving)}</small>`) : '') + (v.people ? row('🐵', 'לכל אחד', `${I.pct(v.people)}% פחות, ${I.w.n} שבועות`) : '') + (v.bank > 0.5 ? row('🏦', 'יוצא מכסף שבבנק', nis(Math.round(v.bank))) : '') + `<p class="mut" style="padding:8px 0 4px">${v.people ? 'תקציב הבית לא משתנה.' : 'התקציב השבועי לא משתנה.'}</p>`; };
V.tidy = () => {
  const I = sqInfo(); if (!I.need) return V.bills(); const v = sqNow(I), on = U.sq ? U.sq.k : I.opts[0][0], sl = (k, t) => (I.cap[k] > 0 ? `<label class="sl"><span class="row"><span class="grow">${t}</span><b id="sv-${k}">${nis(v[k])}</b></span><input type="range" data-sq="${k}" min="0" max="${Math.min(I.need, I.cap[k])}" step="${I.need > 2000 ? 50 : 10}" value="${v[k]}" style="--c:${SQ[k][0]};--p:${I.cap[k] ? (v[k] / Math.min(I.need, I.cap[k])) * 100 : 0}%"></label>` : '');
  return `<div class="stack narrow">${head('מאיפה נשלם את זה?', `${I.now ? 'החשבונות הגדולים של ' + monthName(I.x.d) : 'מתכוננים ל' + monthName(I.x.d)}: ${nis(Math.round(I.x.due || I.x.big))}`)}
<div class="card stack"><div><p class="mut">בקופה אין מספיק. חסרים</p><b style="font-size:36px;line-height:1.1">${nis(I.need)}</b></div><div id="sqbar">${sqBar(I, v)}</div></div>
<div class="sqopts" role="group" aria-label="מאיפה הכסף">${I.opts.map(([k, e, t, d], n) => `<button class="sqopt" data-a="sqpick" data-v="${k}" aria-pressed="${on === k}"><span class="e" aria-hidden="true">${e}</span><span class="grow"><b>${t}</b><small>${d}</small></span>${n ? '' : '<span class="tag ok">מומלץ</span>'}</button>`).join('')}</div>
<details class="more" data-sqd ${on === 'own' ? 'open' : ''}><summary>לחלק אחרת</summary><div class="card stack">${sl('free', 'מהכסף הפנוי')}${sl('saving', 'מהחיסכון')}${sl('people', 'מהתקציב האישי')}<div id="sqsay">${sqSay(I, v)}</div></div></details>
<button class="btn" data-a="sqok">אישור</button><button class="btn soft" data-a="sqlater">לא לשנות כלום כרגע</button><p class="mut" style="text-align:center">קופיף רק רושם, ואפשר לבטל בכל רגע.</p></div>`;
};
document.addEventListener('input', (e) => { const k = e.target.dataset?.sq; if (!k) return; const I = sqInfo(), v = { ...sqNow(I), [k]: Number(e.target.value) }; if (Number(e.target.value) >= Number(e.target.max) - 50) v[k] = Math.min(I.need, I.cap[k]);
  let over = v.free + v.saving + v.people - I.need; for (const o of ['people', 'saving', 'free']) if (o !== k && over > 0) { const cut = Math.min(v[o], over); v[o] -= cut; over -= cut; }
  U.sq = { k: 'own', v }; const n = sqNow(I); $('#sqbar').innerHTML = sqBar(I, n); $('#sqsay').innerHTML = sqSay(I, n); for (const o of ['free', 'saving', 'people']) { const b = $('#sv-' + o), r = $(`[data-sq=${o}]`); if (b) b.textContent = nis(n[o]); if (r) { if (o !== k) r.value = n[o]; r.style.setProperty('--p', (n[o] / r.max) * 100 + '%'); } } document.querySelectorAll('.sqopt').forEach((b) => b.setAttribute('aria-pressed', 'false')); });
function sqSave() {
  const I = sqInfo(), { q, w } = I, v = sqNow(I), m = ym(today()), sum = Object.fromEntries(Object.keys(SQ).map((k) => [k, Math.round(((q[k] || 0) + v[k]) * 100) / 100]));
  S.patchFam({ squeeze: { ...(D.fam.squeeze || {}), [m]: { ...sum, pct: sum.people ? Math.min(100, Math.ceil((sum.people / w.people) * 100)) : 0, from: q.from || w.from || '' } } });
  S.putTx({ id: 'sq-' + m, kind: 'in', to: 'bills', amount: Object.values(sum).reduce((t, n) => t + n, 0), date: today(), text: 'השלמה לקופת החשבונות', cat: 'קופה', by: D.txs.find((t) => t.id === 'sq-' + m)?.by || myUid(), src: 'manual', ts: Date.now() }); U.sq = null; toast('מסודר, הכול מכוסה'); show('bills'); mark();
}
V.bills = () => {
  const list = plan(12), i = Math.max(0, list.findIndex((x) => x.m === U.pm)), x = list[i], p = parent(), max = Math.max(1, ...list.map((y) => y.big)), sq = D.fam.squeeze?.[ym(today())], now = i === 0, line = (t, n, k = '') => `<div class="item"><span class="grow">${t}</span><span class="num ${k}">${nis(Math.round(n))}</span></div>`;
  const g = groupsOf(), mine = g.paid.filter((y) => ym(y.last.d) === x.m), rest = [...g.later, ...g.paid.filter((y) => !mine.includes(y))], rows = (l) => `<div class="bills">${l.map(billRow).join('')}</div>`;
  if (!bigBills().length) return `<div class="stack narrow">${head('חשבונות')}<div class="card"><p>עוד אין חשבונות דו־חודשיים או שנתיים. מוסיפים אותם במסך התקציב.</p></div></div>`;
  const item = (y) => `<button class="item" data-a="paybill" data-v="${esc(y.billId)}">${kindIcon(payKind(y.name, '', 'bills'), 36)}<span class="grow">${esc(y.name)}<small>${y.inst ? `תשלום ${y.inst.i} מתוך ${y.inst.n}${y.st === 'paid' ? ', ירד' : ''}` : 'בערך'}</small></span><span class="num ${y.st === 'est' ? 'mut' : ''}">${nis(y.a)}</span></button>`, insts = x.items.filter((y) => y.inst && y.inst.i > 1);
  return `<div class="stack narrow">${head('חשבונות')}
<div class="card stack"><div class="mbars">${list.map((y, k) => { const h = Math.round((y.big / max) * 92), g = y.big ? Math.round((Math.min(y.gap, y.big) / max) * 92) : 0; return `<button data-a="pm" data-v="${y.m}" aria-pressed="${k === i}" aria-label="${monthName(y.d)}: ${Math.round(y.big)} שקל${y.gap > 5 ? `, חסרים ${Math.ceil(y.gap)}` : ''}"><span><i class="miss" style="height:${g}px"></i><i style="height:${Math.max(3, h - g)}px"></i></span><small>${Number(y.m.slice(5))}</small></button>`; }).join('')}</div><div class="row"><div class="grow"><p class="mut">${monthOf(x.d)}</p><b style="font-size:24px" class="${x.gap > 5 ? 'bad' : ''}">${x.gap > 5 ? `חסרים ${nis(Math.ceil(x.gap))}` : x.big ? 'הכול מכוסה' : 'אין חשבונות'}</b></div>${x.gap > 5 && p ? `<button class="btn sm" data-a="go" data-v="tidy">${now ? 'מאיפה נשלם?' : 'להתכונן'}</button>` : ''}</div>
<div class="duo"><p>${now ? 'יצא בפועל' : 'צפוי לצאת'}<b>${nis(Math.round(now ? x.out : x.due))}</b></p>${now && x.due > 0 ? `<p>עוד צפוי<b>${nis(Math.round(x.due))}</b></p>` : ''}<p>נשמר לבאים<b>${nis(Math.round(x.next))}</b></p></div></div>
${now && sq ? `<div class="card sky stack"><div class="row"><b class="grow">מאיפה הכסף ל${monthName(x.d)}</b>${p ? '<button class="link" data-a="unsq">ביטול</button>' : ''}</div><p>${[sq.free ? `${nis(sq.free)} מהכסף הפנוי` : '', sq.saving ? `${nis(sq.saving)} מהחיסכון` : '', sq.people ? `${nis(sq.people)} מהתקציב האישי (${sq.pct}% פחות)` : '', sq.bank ? `${nis(sq.bank)} מכסף שבבנק` : ''].filter(Boolean).join(', ')}</p></div>` : ''}

${now ? `${g.due.length ? rows(g.due) : ''}${insts.length ? `<div class="card" style="padding:6px 14px">${insts.map(item).join('')}</div>` : ''}${mine.length ? rows(mine) : ''}${p ? '<button class="btn soft" data-a="payany">שילמתי חשבון אחר</button>' : ''}${datesCard()}${rest.length ? `<details class="more"><summary>שאר החשבונות (${rest.length})</summary>${rows(rest)}</details>` : ''}` : x.items.length ? `<div class="card" style="padding:6px 14px">${x.items.map(item).join('')}</div>` : ''}
<details class="more"><summary>כל החודש, מההכנסה ועד מה שנשאר</summary><div class="card" style="padding:10px 14px">${line('נכנס', x.income)}${line('חשבונות חודשיים', x.fixed)}${line('חיסכון וקופות', Math.max(0, x.save - x.cut - (now && sq?.saving ? sq.saving : 0)))}${line('התקציב השבועי, לחודש', x.week - (now && sq?.people ? sq.people : 0))}${line('מופרש לחשבונות הגדולים', C.monthly(D.fam).sinking)}${line(x.free < 0 ? 'חסר' : 'נשאר פנוי', Math.abs(x.free) - (now && sq?.free ? sq.free : 0), x.free < 0 ? 'bad' : '')}</div></details></div>`;
};
V.month = () => V.bills(); // מי שנשאר על המסך הישן בזמן העדכון
// איך מתכוננים לחשבון: לשמור כל חודש, או לשלם כשמגיע
function prepCard(b, p) {
  const due = b.mode === 'due', per = Math.round(b.amount / b.freq), have = C.savedFor(D.fam, bal().bills, today())[b.id] || 0, opt = (v, t, d) => `<button class="way" data-a="way" data-v="${esc(b.id)}|${v}" aria-pressed="${due === (v === 'due')}" ${p ? '' : 'disabled'}><b>${t}</b><small>${d}</small></button>`;
  return `<details class="card fold" data-fold="prep" ${U.prep ? 'open' : ''}><summary><span class="grow">${due ? 'משלמים כשמגיע' : `שומרים ${nis(per)} בחודש לפעם הבאה`}</span><span class="go">שינוי</span></summary><div class="stack"><div class="grid2">${opt('save', 'שומרים כל חודש', `${nis(per)} בחודש, ואין הפתעה`)}${opt('due', 'משלמים כשמגיע', `0 ₪ עד אז, ואז ${nis(b.amount)} בבת אחת`)}</div>${due ? '' : `<div><div class="row"><span class="grow mut">נשמרו לפעם הבאה</span><b>${nis(Math.round(have))} מתוך ${nis(b.amount)}</b></div>${bar((have / b.amount) * 100, '#3fb496')}</div>`}</div></details>`;
}
V.paybill = () => {
  const b = D.fam.bills.find((x) => x.id === U.payb); if (!b) return V.bills(); const { log, st: s, last: real } = stateOfBill(b), pays = real ? D.txs.filter((t) => t.inst?.g === real.id).sort((x, y) => x.inst.i - y.inst.i) : [], off = real?.plan ? Math.round(real.a - real.plan) : 0, paidTx = real && D.txs.find((t) => t.id === real.id), can = paidTx && parent(), st = C.payStats(log, today()), p = parent(), last = log.slice(-7), max = Math.max(1, ...last.map((x) => x.a)), all = log.map((x, i) => ({ x, c: C.payCompare(log, i) })).reverse(), paid = s === 'paid', top = paid ? all.find((y) => y.x.id === real.id) : null;
  const want = !real ? st.avg : st.n > 1 && C.isEst(b) && b.freq < 12 ? st.avg : Math.round(real.a), next = b.due && !C.oddDue(b, today()) ? `הבא ב${monthName(b.due)}` : '';
  return `<div class="stack narrow">${head(esc(C.billName(D.fam, b)), C.FREQ[b.freq])}
${paid ? `<div class="card mint paidtop ${U.justPaid === real.id ? 'new' : ''}">${CHECK}<div class="grow"><p>שולם ב־${shortDay(real.d)}</p><b>${nis(real.a)}</b><p>${[paidTx?.from && paidTx.from !== 'pot' ? FROM[paidTx.from] : '', top.c ? upDown(top.c) : '', next].filter(Boolean).join('. ')}</p></div>${can ? `<button class="btn white sm" data-a="edit" data-v="${esc(real.id)}">תיקון או מחיקה</button>` : ''}</div>${pays.length ? `<div class="card stack"><div class="row"><b class="grow">${pays.length} תשלומים</b><span class="mut">ירדו ${pays.filter((t) => t.date <= today()).length} מתוך ${pays.length}</span></div><div class="insts">${pays.map((t) => `<span class="${t.date <= today() ? 'on' : ''}"><b>${fmt.format(Math.round(t.amount))}</b><small>${shortMonth(t.date)}</small></span>`).join('')}</div><p class="mut">כל תשלום יורד בחודש שלו.</p></div>` : ''}${Math.abs(off) >= 1 && b.freq > 1 && (paidTx?.from || 'pot') === 'pot' ? `<div class="card row"><div class="grow"><b>${nis(Math.abs(off))} ${off > 0 ? 'יותר' : 'פחות'} מהמתוכנן</b><p class="mut">${off > 0 ? 'ההפרש יורד מקופת החשבונות, לא מהתקציב השבועי.' : 'ההפרש נשאר בקופת החשבונות, לחשבונות הבאים.'}</p></div></div>` : ''}` : b.freq > 1 ? `<div class="card sun paidtop"><div class="grow"><p>${s === 'late' ? `היה צריך להגיע ב${monthName(b.due)}` : s === 'now' ? 'מחכה לתשלום, החודש' : next || 'עוד לא נבחר חודש'}</p><b>בערך ${nis(b.amount)}</b></div></div>` : ''}
${p ? (paid ? '' : `<button class="btn" data-a="pay" data-v="${esc(b.id)}">שילמתי</button>`) : ''}
${b.freq > 1 && b.amount > 0 ? prepCard(b, p) : ''}
<div class="card stack"><h2>השוואה</h2>${last.length > 1 ? `<div class="pbars" role="img" aria-label="התשלומים האחרונים: ${last.map((x) => `${monthName(x.d)} ${Math.round(x.a)} שקל`).join(', ')}">${last.map((x, i) => `<div><b>${fmt.format(Math.round(x.a))}</b><i class="${i === last.length - 1 ? 'on' : ''}" style="height:${Math.max(4, Math.round((x.a / max) * 96))}px"></i><small>${shortMonth(x.d)}</small></div>`).join('')}</div><div class="row"><p class="grow mut">ב־12 החודשים האחרונים<br><b style="color:var(--ink);font-size:18px">${nis(st.year)}</b></p><p class="grow mut">ממוצע לתשלום<br><b style="color:var(--ink);font-size:18px">${nis(st.avg)}</b></p></div>` : `<p class="mut">${log.length ? 'מהתשלום השני יופיע כאן גרף.' : 'עוד אין תשלומים.'} יש לכם חשבונות ישנים? מוסיפים אותם וההשוואה מופיעה מיד.</p>`}${p ? `<button class="btn soft sm" data-a="oldpay" data-v="${esc(b.id)}">הוספת חשבון ישן</button>${paid ? `<button class="link" style="text-align:center" data-a="pay" data-v="${esc(b.id)}">הגיע חשבון נוסף</button>` : ''}` : ''}</div>
${p && log.length && want && Math.abs(want - b.amount) > b.amount * 0.03 ? `<div class="card sun row"><div class="grow"><b>בתקציב רשומים ${nis(b.amount)}</b><p>בפועל ${want === st.avg && st.n > 1 ? 'הממוצע הוא' : 'שילמתם'} ${nis(want)}</p></div><button class="btn sm" data-a="setbill" data-v="${esc(b.id)}|${want}">לעדכן</button></div>` : ''}
${log.length > 1 || (log.length && !paid) ? `<div class="card" style="padding:10px 14px"><h2>כל התשלומים</h2>${all.map(({ x, c }) => { const t = !x.past && p && D.txs.some((y) => y.id === x.id), body = `<span class="grow">${x.past ? monthOf(x.d) : shortDay(x.d)}<small>${[x.n > 1 ? x.n + ' תשלומים' : '', upDown(c)].filter(Boolean).join(', ')}</small></span><span class="num">${nis(x.a)}</span>${t ? '<span class="pen" aria-label="תיקון או מחיקה">' + ico('M4 20 L5 15.5 L16 4.5 L19.5 8 L8.5 19 Z', 19) + '</span>' : ''}`; return t ? `<button class="item" data-a="edit" data-v="${esc(x.id)}">${body}</button>` : `<div class="item">${body}${x.past && p ? `<button class="x" style="width:36px;min-height:44px" data-a="rmpast" data-v="${esc(b.id)}|${esc(x.id)}" aria-label="מחיקת ${monthOf(x.d)}">×</button>` : ''}</div>`; }).join('')}</div>` : ''}</div>`;
};

V.fix = () => {
  const f = D.fam, b = bal(), p = parent(), cap = f.fixCap || 0, n = cap ? C.monthsToFull(b.fix, cap, f.potM.fix) : null, full = n === 0;
  return `<div class="stack narrow">${head('תיקונים ובלאי')}${jarTop('fix', 'var(--mint)', 'יש בקופה', 'כרית ביטחון למקרר, למזגן ולאינסטלטור', b.fix)}
${cap ? `<div class="card stack"><div class="row"><b class="grow">${full ? 'הקופה מלאה' : 'כמה כבר נצבר'}</b><b>${Math.max(0, Math.min(100, Math.floor((b.fix / cap) * 100)))}%</b></div>${bar((b.fix / cap) * 100, '#3fb496')}<p class="mut">${full ? `מההפקדה הבאה, ${nis(f.potM.fix)} בחודש עוברים ליעדי המשפחה. אחרי תיקון הקופה תתמלא שוב לבד.` : n ? `בקצב הזה היא תתמלא ב${monthName(C.addMonths(today().slice(0, 8) + '01', n))}. אחר כך ההפרשה תעבור ליעדי המשפחה.` : 'קובעים כמה להפריש בחודש, והיא תתחיל להתמלא.'}</p></div>` : ''}
<fieldset ${p ? '' : 'disabled'} class="card" style="border:0;margin:0"><div class="brow"><span class="grow">מפרישים בחודש</span>${amt('potM.fix', f.potM.fix, 'מפרישים לתיקונים בחודש')}</div><div class="brow"><span class="grow">עד כמה למלא?<small class="mut" style="display:block">ריק: בלי תקרה</small></span>${amt('fixCap', cap, 'תקרה לקופת התיקונים')}</div>${!cap && p ? `<div class="chips" style="padding:8px 0">${[3000, 5000, 10000].map((x) => `<button class="chip" data-a="fixcap" data-v="${x}">${nis(x)}</button>`).join('')}</div>` : ''}</fieldset>
${full ? '' : jarAvg('fix', 'תיקונים')}</div>`;
};
// אירוע שעבר: חד־פעמי נסגר, שנתי עובר לשנה הבאה
const evDone = (id) => S.patchFam({ events: D.fam.events.map((e) => (e.id !== id ? e : e.yearly ? { ...e, due: C.addMonths(e.due, 12) } : { ...e, done: true })) });
function linkEvent(t) { const e = D.fam.events?.find((x) => x.id === t); return e ? { evId: e.id, evDue: e.due } : {}; }
function editEvent(id) {
  const e = D.fam.events?.find((x) => x.id === id), m0 = today().slice(0, 8) + '01', months = [...(e && e.due < m0 ? [e.due] : []), ...Array.from({ length: 24 }, (_, n) => C.addMonths(m0, n))];
  dialog(`<h2>${e ? 'עריכת אירוע' : 'אירוע חדש'}</h2><label><span>מה האירוע?</span><input name="name" maxlength="40" autocomplete="off" value="${esc(e?.name || '')}" placeholder="החתונה של דנה"></label><label><span>מתי?</span><select name="due">${months.map((d) => `<option value="${d}" ${e?.due === d ? 'selected' : ''}>${monthOf(d)}</option>`).join('')}</select></label><label><span>כמה זה יעלה, בערך?</span><input name="amount" inputmode="decimal" autocomplete="off" value="${e?.amount || ''}" placeholder="0"></label><label class="row" style="gap:10px"><input type="checkbox" name="yearly" ${e?.yearly ? 'checked' : ''} style="width:24px;height:24px"><span class="grow">חוזר כל שנה, כמו יום הולדת</span></label><div class="row"><button class="btn grow" value="save">שמירה</button>${e ? '<button class="btn danger" value="del">מחיקה</button>' : ''}</div><button class="link" value="no" style="text-align:center">סגירה</button>`, (f, v) => {
    const all = D.fam.events || []; if (v === 'del') { S.patchFam({ events: all.filter((x) => x.id !== id) }); return void toast('נמחק'); }
    const n = { id: e?.id || C.uid(), name: f.get('name').trim(), due: f.get('due'), amount: toNum(f.get('amount')), yearly: !!f.get('yearly') }; if (!n.name || !n.amount) { toast(n.name ? 'חסר סכום' : 'חסר שם'); return false; } S.patchFam({ events: e ? all.map((x) => (x.id === id ? n : x)) : [...all, n] }); toast('נשמר');
  });
}
// הקופה לא הספיקה: מכסים מקופה אחרת, או משאירים וההפקדות הבאות מחזירות
function coverPot(k, want) {
  const b = bal(), need = want || Math.ceil(-b[k]), other = k === 'ev' ? 'fix' : 'ev', dep = D.fam.potM[k]; if (!(need > 0) || $('#dlg').open) return; const src = [other, 'fund'].filter((x) => b[x] >= 1).map((x) => [x, Math.min(need, Math.floor(b[x]))]), n = dep > 0 ? Math.ceil(need / dep) : 0;
  dialog(`<h2>חסרים ${nis(need)} ב${POT[k]}</h2><p>מאיפה מביאים את הכסף?</p>${src.map(([x, a]) => `<button class="btn soft opt" value="from:${x}:${a}"><span class="grow">${POT[x]}<small style="display:block">יש בה ${nis(b[x])}</small></span><b>${nis(a)}</b></button>`).join('')}${want ? '' : `<button class="btn soft opt" value="wait"><span class="grow">מההפקדות הבאות<small style="display:block">${n ? (n === 1 ? 'יוחזר בהפקדה הבאה' : `יוחזר בעוד ${n} חודשים`) : 'קודם צריך לקבוע הפרשה חודשית'}</small></span></button>`}<button class="link" value="no" style="text-align:center">אחר כך</button>`, (f, v) => {
    if (v === 'wait') return void toast('ההפקדות הבאות יכסו'); const [, from, a] = v.split(':'); S.putTx({ id: C.uid(), kind: 'move', from, to: k, amount: Number(a), date: today(), text: `כיסוי ל${POT[k]}`, cat: 'העברה', by: myUid(), src: 'manual', ts: Date.now() }); toast('הקופה כוסתה');
  });
}
// אחרי הוצאה מהקופות האלה: אם יש אירוע קרוב שואלים אם זה הוא, ואם הקופה במינוס שואלים מאיפה לכסות
function afterPot(t) {
  if (!['ev', 'fix'].includes(t.to) || !parent() || $('#dlg').open) return; const done = () => bal()[t.to] < -0.5 && coverPot(t.to), near = t.to === 'ev' && !t.evId ? C.eventsOf(D.fam).filter((e) => e.due <= C.addMonths(today().slice(0, 8) + '01', 1)).slice(0, 4) : []; if (!near.length) return done();
  dialog(`<h2>${nis(t.amount)}, על איזה אירוע?</h2>${near.map((e) => `<button class="btn soft opt" value="e:${esc(e.id)}"><span class="grow">${esc(e.name)}<small style="display:block">${evDue(e.due)}</small></span><b>${nis(e.amount)}</b></button>`).join('')}<button class="link" value="none" style="text-align:center">על משהו אחר</button>`, (f, v) => { if (v !== 'none') { const id = v.slice(2), x = D.txs.find((y) => y.id === t.id); if (x) S.putTx({ ...x, ...linkEvent(id) }); evDone(id); toast('האירוע סומן כשולם'); } setTimeout(done, 250); });
}
// איך מדברים על כל סוג של יעד
const KINDS = {
  buy: { t: 'קנייה', btn: 'קנינו', ask: 'כמה זה עלה בפועל?', all: 'קנינו, היעד הושג', part: 'זו רק מקדמה', yay: 'תתחדשו!', paid: 'שולמה מקדמה של' },
  trip: { t: 'חופשה או טיול', btn: 'הזמנו', ask: 'כמה שילמתם?', all: 'הכול שולם', part: 'שילמנו חלק, נשאר עוד', yay: 'תיהנו!', paid: 'כבר שולמו' },
  debt: { t: 'כיסוי מינוס או חוב', btn: 'כיסינו', ask: 'כמה כיסיתם?', all: 'הכול כוסה', part: 'כיסינו חלק, ממשיכים', yay: 'כל הכבוד!', paid: 'כבר כוסו' },
  pay: { t: 'אירוע, קורס או טיפול', btn: 'שילמנו', ask: 'כמה שילמתם?', all: 'הכול שולם', part: 'שילמנו חלק, נשאר עוד', yay: 'איזה יופי!', paid: 'כבר שולמו' },
  keep: { t: 'כסף בצד', btn: 'השתמשנו', ask: 'בכמה השתמשתם?', all: 'היעד הסתיים', part: 'ממשיכים לחסוך', yay: 'עודכן', paid: '' }
};
const kind = (g) => KINDS[g.kind] || KINDS[kindOf(g.name)];
let pics = false; // המילון נטען ברקע, ואז מציירים שוב
V.goalsPart = (b) => {
  if (!pics && D.fam.goals.length) { pics = true; loadPictures().then((ok) => ok && U.screen === 'pots' && later()); }
  const who = member(U.pot) ? U.pot : null, key = C.fundKey(who), v = C.goalView(D.fam, b, who, today()), avg = C.average(D.weeks, 8, who), p = mayOwn(who), money = p && parent(), give = who ? member(who).give || 0 : 0, givers = D.fam.people.filter((x) => x.give > 0), many = v.items.length > 1;
  const tab = (id, n, sum) => `<button class="who" data-a="gtab" data-v="${esc(id)}" aria-pressed="${(who || 'fund') === id}">${face(id === 'fund' ? 'home' : id, 36)}<span>${n}</span><small class="${sum < 0 ? 'bad' : ''}">${nis(Math.round(sum))}</small></button>`;
  return `<h2 class="head" id="goals">היעדים שלנו</h2><div class="whos onbg2" role="group" aria-label="של מי היעדים">${tab('fund', 'המשפחה', b.fund)}${D.fam.people.map((x) => tab(x.id, esc(x.name), b['fund:' + x.id] || 0)).join('')}</div>
<div class="card sun row"><div class="grow"><p style="font-size:17px">${who ? `היעדים של ${esc(member(who).name)}` : 'היעדים של המשפחה'}</p><div class="big ${v.fund < 0 ? 'bad' : ''}" style="font-size:40px">${nis(v.fund)}</div><p>${who ? 'מה שנשאר מהתקציב האישי בכל שבוע' : `מה שנשאר מתקציב הבית${givers.length ? `, וחלק ממה שחוסכים ${givers.map((x) => `${esc(x.name)} (${x.give}%)`).join(', ')}` : ''}`}</p></div><img src="brand/mark.svg" width="88" height="88" alt=""></div>
${v.free >= 1 && v.items.some((x) => !x.full) ? `<div class="card row"><div class="grow"><b>${nis(v.free)} עוד לא שויכו ליעד</b></div>${money ? '<button class="btn sm soft" data-a="allot">לחלק עכשיו</button>' : ''}</div>` : ''}
${v.items.map((x, i) => { const { g, have } = x, paid = g.paid || 0, pc = Math.min(100, Math.floor(((have + paid) / (g.target + paid)) * 100)); return `<div class="card goal">${scene(g.name, g.pic)}<div><div class="row"><h2 class="grow">${esc(g.name)}</h2><b>${nis(Math.round(have + paid))} מתוך ${nis(g.target + paid)}</b></div><div style="margin:8px 0">${bar(pc, i % 2 ? '#b9a2f5' : '#7db8ff')}</div><div class="row" style="align-items:flex-start"><span class="grow mut">${goalNote(x, avg)}${paid ? `<br>${kind(g).paid} ${nis(paid)}` : ''}</span>${many ? `<b style="white-space:nowrap">${x.full ? '' : x.pct + '% מהחיסכון'}</b>` : ''}</div>${p ? `<div class="row" style="margin-top:8px">${money ? `<button class="btn sm ${x.full ? '' : 'soft'} grow" data-a="bought" data-v="${esc(g.id)}">${kind(g).btn}</button>` : ''}<button class="btn sm soft" data-a="goal" data-v="${esc(g.id)}">עריכה</button></div>` : ''}</div></div>`; }).join('')}
${p ? `<div class="row"><button class="btn soft grow" data-a="goal" data-v="">על מה ${v.items.length ? 'עוד ' : ''}חולמים?</button>${money ? `<button class="btn soft" data-a="pot" data-v="${esc(key)}">עדכון קופה</button>` : ''}</div>` : who && canAdd() ? `<p class="head">רק ${esc(member(who).name)} משנה את היעדים האלה.</p>` : ''}
${money && (many || who) ? `<details class="more" data-adv ${U.adv ? 'open' : ''}><summary>עוד אפשרויות</summary><div class="stack">${many ? `<div class="card row"><div class="grow"><b>חלוקה בין היעדים</b><p class="mut">${v.manual ? 'לפי מה שקבעתם' : 'אוטומטית, לפי תאריך וסכום'}</p></div>${p ? '<button class="btn sm" data-a="gsplit">לקבוע</button>' : ''}</div>` : ''}
${who ? `<div class="card stack"><div><b>כמה מזה הולך למשפחה?</b><p class="mut">מכל 100 ₪ שנשארו בסוף השבוע: ${100 - give} ל${esc(member(who).name)}, ${give} למשפחה</p></div>${p ? `<input type="range" class="rng" min="0" max="100" step="5" value="${give}" data-share aria-label="אחוז למשפחה">` : ''}</div>${p && v.fund > 0 ? `<button class="link" style="text-align:center" data-a="give" data-v="${esc(who)}">העברה חד־פעמית ליעדי המשפחה</button>` : ''}` : ''}</div></details>` : ''}`;
};
// מה מצב היעד: מתי יגיע בקצב הנוכחי, ואם זה מספיק לתאריך שנבחר
const monthOf = (d) => new Intl.DateTimeFormat('he', { month: 'long', year: 'numeric' }).format(C.toDate(d));
function goalNote({ g, have, pct, full }, avg) {
  if (full) return 'הגענו!'; const need = Math.ceil(C.needOf(g, have, today())), per = (avg * pct) / 100, eta = per > 0 ? C.addDays(today(), Math.min(5200, Math.ceil((g.target - have) / per) * 7)) : null, due = g.due ? `עד ${monthOf(g.due)}. ` : 'לטווח רחוק. ';
  if (!pct) return due + 'מחכה לתורו'; if (!eta) return g.due ? `${due}צריך כ־${nis(need)} בשבוע` : due;
  return g.due ? (eta <= C.addMonths(g.due, 1) ? `${due}בקצב הזה תגיעו בזמן` : `${due}בקצב הזה תגיעו ב${monthOf(eta)}. כדי להספיק צריך כ־${nis(need)} בשבוע`) : `${due}בקצב הזה תגיעו ב${monthOf(eta)}`;
}
// כל יעד עם סליידר. סך הכול תמיד 100
function splitGoals() {
  const who = member(U.pot) ? U.pot : null, v = C.goalView(D.fam, bal(), who, today()), items = v.items.filter((x) => !x.full), avg = C.average(D.weeks, 8, who); if (items.length < 2) return toast('צריך לפחות שני יעדים פתוחים');
  let pct = items.length === v.items.length ? items.map((x) => x.pct) : C.setPct(items.map((x) => x.pct), 0, Math.round((items[0].pct * 100) / (items.reduce((t, x) => t + x.pct, 0) || 1))), auto = !v.manual;
  const near = items.map((x, i) => [x.g.due || '9999', i]).sort()[0][1];
  dialog(`<h2>כמה הולך לכל יעד?</h2><div class="chips"><button type="button" class="chip" data-p="auto">חכם, לפי תאריך</button><button type="button" class="chip" data-p="near">קודם ${esc(items[near].g.name)}</button><button type="button" class="chip" data-p="even">שווה</button></div>${items.map((x, i) => `<div><div class="row"><b class="grow">${esc(x.g.name)}</b><b data-n="${i}"></b></div><input type="range" class="rng" min="0" max="100" step="5" data-i="${i}" aria-label="אחוז ל${esc(x.g.name)}"><p class="mut" data-t="${i}"></p></div>`).join('')}${items.some((x) => x.have > 0) ? '<label class="row"><input type="checkbox" name="all" style="width:22px;min-height:22px;flex:none"> <span class="grow" style="margin:0">לחלק ככה גם את מה שכבר נצבר</span></label>' : ''}<div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => {
    const by = Object.fromEntries(items.map((x, i) => [x.g.id, pct[i]])), goals = D.fam.goals.map((g) => (v.items.some((x) => x.g.id === g.id) ? { ...g, pct: auto ? null : by[g.id] ?? 0 } : g)); S.patchFam({ goals });
    if (f.get('all')) { const b = bal(), fam = { ...D.fam, goals }, zero = { ...b }; for (const x of items) zero['goal:' + x.g.id] = 0; const al = C.allot(fam, zero, who, today()), d = {}; for (const x of items) { const n = Math.round(((al[x.g.id] || 0) - (b['goal:' + x.g.id] || 0)) * 100) / 100; if (n) d[x.g.id] = n; } putAl(who, d); }
    toast(auto ? 'החלוקה תתעדכן לבד לפי התאריכים' : 'החלוקה נשמרה');
  });
  const box = $('#dlg'), show = () => items.forEach((x, i) => { box.querySelector(`[data-n="${i}"]`).textContent = pct[i] + '%'; box.querySelector(`[data-i="${i}"]`).value = pct[i]; box.querySelector(`[data-t="${i}"]`).textContent = goalNote({ ...x, pct: pct[i] }, avg); }), mark = (k) => box.querySelectorAll('[data-p]').forEach((c) => c.setAttribute('aria-pressed', c.dataset.p === k));
  box.querySelectorAll('[data-i]').forEach((el) => { el.oninput = () => { pct = C.setPct(pct, Number(el.dataset.i), Number(el.value)); auto = false; show(); mark(''); }; });
  box.querySelectorAll('[data-p]').forEach((c) => { c.onclick = () => { const k = c.dataset.p; auto = k === 'auto'; pct = auto ? C.suggest(items, today()) : k === 'near' ? items.map((_, i) => (i === near ? 100 : 0)) : C.setPct(items.map(() => 1), 0, Math.round(100 / items.length)); show(); mark(k); }; });
  show(); mark(auto ? 'auto' : '');
}
// רישום שיוך של כסף ליעדים, בלי לשנות את היתרה של הקופה
function putAl(who, al) { const n = Object.values(al).reduce((t, x) => t + Math.abs(x), 0); if (n) S.putTx({ id: C.uid(), kind: 'al', to: C.fundKey(who), amount: Math.max(0.01, Math.round(n * 100) / 100), al, date: today(), text: 'חלוקה בין יעדים', cat: 'חלוקה', by: myUid(), src: 'manual', ts: Date.now() }); }
// כסף שנכנס לקופת יעדים מתחלק מיד לפי החלוקה
const withAl = (t) => { const k = t.to, who = k.startsWith('fund:') ? k.slice(5) : null; if (!k.startsWith('fund') || (t.kind !== 'in' && t.kind !== 'move')) return t; const b = bal(); b[k] = (b[k] || 0) + t.amount; return { ...t, al: C.allot(D.fam, b, who, today()) }; };

// מי שחרג נשאל מאיפה להשלים: יעד מסוים שלו, כסף שלו שעוד לא שויך, או התקציב שלו בשבוע הבא
function gaps(start) {
  const w = C.weekView(D.fam, D.txs, D.weeks, start, today()), b = bal(), by = D.fam.cover?.start === start ? D.fam.cover.by || {} : {}, take = {}, al = {};
  const list = w.rows.filter((r) => r.left < 0).map((r) => {
    const who = r.id === 'home' ? null : r.id, over = Math.round(-r.left * 100) / 100, v = C.goalView(D.fam, b, who, today()), src = [...v.items.filter((x) => x.have >= 1).map((x) => ({ k: x.g.id, n: x.g.name, have: x.have })), ...(v.free >= 1 ? [{ k: 'free', n: 'כסף שעוד לא שויך ליעד', have: v.free }] : [])];
    const pick = by[r.id] === 'next' || !src.length ? 'next' : src.some((x) => x.k === by[r.id]) ? by[r.id] : null, from = src.find((x) => x.k === pick), t = from ? Math.min(over, from.have) : 0; take[r.id] = t; if (from && from.k !== 'free' && t) al[from.k] = -t;
    return { r, over, src, pick, t };
  });
  return { w, list, al, c: C.closing(w, take), ready: list.every((x) => x.pick) };
}
// שלוש שורות על השבוע, מהנתונים בלבד
function recapOf(start, w) {
  const x = C.recap(D.fam, D.txs, D.weeks, start, today()), out = [`הוצאתם ${nis(Math.round(w.spent))} מתוך ${nis(Math.round(w.budget))}${x.diff === null ? '' : Math.abs(x.diff) < 10 ? ', כמו בשבוע שעבר' : `, ${nis(Math.round(Math.abs(x.diff)))} ${x.diff < 0 ? 'פחות' : 'יותר'} מהשבוע שעבר`}`];
  if (x.top) out.push(`הכי הרבה הלך על ${esc(x.top.to.startsWith('person:') ? 'ההוצאות האישיות של ' + destName(x.top.to) : destName(x.top.to))}: ${nis(Math.round(x.top.sum))}`);
  out.push(x.over.length ? `חריגה: ${x.over.map((r) => `${esc(r.name)} ב־${nis(Math.round(-r.left))}`).join(', ')}` : x.streak > 1 ? `${x.streak} שבועות ברצף בלי אף חריגה. כל הכבוד!` : 'אף אחד לא חרג. כל הכבוד!'); return out;
}
// ---- בונים קוף ----
function drawFig() {
  const { a, id } = U.av, col = COLS[a.c] || look(id)[1], top = $('#dlg').scrollTop, at = $('#dlg form').scrollTop, chips = (k, l) => `<div class="chips">${l.map((n, i) => `<button type="button" class="chip" data-a="av" data-v="${k}:${i}" aria-pressed="${a[k] === i}">${n}</button>`).join('')}</div>`;
  $('#apebuild').innerHTML = `<div class="apetop"><div class="apeshow" style="background:${col}3d">${fig(a, col, 5, 7, 'ok', 7)}</div></div>
<b>מי אני?</b><div class="whos">${FSHAPES.map((n, i) => `<button type="button" class="who" data-a="av" data-v="s:${i}" aria-pressed="${a.s === i}">${figHead({ ...a, s: i, g: 0 }, col)}<span>${n}</span></button>`).join('')}</div>
<b>צבע</b><div class="sws">${COLS.map((c, i) => `<button type="button" class="sw" data-a="av" data-v="c:${i}" aria-pressed="${(a.c ?? COLS.indexOf(col)) === i}" style="background:${c}" aria-label="צבע ${i + 1}"></button>`).join('')}</div>
<b>מה סופרים?</b><div class="whos">${TREATS.map((n, i) => `<button type="button" class="who" data-a="av" data-v="k:${i}" aria-pressed="${a.k === i}">${treatIcon(i)}<span>${n}</span></button>`).join('')}</div>
<b>אביזר</b>${chips('g', FGEAR.map((x) => x[0]))}
<b>תנועה</b>${chips('m', FMOVES)}`; $('#dlg form').scrollTop = at; $('#dlg').scrollTop = top;
}
function drawApe() {
  if (looks() !== 'apes') return drawFig();
  const { a, id } = U.av, col = COLS[a.c] || look(id)[1], sw = (k, list, now, draw) => `<div class="${k === 'f' || k === 'c' ? 'sws' : 'chips'}">${list.map((x, i) => `<button type="button" class="${k === 'f' || k === 'c' ? 'sw' : 'chip'}" data-a="av" data-v="${k}:${i}" aria-pressed="${now === i}" ${draw(x, i)}</button>`).join('')}</div>`;
  const at = $('#dlg form').scrollTop, top = $('#dlg').scrollTop;
  $('#apebuild').innerHTML = `<div class="apetop"><div class="apeshow" style="background:${col}3d">${ape(a, col, 1, 1, 'ok', 0)}</div></div>
<b>מי אני?</b><div class="whos">${WHO.map((n, i) => `<button type="button" class="who" data-a="av" data-v="t:${i}" aria-pressed="${a.t === i}">${apeHead({ ...a, t: i, g: 11 }, col, 1, 1, 'ok')}<span>${n}</span></button>`).join('')}</div>
<b>צבע הפרווה</b>${sw('f', FURS, a.f, ([n, c]) => `style="background:${c}" aria-label="${n}">`)}
<b>צבע הבגדים</b>${sw('c', COLS, a.c ?? COLS.indexOf(col), (c, i) => `style="background:${c}" aria-label="צבע ${i + 1}">`)}
<b>אביזר</b>${sw('g', GEAR, a.g, (n) => `>${n}`)}
<b>תנועה</b>${sw('m', MOVES, a.m, (n) => `>${n}`)}`; $('#dlg form').scrollTop = at; $('#dlg').scrollTop = top;
}
function buildApe(id) {
  const apes = looks() === 'apes', thing = apes ? 'הקוף' : 'הדמות'; if (!mayOwn(id)) return toast(`כל אחד בוחר את ${thing} שלו`); U.av = { id, a: { ...(apes ? apeKind(id) : figKind(id)) } };
  dialog(`<h2>${thing} של ${esc(member(id).name)}</h2><div id="apebuild" class="stack"></div><div class="row stick"><button class="btn grow" value="save">${apes ? 'זה הקוף שלי' : 'זו הדמות שלי'}</button><button class="btn soft" value="no">ביטול</button></div>`, () => { const was = D.fam.av?.[id] || {}; S.patchFam({ av: { ...(D.fam.av || {}), [id]: apes ? { ...was, ...U.av.a } : { ...was, fig: U.av.a } } }); toast(apes ? 'הקוף עודכן' : 'הדמות עודכנה'); }); drawApe();
}
// הקוף חוגג: שבוע בלי חריגה, או יעד שהושג
const PARTY = ['#ff9b85', '#ffd34d', '#5ccbae', '#b9a2f5', '#7db8ff'];
function party(title, text) {
  if ($('#dlg').open) return;
  dialog(`<div class="party"><div class="conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="right:${(i * 37) % 100}%;background:${PARTY[i % 5]};animation-delay:${((i * 53) % 90) / 100}s;--t:${(i * 47) % 360}deg"></i>`).join('')}</div><div class="jump">${looks() === 'apes' || !member(D.me) ? ape(7, '#5ccbae', 1, 1, 'ok', 0) : fig({ ...figKind(D.me), g: 7 }, look(D.me)[1], 1, 1, 'ok', 0)}</div><h2>${title}</h2><p>${text}</p></div><button class="btn" value="no">יש!</button>`, () => {});
}
V.close = () => {
  const start = U.closing, { w, list, c, ready } = gaps(start), b = bal(), p = parent();
  const opt = (id, k, on, t, d) => `<button class="opt" data-a="cover" data-v="${esc(id)}|${esc(k)}" aria-pressed="${on}"><i></i><span><b>${t}</b><small>${d}</small></span></button>`;
  const ask = ({ r, over, src, pick }) => { const nxt = (r.id === 'home' ? D.fam.shared.reduce((t, x) => t + x.amount, 0) : member(r.id).amount), after = (n) => `בשבוע הבא ${r.id === 'home' ? 'לבית' : 'ל' + esc(r.name)}: ${nis(nxt - n)} במקום ${nis(nxt)}`;
    return `<div class="stack gap"><div class="row head">${face(r.id, 44, 'sad')}<h2 class="grow">${r.id === 'home' ? 'הבית חרג' : esc(r.name) + ', חריגה'} של ${nis(over)}<span class="mut" style="display:block;font-weight:400">${src.length ? 'מאיפה להשלים?' : 'עוד אין כסף ביעדים, אז זה יורד מהשבוע הבא'}</span></h2></div>${src.map((x) => opt(r.id, x.k, pick === x.k, x.k === 'free' ? x.n : `מהיעד ${esc(x.n)}`, x.have >= over ? `יש בו ${nis(x.have)}, יישארו ${nis(x.have - over)}` : `יש בו רק ${nis(x.have)}. את השאר, ${nis(over - x.have)}, נוריד מהשבוע הבא`)).join('')}${opt(r.id, 'next', pick === 'next', 'מהתקציב של השבוע הבא', after(over))}</div>`; };
  return `<div class="stack narrow">${head('איך היה השבוע?', `${short(w.start)} עד ${short(w.end)}`)}<div class="card">${w.rows.map((r) => `<div class="item" style="min-height:58px">${face(r.id, 40, r.left < 0 ? 'sad' : 'happy')}<span class="grow">${esc(r.name)}<small>${nis(r.spent)} מתוך ${nis(r.budget)}</small></span><span class="num ${r.left < 0 ? 'bad' : ''}">${r.left < 0 ? 'חריגה' : 'נשארו'} ${nis(Math.abs(r.left))}</span></div>`).join('')}</div>
<div class="card mint"><h2>השבוע בקצרה</h2><ul class="recap">${recapOf(start, w).map((x) => `<li>${x}</li>`).join('')}</ul></div>
${list.map(ask).join('')}
<div class="card sun stack"><div><h2>מה נכנס ליעדים</h2>${[['fund', 'המשפחה', c.net], ...D.fam.people.map((p) => ['fund:' + p.id, p.name, c.own[p.id] || 0])].map(([k, n, x]) => `<div class="item" style="border-color:#17403d22"><span class="grow">${esc(n)}<small style="color:inherit">בקופה יהיו ${nis((b[k] || 0) + x)}</small></span><span class="num ${x < 0 ? 'bad' : ''}" style="font-size:22px">${x > 0 ? '+' : x < 0 ? '−' : ''}${nis(Math.abs(x))}</span></div>`).join('')}</div>${Object.entries(c.roll).map(([id, n]) => `<p>${nis(n)} של ${esc(D.fam.shared.find((s) => s.id === id)?.name || '')} מחכים לשבוע הבא</p>`).join('')}<p class="mut">שכחתם הוצאה מהשבוע הזה? רושמים אותה לפני הסגירה.</p><button class="btn" data-a="doclose" ${ready ? '' : 'disabled'}>${ready ? 'יאללה, שבוע חדש' : 'קודם בוחרים מאיפה להשלים'}</button></div><button class="link" style="text-align:center" data-a="go" data-v="week">עוד לא</button></div>`;
};

// תשלומים שעוד יורדים מהתקציב הזה, אחרי השבוע הנוכחי
function payCard(id) {
  const end = C.addDays(C.weekOf(today()), 6), by = {}; for (const t of D.txs) if (t.inst && t.date > end && C.groupOf(t.to) === id) (by[t.inst.g] ||= []).push(t); const l = Object.values(by).map((x) => x.sort((a, b) => (a.date < b.date ? -1 : 1))); if (!l.length) return '';
  return `<div class="card"><h2>תשלומים שעוד יורדים</h2>${l.map((x) => `<button class="item" data-a="edit" data-v="${esc(x[0].id)}"><span class="grow">${esc(txName(x[0]))}<small>${x.length === 1 ? 'נשאר תשלום אחד' : `נשארו ${x.length} תשלומים`}, הבא ב־${short(x[0].date)}</small></span><span class="num">${nis(x[0].amount)}</span></button>`).join('')}</div>`;
}
V.person = () => {
  const w = week(), r = w.rows.find((x) => x.id === U.who); if (!r) return V.week();
  const list = w.txs.filter((t) => C.groupOf(t.to) === r.id).sort((a, b) => (a.date < b.date ? 1 : -1)), home = r.id === 'home';
  return `<div class="stack narrow"><div class="card row" style="background:${look(r.id)[1]};padding:18px"><span class="apebig">${apeOf(r, w)}</span><div class="grow"><h1 style="font-size:17px;font-weight:500">${r.id === D.me ? 'החלק שלי השבוע' : 'השבוע של ' + esc(r.name)}</h1><div class="big" style="font-size:42px">${r.left < 0 ? '−' : ''}${nis(Math.abs(r.left))}</div><p>${r.left < 0 ? 'חריגה' : 'נשארו'}, מתוך ${nis(r.budget)}</p>${r.left > 0 && w.daysLeft > 1 ? `<p>${nis(Math.floor(r.left / w.daysLeft))} ליום עד שבת</p>` : ''}${!home && mayOwn(r.id) ? `<button class="mini2" data-a="ape" data-v="${esc(r.id)}">${looks() === 'apes' ? 'עיצוב הקוף' : 'עיצוב הדמות'}</button>` : ''}</div></div>
${r.carry ? `<div class="card">ירדו ${nis(r.carry)} בגלל החריגה בשבוע שעבר</div>` : ''}${home ? `<h2 class="head">על מה מוציאים בבית</h2>${homeList(w.lines)}` : `<div class="card" style="padding:6px 14px"><div class="item"><span class="grow">${member(r.id).kind === 'parent' ? 'התקציב האישי' : 'דמי כיס'}<small>${nis(member(r.id).amount)} בכל שבוע</small></span>${parent() ? `<button class="btn sm soft" data-a="pbudget" data-v="${esc(r.id)}">${member(r.id).amount ? 'שינוי' : 'קביעת תקציב'}</button>` : ''}</div>`}${home ? '' : `<button class="item" data-a="mygoals" data-v="${esc(r.id)}"><span class="grow">היעדים<small>מה שלא מבזבזים נכנס לכאן</small></span><span class="num">${nis(bal()['fund:' + r.id] || 0)}</span></button></div>`}
${payCard(r.id)}<div class="card"><h2>${home ? 'ההוצאות של הבית' : 'ההוצאות'}</h2>${list.length ? list.map(txItem).join('') : '<p class="mut">עוד אין הוצאות השבוע</p>'}</div>${parent() || home || r.id === D.me ? `<button class="btn" data-a="addfor" data-v="${esc(r.id)}">${home ? 'הוצאה חדשה לבית' : `הוצאה חדשה של ${esc(r.name)}`}</button>`: ''}</div>`;
};
V.history = () => {
  const min = D.fam.base?.date || D.fam.start, mo = U.month || today().slice(0, 7), all = D.txs.filter((t) => !['dep', 'al'].includes(t.kind) && t.date.startsWith(mo)), by = {};
  for (const t of all) if (t.kind === 'out') { const k = C.isShared(t.to) ? destName(t.to) : t.to === 'bills' ? 'חשבונות' : destName(t.to); by[k] = by[k] || { a: 0, c: destColor(t.to) }; by[k].a += t.amount; }
  const rows = Object.entries(by).sort((a, b) => b[1].a - a[1].a), tot = rows.reduce((t, r) => t + r[1].a, 0), max = rows[0]?.[1].a || 1, prev = C.addMonths(mo + '-01', -1).slice(0, 7), next = C.addMonths(mo + '-01', 1).slice(0, 7), name = new Intl.DateTimeFormat('he', { month: 'long', year: 'numeric' }).format(C.toDate(mo + '-01'));
  return `<div class="stack">${head('כל ההוצאות')}<div class="row"><button class="btn sm white" data-a="month" data-v="${prev}" ${prev < min.slice(0, 7) ? 'disabled' : ''}>הקודם</button><h2 class="grow" style="text-align:center">${name}</h2><button class="btn sm white" data-a="month" data-v="${next}" ${next > today().slice(0, 7) ? 'disabled' : ''}>הבא</button></div>
<div class="wide2 stack"><div class="card stack"><div class="row"><h2 class="grow">לאן הלך הכסף</h2><b>${nis(tot)}</b></div>${rows.map(([n, v]) => `<div><div class="row"><span class="grow">${esc(n)}</span><span class="num">${nis(v.a)}</span></div>${bar((v.a / max) * 100, v.c)}</div>`).join('') || '<p class="mut">אין הוצאות בחודש הזה</p>'}<p class="mut">חשבונות חודשיים קבועים לא מופיעים כאן, אלא אם נרשמו.</p></div><div class="card"><h2>הרשימה</h2>${[...all].sort((a, b) => (a.date === b.date ? (b.ts || 0) - (a.ts || 0) : a.date < b.date ? 1 : -1)).map(txItem).join('') || '<p class="mut">ריק</p>'}</div></div><button class="btn soft" data-a="csv">הורדה לאקסל</button></div>`;
};
V.family = () => {
  const f = D.fam, p = parent(), linked = Object.fromEntries(Object.entries(f.links || {}).map(([u, pid]) => [pid, u]));
  const R = { parent: 'הורה', child: 'ילד/ה', view: 'צפייה' };
  return `<div class="stack narrow">${head(esc(f.name), shared() ? 'כל מי שהצטרף רואה אותו תקציב, מעודכן' : 'כרגע התקציב נשמר רק במכשיר הזה')}
${f.people.map((x, i) => { const u = linked[x.id]; return `<div class="card row" style="flex-wrap:wrap">${mayOwn(x.id) ? `<button class="myape" data-a="ape" data-v="${esc(x.id)}" aria-label="לעצב את ${looks() === 'apes' ? 'הקוף' : 'הדמות'} של ${esc(x.name)}">${face(x.id, 64)}<small>עיצוב</small></button>` : `<span class="myape">${face(x.id, 64)}</span>`}<div class="grow"><input id="f-n${i}" aria-label="שם" ${p ? `data-c="people.${i}.name"` : 'disabled'} value="${esc(x.name)}" maxlength="20" style="background:none;padding:0;min-height:32px;font-size:19px;font-weight:600"><p class="mut">${shared() ? (u ? (u === f.owner ? 'פתח/ה את המשפחה' : 'מחובר/ת, ' + R[f.roles[u]]) : x.kind === 'child' ? 'בלי טלפון? ההורים רושמים' : 'עוד לא הצטרף/ה') : x.id === D.me ? 'זה אני במכשיר הזה' : ''}</p></div>${shared() ? (p && !u ? `<button class="btn sm" data-a="invite" data-v="${esc(x.id)}">הזמנה</button>` : p && u !== f.owner && u !== D.user.uid ? `<button class="btn sm soft" data-a="kick" data-v="${esc(u)}">ניתוק</button>` : '') : x.id !== D.me ? `<button class="btn sm soft" data-a="me" data-v="${esc(x.id)}">זה אני</button>` : ''}${p && !u && x.id !== D.me ? `<button class="x" data-a="rmperson" data-v="${esc(x.id)}" aria-label="הסרת ${esc(x.name)}">×</button>` : ''}</div>`; }).join('')}
${p && f.people.length < 12 ? '<div class="row"><button class="btn soft grow" data-a="addperson" data-v="parent">הוספת מבוגר</button><button class="btn soft grow" data-a="addperson" data-v="child">הוספת ילד/ה</button></div>' : ''}
<div class="card sky row"><svg aria-hidden="true" width="70" height="78" viewBox="0 0 84 92" style="flex:none"><path d="M24 40 V26 a18 18 0 0 1 36 0 V40" fill="none" stroke="#569be8" stroke-width="9"/><rect x="8" y="36" width="68" height="52" rx="18" fill="#7db8ff"/><circle cx="32" cy="58" r="3.6" fill="#17403d"/><circle cx="52" cy="58" r="3.6" fill="#17403d"/><path d="M32 69 Q42 78 52 69" fill="none" stroke="#17403d" stroke-width="3.6" stroke-linecap="round"/></svg><div><b>${shared() ? 'רק מי שהזמנתם רואה' : 'רק אתם רואים'}</b><p class="mut">${shared() ? 'משפחות אחרות לא רואות אתכם. מי שמנהל את מסד הנתונים של קופיף יכול טכנית לגשת לנתונים.' : 'הנתונים לא יוצאים מהמכשיר. אם מוחקים את נתוני הדפדפן, הם נמחקים.'}</p></div></div>
${S.hasCloud && !shared() ? '<button class="btn" data-a="signin">כניסה עם Google ושיתוף המשפחה</button>' : ''}
<button class="card row" style="width:100%;text-align:start" data-a="notify"><span class="grow"><b>התראות בטלפון הזה</b><small class="mut" style="display:block">ב־50%, ב־90%, ובסוף שבוע עם חריגה</small></span><span class="tag ${notifyOn() ? 'ok' : 'none'}" style="margin:0">${notifyOn() ? 'פועלות' : 'כבויות'}</span></button>
${p && shared() ? `<button class="card row" style="width:100%;text-align:start" data-a="go" data-v="smsauto"><span class="grow"><b>חיובים מ־SMS</b><small class="mut" style="display:block">נרשמים ומסווגים לבד</small></span><span class="tag ${D.drops.length ? 'ok' : 'none'}" style="margin:0">${D.drops.length ? 'מחובר' : 'לא מחובר'}</span></button>` : ''}
<button class="card row" style="width:100%;text-align:start" data-a="look"><span class="grow"><b>קופים או דמויות?</b><small class="mut" style="display:block">המראה במכשיר הזה. שתי הבחירות נשמרות</small></span><span class="tag ok" style="margin:0">${LOOKN[looks()]}</span></button>
<details class="more"><summary>עוד</summary><div class="stack"><button class="btn soft" data-a="sharelink">שליחת קופיף למשפחה אחרת</button>${!S.standalone() ? '<button class="btn soft" data-a="install">הוספה למסך הבית</button>' : ''}${p ? '<button class="btn soft" data-a="backup">גיבוי ושחזור</button>' : ''}<button class="btn soft" data-a="csv">הורדת כל ההוצאות</button>
<div class="row">${shared() ? '<button class="link grow" data-a="signout">יציאה מהחשבון</button>' : ''}${shared() && f.owner !== D.user.uid ? '<button class="link bad" data-a="leave">עזיבת המשפחה</button>' : ''}${!shared() || f.owner === D.user.uid ? '<button class="link bad" data-a="wipe">מחיקת הכול</button>' : ''}</div></div></details><p class="mut" style="text-align:center">קופיף ${VERSION}</p></div>`;
};

// ---- ציור ----
const NAV = [['week', 'השבוע', I.home], ['pots', 'קופות', I.jar], ['quick', '', I.plus], ['budget', 'תקציב', I.wallet], ['family', 'משפחה', I.family]];
const PARENT = { bills: 'pots', tidy: 'pots', paybill: 'pots', ev: 'pots', fix: 'pots', smsauto: 'family', auto: 'week', split: 'budget', inbox: 'quick', close: 'week', person: 'week', history: 'week' };
function render() {
  const a = document.activeElement, id = a && $('#app').contains(a) ? a.id : null, sel = id && a.type !== 'date' && a.type !== 'checkbox' && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null, val = a?.value;
  if (!D.ready) return;
  if (!D.fam) $('#app').innerHTML = `<main class="shell" style="padding-inline:16px;max-width:560px">${V.welcome()}</main>`;
  else {
    if (U.screen === 'quick' && !canAdd()) U.screen = 'week';
    const cur = PARENT[U.screen] || U.screen;
    $('#app').innerHTML = `<main class="shell">${U.screen === 'week' ? '' : backBtn()}${V[U.screen]()}</main><nav class="nav" aria-label="ניווט ראשי"><div class="brandbar"><img src="brand/logo.svg" alt="קופיף"></div>${NAV.filter(([s]) => s !== 'quick' || canAdd()).map(([s, t, d]) => `<button class="${s === 'quick' ? 'plus' : ''}" data-a="go" data-v="${s}" ${cur === s ? 'aria-current="page"' : ''} ${t ? '' : 'aria-label="הוצאה חדשה"'}>${ico(d, s === 'quick' ? 26 : 23)}${t}${s === 'pots' && gapNow() ? '<i class="dotn" aria-label="חסר כסף לחשבונות"></i>' : ''}</button>`).join('')}</nav>`;
  }
  const n = id && document.getElementById(id); if (n) { n.focus({ preventScroll: true }); if (val !== undefined && n.value !== val && n.type !== 'checkbox' && dirty === id) n.value = val; if (sel) try { n.setSelectionRange(...sel); } catch { /* שדה בלי סימון */ } }
}
// חזרה למסך הקודם. במסך פנימי היא מופיעה תמיד, ובלשוניות הראשיות רק במחשב, כי בטלפון יש כפתור משלו
const backBtn = () => `<button class="back ${PARENT[U.screen] ? '' : 'wide'}" data-a="back"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>חזרה</button>`;
let dirty = null, pend = 0;
// עדכון שמגיע באמצע לחיצה מחכה לסופה, אחרת הכפתור מתחלף מתחת לאצבע והלחיצה הולכת לאיבוד
let down = 0; const later = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => (Date.now() - down < 1500 ? setTimeout(later, 120) : render())); };
addEventListener('pointerdown', () => { down = Date.now(); }, true); addEventListener('click', () => { down = 0; }, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => setTimeout(() => { down = 0; }, 60), true);

// ---- פעולות ----
const setPath = (path, v) => { const [k, ...r] = path.split('.'), o = structuredClone(D.fam[k]); if (!r.length) return S.patchFam({ [k]: v }); let x = o; for (const q of r.slice(0, -1)) x = x[q]; x[r.at(-1)] = v; S.patchFam({ [k]: o }); };
function learn(q, to, cat, billId) { if (!q.key || !parent() || Object.keys(D.fam.learn).length > 400) return; S.patchFam({ learn: { ...D.fam.learn, [q.key]: { to: to === 'person:' + D.me ? 'me' : to, cat: cat || q.cat, billId: billId || null } } }); }
const locked = (to, date) => C.isWeekly(to) && (!!D.weeks[C.weekOf(date)] || date < C.weekOf(D.fam.start));
function make(q, more = {}) {
  let date = q.date || today(), moved = false; if (locked(q.to, date) || (D.fam.base?.date && date < D.fam.base.date) || date < C.weekOf(D.fam.start)) { date = today(); moved = true; }
  const t = { id: C.uid(), kind: 'out', to: q.to, amount: q.amount, date, text: (q.label || q.cat || 'הוצאה').slice(0, 100), cat: (q.cat || '').slice(0, 60), by: myUid(), src: 'text', ts: Date.now(), ...more };
  if (q.to === 'bills') { const b = D.fam.bills.find((x) => x.id === q.billId); t.billId = q.billId || null; t.eff = b ? effOf(b, q.amount, t.from || 'pot') : q.amount; if (b?.amount) t.plan = b.amount; if (b && b.freq > 1) { t.prevDue = b.due || ''; t.nextDue = more.nextDue || C.nextDue(b, q.date || today()); } }
  return { t, moved };
}
// הגיע חשבון אמיתי ששונה מהתכנון: מציעים לעדכן, ומראים מה זה עושה לכסף של השבוע
function newAmount(t) {
  const b = D.fam?.bills.find((x) => x.id === t.billId); if (!b || $('#dlg').open || U.justPaid === t.id) return; const L = C.learned(b); if (!L || Math.abs(L.amount - b.amount) < 1) return;
  const next = D.fam.bills.map((x) => (x.id === b.id ? { ...x, amount: L.amount } : x)), was = C.monthly(D.fam).week, now = C.monthly({ ...D.fam, bills: next }).week;
  dialog(`<h2>לעדכן את ${esc(C.billName(D.fam, b))}?</h2><p>${b.amount ? `תכננתם ${nis(b.amount)}, ושילמתם ${nis(t.amount)}.` : `שילמתם ${nis(t.amount)}.`}${L.n > 1 ? ` הממוצע של ${L.n} החשבונות האחרונים הוא ${nis(L.amount)}.` : ''}</p><p class="mut">${was === now ? 'הכסף הפנוי לשבוע לא משתנה.' : `הכסף הפנוי לשבוע ${now < was ? 'ירד' : 'יעלה'} מ־${nis(was)} ל־${nis(now)}.`}</p><div class="row"><button class="btn grow" value="ok">עדכון ל־${nis(L.amount)}</button><button class="btn soft" value="no">להשאיר</button></div>`, () => { S.patchFam({ bills: D.fam.bills.map((x) => (x.id === b.id ? { ...x, amount: L.amount } : x)) }); toast('התקציב עודכן'); });
}
function commit(q, more) {
  const std = C.isShared(q.to) && parent() && !D.fam.shared.some((x) => 'shared:' + x.id === q.to) && C.HOME.find((h) => 'shared:' + h[0] === q.to); if (std) S.patchFam({ shared: [...D.fam.shared, { id: std[0], name: std[1], amount: 0, roll: std[2] }] });
  const { t, moved } = make(q, more), secret = more?.secret && D.secrets; if (secret) { S.setSecret(t.id, t.text); t.text = 'הפתעה'; t.cat = 'הפתעה'; }
  const big = q.to === 'bills' && q.n > 1 && D.fam.bills.some((b) => b.id === q.billId && b.freq > 1);
  if (big) S.putTx(C.installments(t, q.n).map((x) => ({ ...x, eff: effOf(D.fam.bills.find((b) => b.id === q.billId), x.amount, t.from || 'pot') }))); else if (split(q)) { const l = C.installments(t, q.n); if (secret) for (const x of l.slice(1)) S.setSecret(x.id, D.secrets[t.id] || q.label || q.cat); S.putTx(l); return l[0]; } else S.putTx(t); if (t.billId && parent()) { S.patchFam({ bills: D.fam.bills.map((b) => (b.id === t.billId ? { ...b, ...(t.nextDue ? { due: t.nextDue } : {}), hist: [...(b.hist || []), { id: t.id, a: t.amount, d: t.date, ...(big ? { n: q.n } : {}) }].slice(-36) } : b)) }); setTimeout(() => newAmount(t), 0); }
  if (t.to === 'ev' || t.to === 'fix') setTimeout(() => afterPot(t), 250); if (moved) toast('השבוע ההוא כבר סגור, אז נרשם להיום'); return t;
}
const evBack = (t) => { if (t.evId && parent() && D.fam.events) S.patchFam({ events: D.fam.events.map((e) => (e.id !== t.evId ? e : e.yearly ? { ...e, due: e.due === C.addMonths(t.evDue, 12) ? t.evDue : e.due } : { ...e, done: false })) }); };
// אישור או תיקון של חיוב שנרשם לבד. הבחירה נשמרת לעסק הזה
function checked(t, to) {
  if (to !== t.to && (locked(t.to, t.date) || locked(to, t.date))) return toast('השבוע הזה כבר נסגר. לוחצים ״נכון״ כדי להשאיר'); const { chk, ...n } = t; n.to = to; if (to !== t.to) { delete n.eff; delete n.billId; if (to === 'bills') { n.billId = null; n.eff = t.amount; } }
  S.putTx(n); learn({ key: t.key, cat: txName(t) }, to, t.cat, n.billId); toast('נשמר, ואזכור לפעם הבאה'); if (to !== t.to) setTimeout(() => afterPot(n), 250);
}
const groupOfPay = (t) => D.txs.filter((x) => x.inst?.g === t.inst.g && !locked(x.to, x.date));
function remove(t) { if (t.billId && t.inst) { for (const x of D.txs.filter((y) => y.inst?.g === t.inst.g && y.id !== t.inst.g)) S.delTx(x.id); t = D.txs.find((x) => x.id === t.inst.g) || { ...t, id: t.inst.g }; } else if (t.inst) return groupOfPay(t).forEach((x) => S.delTx(x.id)); evBack(t); if (t.billId && parent()) { const b = D.fam.bills.find((x) => x.id === t.billId); if (b) S.patchFam({ bills: D.fam.bills.map((x) => (x === b ? { ...x, ...(t.nextDue && b.due === t.nextDue ? { due: t.prevDue } : {}), ...(b.hist ? { hist: b.hist.filter((h) => h.id !== t.id) } : {}) } : x)) }); } if (t.goal && parent()) S.patchFam({ goals: D.fam.goals.map((g) => (g.id !== t.goal ? g : t.part ? { ...g, target: g.target + t.amount, paid: Math.max(0, (g.paid || 0) - t.amount) } : { ...g, done: false })) }); S.delTx(t.id); }
function saveDraft(src, secret) {
  const q = draft(); if (!q.amount || sect(q)) return; const more = { src, ...(secret ? { secret: true } : {}) }, { t } = make(q, more), dup = C.findDuplicate(t, D.txs);
  if (dup) { U.inbox = [{ ...q, shop: q.cat, dup: dup.id, src, more }, ...U.inbox]; U.text = ''; U.sect = U.dest = U.bill = U.date = U.n = null; return go('inbox'); }
  if (U.dest) learn(q, q.to, q.cat, q.billId); const saved = commit(q, more); U.undo = saved.id; U.fix = false; U.last = more.secret ? null : { q, more }; U.secret = U.more = false; U.text = ''; U.sect = U.dest = U.bill = U.date = U.n = null; render();
}
function readSms(raw) {
  let n = 0; for (const m of P.splitMessages(raw)) { const x = P.parseSms(m, today()); if (!x || U.inbox.some((y) => y.sig === x.sig)) continue; const mine = D.me || D.fam.people[0]?.id, q = P.mineFirst(P.understand(m, D.fam, mine, x.shop), mine, ''); const t = { id: '-', kind: 'out', ...x, to: q.to, src: 'sms', by: myUid() }, dup = x.refund ? null : C.findDuplicate(t, D.txs); U.inbox.push({ ...x, to: q.to, cat: q.cat, key: q.key, billId: q.billId, sure: q.sure, src: 'sms', dup: dup?.id || null }); n++; }
  return n;
}
function dialog(html, onSubmit) { const d = $('#dlg'); d.innerHTML = `<form method="dialog" class="stack">${html}</form>`; d.showModal(); const f = $('form', d); f.onkeydown = (e) => { const d = $('[value=name],[value=ok],[value=save],[value=parent]', f); if (e.key === 'Enter' && e.target.tagName === 'INPUT' && d) { e.preventDefault(); d.click(); } }; f.onsubmit = (e) => { const ok = e.submitter?.value; if (ok && ok !== 'no') { const r = onSubmit(new FormData(f), ok); if (r === false) e.preventDefault(); } }; }
const ask = (title, text, yes, fn, bad) => dialog(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn grow ${bad ? 'danger' : ''}" value="yes">${yes}</button><button class="btn soft" value="no">ביטול</button></div>`, fn);
const share = async (text, url) => { try { if (navigator.share) return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + ' ' + url); toast('הקישור הועתק'); } catch { dialog(`<h2>מעתיקים את הקישור</h2><p style="direction:ltr;user-select:all;overflow-wrap:anywhere">${esc(url)}</p><button class="btn" value="no">סגירה</button>`, () => {}); } };
const tryIt = async (fn, msg) => { if (U.busy) return; U.busy = true; render(); try { await fn(); } catch (e) { console.error(e); toast(e.code === 'app/offline' ? 'אין חיבור לענן' : e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request' ? 'הכניסה בוטלה' : e.code === 'auth/popup-blocked' ? 'הדפדפן חסם את חלון הכניסה. מאשרים חלון קופץ ומנסים שוב' : msg); } U.busy = false; render(); };

const maxPays = (b) => (b.freq > 1 ? 12 : 1), paySel = (n, m) => `<select name="n" aria-label="מספר תשלומים">${Array.from({ length: Math.max(m, n) }, (_, k) => `<option value="${k + 1}" ${n === k + 1 ? 'selected' : ''}>${k ? k + 1 + ' תשלומים' : 'תשלום אחד'}</option>`).join('')}</select><small class="mut" id="per" style="display:block;margin:4px 6px 0"></small>`;
// מראה כמה יורד בכל חודש, בזמן שמקלידים
function perMonth() { const f = $('#dlg form'), e = $('#per'); if (!e) return; const up = () => { const n = Number(f.elements.n.value), a = toNum(f.elements.amount.value), d = f.elements.date.value || today(); e.textContent = n > 1 && a ? `כ־${nis(Math.round(a / n))} בכל חודש, מ${monthName(d)} עד ${monthName(C.addMonths(d, n - 1))}` : ''; }; f.addEventListener('input', up); f.addEventListener('change', up); up(); }
// מאיפה הכסף יצא. מה ששולם מהבנק או מהחיסכון לא מוריד מהקופה
const FROM = { pot: 'מקופת החשבונות', saving: 'מהחיסכון של החודש', bank: 'מכסף שהיה בבנק' };
const fromPick = (v, have) => `<fieldset class="from"><legend>מאיפה הכסף?</legend>${Object.entries(FROM).filter(([k]) => k !== 'saving' || D.fam.saving > 0).map(([k, t]) => `<label><input type="radio" name="from" value="${k}" ${k === v ? 'checked' : ''}><span>${t}${k === 'pot' ? `<small>יש בה ${nis(Math.round(have))}</small>` : ''}</span></label>`).join('')}</fieldset>`;
const effOf = (b, n, from) => (from !== 'pot' && b.freq > 1 ? 0 : C.billEffect(b, n));
const firstPay = () => { const a = D.fam.start.slice(0, 8) + '01', b = D.fam.base?.date || ''; return a > b ? a : b; };
function editBill(t, b) {
  const g = t.inst?.g || t.id, old = D.txs.find((x) => x.id === g) || t, total = old.inst?.total ?? old.amount, n0 = old.inst?.n || 1;
  dialog(`<h2>${esc(C.billName(D.fam, b))}, תיקון תשלום</h2><label><span>כמה שילמתם ${n0 > 1 ? 'בסך הכול' : 'בפועל'}</span><input name="amount" inputmode="decimal" value="${total}"></label><label><span>מתי</span><input type="date" name="date" value="${old.date}" min="${firstPay()}" max="${today()}"></label>${b.freq > 1 ? `<label><span>בכמה תשלומים?</span>${paySel(n0, maxPays(b))}</label>${fromPick(old.from || 'pot', bal().bills)}` : ''}<div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn danger" value="del">מחיקה</button></div>${old.inst ? '' : '<button class="link" value="other" style="text-align:center">זה בכלל לא החשבון הזה</button>'}<button class="link" value="no" style="text-align:center">סגירה</button>`, (f, v) => {
    if (v === 'other') return void setTimeout(() => editTx(t.id, true), 0);
    if (v === 'del') return void setTimeout(() => ask('למחוק את התשלום?', `${esc(C.billName(D.fam, b))}, ${nis(total)}${n0 > 1 ? `, כל ${n0} התשלומים` : ''}. הכסף חוזר לקופה, והחשבון חוזר להמתין לתשלום.`, 'מחיקה', () => { remove(t); toast('נמחק. הכסף חזר לקופה'); render(); }, true), 0);
    const a = toNum(f.get('amount')), date = f.get('date') || old.date, n = Number(f.get('n')) || 1; if (!a) { toast('חסר סכום'); return false; } if (date < firstPay() || date > today()) { toast('התאריך לא מתאים'); return false; }
    const { inst, ...clean } = old, from = f.get('from') || 'pot', base = { ...clean, id: g, amount: a, date, from, eff: effOf(b, a, from) }; if (b.freq > 1 && date.slice(0, 7) !== old.date.slice(0, 7)) base.nextDue = C.nextDue({ ...b, due: old.prevDue }, date);
    const list = n > 1 ? C.installments(base, n).map((x) => ({ ...x, eff: effOf(b, x.amount, from), by: D.txs.find((y) => y.id === x.id)?.by || myUid() })) : [base]; for (const x of D.txs) if (x.inst?.g === g && !list.some((y) => y.id === x.id)) S.delTx(x.id); S.putTx(list);
    S.patchFam({ bills: D.fam.bills.map((x) => (x.id !== b.id ? x : { ...x, ...(old.nextDue && x.due === old.nextDue && base.nextDue ? { due: base.nextDue } : {}), hist: (x.hist || []).map((h) => (h.id === g ? { id: g, a, d: date, ...(n > 1 ? { n } : {}) } : h)) })) }); toast('עודכן'); render();
  }); perMonth();
}
function editTx(id, raw) {
  const t = D.txs.find((x) => x.id === id); if (!t) return; const bill = !raw && t.to === 'bills' && parent() && !(D.fam.base?.date && t.date < D.fam.base.date) && D.fam.bills.find((x) => x.id === t.billId); if (bill) return editBill(t, bill); const lock = locked(t.to, t.date), name = txName(t);
  if (lock || (D.fam.base?.date && t.date < D.fam.base.date)) return dialog(`<h2>${esc(name)}, ${nis(t.amount)}</h2><p>השבוע הזה כבר נסגר, ולכן אי אפשר לשנות את ההוצאה.</p><button class="btn" value="no">הבנתי</button>`, () => {});
  const opts = choices(); if (!opts.some(([x]) => x === t.to)) opts.unshift([t.to, destName(t.to, t.billId)]);
  dialog(`<h2>עריכת הוצאה</h2>${t.inst ? `<p class="mut">תשלום ${t.inst.i} מתוך ${t.inst.n}, סך הכול ${nis(t.inst.total)}. שם ותקציב משתנים בכל התשלומים, סכום ותאריך רק בזה. מחיקה מוחקת את כל התשלומים שעוד לא נסגרו.</p>` : ''}<label><span>מה</span><input name="text" value="${esc(name)}" maxlength="100"></label><label><span>סכום</span><input name="amount" inputmode="decimal" value="${t.amount}"></label><label><span>לאן שייך</span><select name="to">${opts.map(([x, n]) => `<option value="${esc(x)}" ${x === t.to ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label><label><span>מתי</span><input type="date" name="date" value="${t.date}" max="${t.date > today() ? t.date : today()}"></label>${t.inst || t.kind !== 'out' || !C.isWeekly(t.to) ? '' : `<label><span>בכמה תשלומים?</span>${payPick(1, 'name="n"')}</label>`}<div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn danger" value="del">מחיקה</button></div><button class="link" value="no" style="text-align:center">סגירה</button>`, (f, v) => {
    if (v === 'del') { remove(t); return void toast('נמחק'); }
    const amount = toNum(f.get('amount')), to = f.get('to'), date = f.get('date') || t.date; if (!amount) { toast('חסר סכום'); return false; } if (date < C.weekOf(D.fam.start) || (D.fam.base?.date && date < D.fam.base.date) || locked(to, date)) { toast('התאריך הזה שייך לשבוע סגור'); return false; }
    const n = { ...t, amount, to, date }; if (t.chk) { delete n.chk; if (t.key) learn({ key: t.key }, to, t.cat, null); } if (t.evId && to !== 'ev') { evBack(t); delete n.evId; delete n.evDue; } if (t.goal && t.part && parent()) { const d = to === t.to ? amount - t.amount : -t.amount; S.patchFam({ goals: D.fam.goals.map((g) => (g.id === t.goal ? { ...g, target: Math.max(0.01, g.target - d), paid: Math.max(0, (g.paid || 0) + d) } : g)) }); } if (t.goal && to !== t.to) { delete n.goal; delete n.part; } if (t.al) { if (to === t.to) n.al = Object.fromEntries(Object.entries(t.al).map(([k, x]) => [k, Math.round(((x * amount) / t.amount) * 100) / 100])); else delete n.al; } if (to === 'bills') n.eff = C.billEffect(D.fam.bills.find((b) => b.id === t.billId), amount); else { delete n.eff; delete n.billId; }
    const text = f.get('text').trim() || t.cat; if (t.secret) S.setSecret(t.id, text); else n.text = text; const pays = Number(f.get('n')) || 1; if (t.inst) { if (!C.isWeekly(to)) { toast('תשלומים אפשר רק בתקציב השבועי'); return false; } S.putTx([n, ...groupOfPay(t).filter((x) => x.id !== t.id).map((x) => ({ ...x, to, ...(t.secret ? {} : { text }) }))]); return void toast('עודכן'); } if (pays > 1 && C.isWeekly(to)) { S.putTx(C.installments(n, pays)); return void toast(`חולק ל־${pays} תשלומים`); } S.putTx(n); toast('עודכן'); if (t.billId && parent()) S.patchFam({ bills: D.fam.bills.map((b) => (b.id === t.billId && b.hist ? { ...b, hist: to === 'bills' ? b.hist.map((h) => (h.id === t.id ? { ...h, a: amount } : h)) : b.hist.filter((h) => h.id !== t.id) } : b)) });
  });
}
const POT = { bills: 'קופת החשבונות', ev: 'קופת האירועים', fix: 'קופת התיקונים', fund: 'קופת היעדים המשפחתית' };
function editPot(k) {
  dialog(`<h2>${POT[k] || esc(destName(k))}</h2><p>יש בקופה ${nis(bal()[k] || 0)}</p><label><span>סכום</span><input name="amount" inputmode="decimal" placeholder="0"></label><div class="stack"><button class="btn" value="add">הוספה לקופה</button><button class="btn soft" value="set">זה הסכום שיש בה באמת</button><button class="link" value="no" style="text-align:center">סגירה</button></div>`, (f, v) => {
    const a = toNum(f.get('amount')); if (!a && v === 'add') { toast('חסר סכום'); return false; } const diff = v === 'add' ? a : Math.round((a - (bal()[k] || 0)) * 100) / 100; if (!diff) return;
    S.putTx(withAl({ id: C.uid(), kind: diff > 0 ? 'in' : 'out', to: k, amount: Math.abs(diff), date: today(), text: v === 'add' ? 'הוספה לקופה' : 'התאמת יתרה', cat: 'קופה', by: myUid(), src: 'manual', ts: Date.now() })); toast('הקופה עודכנה');
  });
}
function editGoal(id) {
  const g = D.fam.goals.find((x) => x.id === id), who = g ? g.who : member(U.pot) ? U.pot : undefined; if (!mayOwn(who || null)) return toast('כל אחד משנה רק את היעדים שלו ושל הבית'); const mon0 = today().slice(0, 7) + '-01';
  dialog(`<h2>${g ? 'עריכת יעד' : 'יעד חדש'}</h2><div id="gpic" style="border-radius:20px;overflow:hidden">${scene(g?.name, g?.pic)}</div><label><span>של מי היעד</span><select name="who"><option value="">של כל המשפחה</option>${D.fam.people.filter((p) => mayOwn(p.id)).map((p) => `<option value="${esc(p.id)}" ${who === p.id ? 'selected' : ''}>של ${esc(p.name)}</option>`).join('')}</select></label><label><span>על מה חוסכים</span><input name="name" value="${esc(g?.name || '')}" maxlength="40" placeholder="חופשת קיץ"></label><label><span>סוג היעד</span><select name="kind"><option value="">לפי השם</option>${Object.entries(KINDS).map(([k, x]) => `<option value="${k}" ${g?.kind === k ? 'selected' : ''}>${x.t}</option>`).join('')}</select></label><label><span>כמה כסף צריך${g?.paid ? ' עוד' : ''}</span><input name="target" inputmode="decimal" value="${g?.target || ''}"></label><input type="hidden" name="pic" value="${esc(g?.pic || '')}"><details class="more"><summary>ציור אחר</summary><div class="stack"><input id="psearch" aria-label="חיפוש ציור" placeholder="כותבים מילה: טלסקופ, פיל, פיצה" autocomplete="off"><div class="chips" id="pres"></div></div></details><label><span>עד מתי?</span><select name="due"><option value="">בלי תאריך, לטווח רחוק</option>${[...(g?.due && g.due < C.addMonths(mon0, 1) ? [g.due] : []), ...Array.from({ length: 48 }, (_, n) => C.addMonths(mon0, n + 1))].map((d) => `<option value="${d}" ${g?.due === d ? 'selected' : ''}>${monthOf(d)}</option>`).join('')}</select></label><div class="row"><button class="btn grow" value="save">שמירה</button>${g ? '<button class="btn danger" value="del">מחיקה</button>' : ''}<button class="btn soft" value="no">סגירה</button></div>`, (f, v) => {
    if (v === 'del') return void S.patchFam({ goals: D.fam.goals.filter((x) => x.id !== id) }); const n = { id: g?.id || C.uid(), name: f.get('name').trim(), target: toNum(f.get('target')), due: f.get('due') || '', who: f.get('who') || null, pic: f.get('pic') || null, kind: f.get('kind') || null }; if (!n.name || !n.target) { toast('חסר שם או סכום'); return false; }
    S.patchFam({ goals: g ? D.fam.goals.map((x) => (x.id === id ? { ...x, ...n } : x)) : [...D.fam.goals, { ...n, pct: C.goalView(D.fam, bal(), n.who, today()).manual ? 0 : null }] }); if (g && parent() && (g.who || null) !== n.who) { const had = bal()['goal:' + id] || 0; if (had) putAl(g.who, { [id]: -had }); } U.pot = n.who || null; render(); if (!g && parent() && C.goalView(D.fam, bal(), n.who, today()).items.filter((x) => !x.full).length > 1) setTimeout(splitGoals, 0);
  });
  const box = $('#dlg'), nm = box.querySelector('[name=name]'), pic = box.querySelector('[name=pic]'), draw = () => { $('#gpic').innerHTML = scene(nm.value, pic.value); };
  const find = () => { const q = $('#psearch').value.trim() || nm.value; $('#pres').innerHTML = `<button type="button" class="chip" data-pic="" aria-pressed="${!pic.value}">לפי השם</button>` + [...scenesFor(q).map((k) => [k, scene('', k)]), ...pictures(q, 14, [], true).map((e) => ['e:' + e, `<span style="font-size:28px;line-height:1">${e}</span>`])].map(([v, h]) => `<button type="button" class="pick" data-pic="${esc(v)}" aria-pressed="${pic.value === v}" aria-label="ציור">${h}</button>`).join(''); };
  $('#pres').onclick = (e) => { const b = e.target.closest('[data-pic]'); if (b) { pic.value = b.dataset.pic; draw(); find(); } }; nm.addEventListener('input', () => { draw(); find(); }); $('#psearch').addEventListener('input', find); $('#psearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); } });
  const auto = () => { box.querySelector('[name=kind] option').textContent = nm.value.trim() ? `לפי השם: ${KINDS[kindOf(nm.value)].t}` : 'לפי השם'; }; nm.addEventListener('input', auto); auto();
  find(); loadPictures().then(() => { if (box.open && $('#gpic')) { draw(); find(); } });
}
// ---- גיבוי ----
const OWNERSHIP = ['id', 'owner', 'members', 'roles', 'links', 'via'];
const snapAll = () => ({ app: 'kofif', v: 1, at: Date.now(), fam: Object.fromEntries(Object.entries(D.fam).filter(([k]) => !OWNERSHIP.includes(k))), txs: D.txs, weeks: D.weeks });
const saveFile = (text, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const baks = () => store('kofif.bak') || {};
function autoBackup() { const k = C.weekOf(today()), b = baks(); if (!D.fam || !parent() || D.synced === false || b[k] || !D.txs.length) return; b[k] = snapAll(); for (const old of Object.keys(b).sort().slice(0, -3)) delete b[old]; try { store('kofif.bak', b); } catch { /* אין מקום: נשאר הגיבוי הידני */ } }
function restore(b) {
  const bad = C.badBackup(b, shared() ? D.fam.links : {}); if (bad) return toast(bad);
  const keep = new Set(b.txs.map((t) => t.id)), now = D.txs.length;
  ask('לחזור לגיבוי?', `התקציב יחזור למצב של ${new Intl.DateTimeFormat('he', { dateStyle: 'long', timeStyle: 'short' }).format(b.at)}${shared() ? ', לכל המשפחה' : ''}. בגיבוי ${b.txs.length} רישומים, ועכשיו יש ${now}. קודם יורד קובץ של המצב הנוכחי, כדי שאפשר יהיה לחזור.`, 'שחזור', () => {
    saveFile(JSON.stringify(snapAll()), `kofif-before-restore-${today()}.json`, 'application/json'); const had = new Map(D.txs.map((t) => [t.id, JSON.stringify(t)])), gone = D.txs.filter((t) => !keep.has(t.id)), weeks = { ...D.weeks };
    S.patchFam({ ...Object.fromEntries(Object.keys(D.fam).filter((k) => !OWNERSHIP.includes(k) && !(k in b.fam)).map((k) => [k, null])), ...Object.fromEntries(Object.entries(b.fam).filter(([k]) => !OWNERSHIP.includes(k))) });
    S.putTx(b.txs.filter((t) => had.get(t.id) !== JSON.stringify(t)).map((t) => (had.has(t.id) || t.kind === 'dep' ? t : { ...t, by: myUid() }))); gone.forEach((t) => S.delTx(t.id));
    for (const k of new Set([...Object.keys(weeks), ...Object.keys(b.weeks)])) if (JSON.stringify(weeks[k]) !== JSON.stringify(b.weeks[k])) S.setWeek(k, b.weeks[k] || null);
    toast('התקציב שוחזר'); go('week');
  }, true);
}
function backup() {
  const list = Object.entries(baks()).sort().reverse();
  dialog(`<h2>גיבוי</h2><p class="mut">פעם בשבוע נשמר עותק לבד במכשיר הזה. כדאי לשמור מדי פעם גם קובץ, למשל ב־Drive.</p><button class="btn" value="save">הורדת קובץ גיבוי</button>${list.length ? `<div><b>עותקים במכשיר הזה</b>${list.map(([k, b]) => `<div class="item"><span class="grow">${short(C.iso(new Date(b.at)))}<small>${b.txs.length} רישומים</small></span><button class="btn sm soft" value="b:${k}">שחזור</button></div>`).join('')}</div>` : ''}<label class="btn soft" style="text-align:center;cursor:pointer"><span style="margin:0;font:inherit;color:inherit">שחזור מקובץ</span><input type="file" id="bakfile" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0;padding:0;min-height:0"></label><button class="link" value="no" style="text-align:center">סגירה</button>`, (f, v) => { if (v === 'save') { saveFile(JSON.stringify(snapAll()), `kofif-${today()}.json`, 'application/json'); return void toast('הגיבוי ירד'); } const b = baks()[v.slice(2)]; if (b) setTimeout(() => restore(b), 0); });
  $('#bakfile').onchange = async (e) => { let b = null; try { b = JSON.parse(await e.target.files[0].text()); } catch { /* לא קובץ שלנו */ } $('#dlg').close(); setTimeout(() => restore(b), 50); };
}
function csv() {
  const q = (s) => { let v = String(s ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const rows = D.txs.filter((t) => !['dep', 'al'].includes(t.kind)).sort((a, b) => (a.date < b.date ? -1 : 1)).map((t) => [t.date, txName(t), destName(t.to, t.billId), t.kind === 'in' ? 'כניסה' : 'הוצאה'].map(q).concat(t.amount).join(','));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeffתאריך,מה,שייך ל,סוג,סכום\n' + rows.join('\n')], { type: 'text/csv' })); a.download = 'kofif.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// באנדרואיד כל תוצאה חוזרת על הקודמת, ולכן לא מחברים פעמיים
const joined = (list) => { let out = ''; for (const x of list) { const t = x[0].transcript.trim(); if (!t || out.endsWith(t)) continue; out = out && !t.startsWith(out) ? out + ' ' + t : t; } return out.slice(0, 100); };
const live = () => { const { st, text } = U.live; return `<div class="wave ${st}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><b>${{ wait: 'רגע, פותח את המיקרופון', on: 'מאזין. אפשר לדבר', hear: 'שומע אותך', end: 'שמעתי, מסיים' }[st]}</b><p class="heard ${text ? '' : 'mut'}">${text ? esc(text) : 'למשל: קניתי קפה ב־16 שקל'}</p>`; };
function mic() {
  if (U.rec) { U.rec.stop(); return; }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) { toast('כאן מקליטים עם המיקרופון שבמקלדת'); return $('#qtext').focus(); }
  const r = new R(); r.lang = 'he-IL'; r.interimResults = true; r.maxAlternatives = 1; U.rec = r; U.undo = null; U.miss = ''; U.text = ''; U.voice = false; U.heard = ''; U.last = null; U.fix = false; U.sect = U.dest = U.bill = U.date = U.n = null; U.live = { st: 'wait', text: '' }; render();
  const show = (o) => { if (U.rec !== r) return; Object.assign(U.live, o); const x = $('#live'); if (x) x.innerHTML = live(); };
  r.onaudiostart = () => { show({ st: 'on' }); navigator.vibrate?.(30); }; r.onspeechstart = () => show({ st: 'hear' }); r.onspeechend = () => show({ st: 'end' });
  r.onresult = (e) => show({ st: U.live.st === 'end' ? 'end' : 'hear', text: joined(e.results) });
  r.onerror = (e) => { if (!r.dead && e.error !== 'aborted') U.miss = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'המיקרופון חסום. צריך לאשר גישה למיקרופון בהגדרות הדפדפן.' : e.error === 'no-speech' ? 'לא שמעתי כלום. לוחצים על המיקרופון ומנסים שוב.' : e.error === 'network' ? 'אין חיבור לזיהוי הדיבור. אפשר לכתוב במקום.' : 'ההקלטה לא הצליחה. אפשר לנסות שוב או לכתוב.'; };
  // שומרים לבד כשיש סכום. שואלים רק כשחסר סכום, או כשלא ברור איזה חשבון או על מה בבית
  r.onend = () => { if (r.dead || U.rec !== r) return; U.rec = null; U.text = U.live.text; U.voice = !!U.text; U.heard = U.text; if (!U.text && !U.miss) U.miss = 'לא שמעתי כלום. לוחצים על המיקרופון ומנסים שוב.'; if (U.text) { const q = draft(); if (q.amount && !sect(q) && (q.sure || q.to !== 'bills')) return saveDraft('voice'); } render(); };
  try { r.start(); } catch { U.rec = null; U.miss = 'ההקלטה לא הצליחה. אפשר לנסות שוב או לכתוב.'; render(); }
}

const A = {
  go: (v) => { if (v === 'bills') U.pm = null; if (v === 'tidy') U.sq = null; go(v); }, editmode: () => { U.edit = !U.edit; render(); }, acc: (v) => { U.edit = false; U.open = U.open === v ? null : v; render(); }, person: (v) => { U.who = v; go('person'); }, month: (v) => { U.month = v; render(); }, csv, backup, mic, edit: (v) => editTx(v), pot: editPot, goal: editGoal,
  kind: (v) => { const p = U.setup.people[v]; p.kind = p.kind === 'parent' ? 'child' : 'parent'; render(); }, addsetup: () => { U.setup.people.push({ id: C.uid(), name: '', kind: U.setup.people.length > 1 ? 'child' : 'parent' }); render(); $('#p' + (U.setup.people.length - 1))?.focus(); }, rmsetup: (v) => { U.setup.people.splice(v, 1); render(); },
  create: () => { const people = U.setup.people.map((p) => ({ id: p.id, name: p.name.trim(), kind: p.kind, amount: 0 })).filter((p) => p.name); if (!U.setup.people[0].name.trim()) return toast('איך קוראים לך?'); const f = C.newFamily({ name: U.setup.name.trim() || 'המשפחה שלנו', people, today: today() }), me = people[0].id; if (D.user) tryIt(async () => { await S.createCloud(f, me); U.screen = 'budget'; }, 'לא הצלחתי לפתוח את המשפחה'); else { S.createLocal(f, me); U.open = 'inc'; go('budget'); } },
  local: () => { D.localTry = true; $('#app').innerHTML = `<main class="shell" style="padding-inline:16px;max-width:560px"><div class="stack">${head('ניסיון במכשיר הזה', 'אחר כך אפשר להעביר הכול לחשבון משותף')}${V.newFam()}</div></main>`; },
  signin: () => { if (S.inApp()) return dialog(`<h2>פותחים בדפדפן</h2><p>Google לא מאפשרת כניסה מתוך אפליקציה אחרת. פותחים את הקישור ב${S.isIOS ? 'ספארי' : 'כרום'} ונכנסים משם.</p><button class="btn" value="no">הבנתי</button>`, () => {}); tryIt(() => S.signIn(), 'הכניסה לא הצליחה'); },
  signout: () => tryIt(() => S.signOut(), 'היציאה לא הצליחה'), lookup: () => tryIt(async () => { U.inv = await S.getInvite(S.cleanCode(U.code)); if (!U.inv) { keepCode(''); toast('הקוד לא נמצא או שפג תוקפו'); } }, 'הקוד לא נמצא'), join: () => tryIt(async () => { await S.join(U.inv); U.inv = null; U.code = ''; keepCode(''); U.screen = 'week'; toast('ברוכים הבאים!'); }, 'ההצטרפות לא הצליחה. מבקשים הזמנה חדשה'),
  freq: (i) => { const b = D.fam.bills[i]; setPath(`bills.${i}.freq`, C.nextFreq(b.freq)); }, incwhat: (v) => incWhat(v), addbill: (g) => addBill(g), addcar: () => addCar(), rmcar: (id) => rmCar(id), car: (id) => { U.car = id; U.edit = false; render(); },
  carlist: () => { // משפחות ותיקות: ביטוח הרכב עובר לכאן עם הסכום שלו, ונוספות השורות החסרות
    const old = D.fam.bills.find((b) => b.name.trim() === 'ביטוח רכב'), row = (name) => ({ id: C.uid(), group: 'car', name, amount: 0, freq: 12, due: '' });
    S.patchFam({ bills: [...D.fam.bills.map((b) => (b === old ? { ...b, group: 'car', name: b.amount ? b.name : 'מקיף או צד ג' } : b)), ...['טיפולים', 'אגרת טסט', 'ביטוח חובה', ...(old ? [] : ['מקיף או צד ג'])].map(row)] });
  }, rm: (v) => { const [k, i] = v.split('.'), x = D.fam[k][i], f = () => S.patchFam({ [k]: D.fam[k].filter((y) => y.id !== x.id) }); if (x.amount) ask(`למחוק את ${esc(k === 'incomes' ? incName(x) : x.name)}?`, 'זה ישפיע על החישוב מעכשיו.', 'מחיקה', f, true); else f(); },
  step: (v) => { const [k, i, n] = v.split('.'), x = D.fam[k][i]; setPath(`${k}.${i}.amount`, Math.max(0, x.amount + Number(n))); }, line: (id) => openLine(id), est: (id) => { const b = D.fam.bills.find((x) => x.id === id), on = !C.isEst(b); S.patchFam({ bills: D.fam.bills.map((x) => (x.id === id ? { ...x, est: on } : x)) }); toast(on ? 'משוער: יתעדכן לפי חשבונות אמיתיים' : 'מדויק: סכום קבוע'); }, forwho: (v) => { U.for = U.for === v ? null : v; U.sect = null; render(); }, pbudget: (id) => { const x = member(id), m = C.monthly(D.fam), top = m.rest + x.amount; dialog(`<h2>כמה בשבוע ל${esc(x.name)}?</h2><label><span>${x.kind === 'parent' ? 'הכול במקום אחד: קפה, בילויים, ביגוד ושאר המותרות' : 'דמי כיס לשבוע'}</span><input name="amount" inputmode="decimal" autocomplete="off" value="${x.amount || ''}" placeholder="0"></label><p class="mut">${top >= 0 ? `אפשר לתת עד ${nis(top)} בשבוע` : 'כל התקציב השבועי כבר מחולק'}</p><div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { S.patchFam({ people: D.fam.people.map((y) => (y.id === id ? { ...y, amount: toNum(f.get('amount')) } : y)) }); }); }, rmshared: (id) => { if (D.txs.some((t) => t.to === 'shared:' + id)) return toast('יש בקטגוריה הוצאות רשומות, אז היא נשארת'); S.patchFam({ shared: D.fam.shared.filter((x) => x.id !== id) }); }, where: () => where(),
  destmore: () => { U.more = true; $('#result').innerHTML = result(); }, idestmore: (i) => { U.inbox[i].more_ = true; render(); },
  move: (v) => { // תיקון אחרי שמירה: אותה הוצאה, מתקציב אחר
    const t = D.txs.find((x) => x.id === U.undo); if (!t || !U.last) return; if (v === 'home' || v === 'other') { U.sect = sectOf(t.to) === v ? null : v; return render(); }
    U.sect = null; if (v === t.to) return render(); const q = { ...U.last.q, to: v, billId: null, amount: t.inst?.total ?? t.amount, n: t.inst?.n, date: t.date, label: t.text }; remove(t); learn(q, v, q.cat, null); U.undo = commit(q, U.last.more).id; U.fix = false; render(); },
  fix: () => { U.fix = true; $('#result').innerHTML = result(); }, mygoals: (v) => { U.pot = v; go('pots'); $('#goals')?.scrollIntoView(); }, addfor: (v) => { go('quick'); U.for = v; render(); },
  dest: (v) => { if (v === 'home' || v === 'other') U.sect = sectOf(draft().to) === v ? null : v; else { U.dest = v; U.sect = U.bill = null; } $('#result').innerHTML = result(); }, save: () => saveDraft(U.voice ? 'voice' : 'text', U.secret), undo: () => { const t = D.txs.find((x) => x.id === U.undo); U.undo = null; if (t) remove(t); render(); },
  readsms: () => { const v = $('#sms').value; if (!v.trim()) return; const n = readSms(v); render(); if (!n) toast('לא מצאתי חיוב חדש בהודעה'); }, paste: async () => { try { $('#sms').value = await navigator.clipboard.readText(); A.readsms(); } catch { toast('מדביקים ידנית בתיבה'); } },
  idest: (v) => { const [i, to] = v.split('|'), x = U.inbox[i]; if (to === 'home' || to === 'other') { x.sect = sectOf(x.to) === to ? null : to; return render(); } x.sect = null; x.to = to; x.billId = null; x.taught = true; x.sure = true; x.more_ = false; render(); }, iskip: (i) => { U.inbox.splice(i, 1); render(); }, iok: (i) => { const x = U.inbox[i]; U.inbox.splice(i, 1); if (x.taught && !x.bare) learn(x, x.to, x.cat, x.billId); commit({ ...x, label: x.shop }, x.more || { src: 'sms', sig: x.sig }); toast('נרשם'); render(); },
  same: (i) => { const x = U.inbox[i], t = D.txs.find((y) => y.id === x.dup); U.inbox.splice(i, 1); if (t && x.src === 'sms' && !t.sig && parent()) S.putTx({ ...t, sig: x.sig }); toast('נשאר רישום אחד'); render(); }, two: (i) => { U.inbox[i].dup = null; if (U.inbox[i].src !== 'sms') return A.iok(i); render(); },
  pay: (id) => { const b = D.fam.bills.find((x) => x.id === id), big = b.freq > 1, next = big && C.nextDue(b, today()), m0 = today().slice(0, 8) + '01', was = D.txs.filter((t) => t.billId === id && t.date >= C.addDays(today(), -25)).sort((x, y) => (x.date < y.date ? 1 : -1))[0];
    const old = C.payLog(b, D.txs).at(-1), have = bal().bills;
    dialog(`<h2>${esc(C.billName(D.fam, b))} שולם</h2>${old && !was ? `<p class="mut">בפעם הקודמת: ${nis(old.a)}, ${monthName(old.d)}</p>` : ''}${was ? `<p class="bad">שימו לב, כבר נרשם תשלום של ${nis(was.amount)} ב־${Number(was.date.slice(8))}.${Number(was.date.slice(5, 7))}.</p>` : ''}<label><span>כמה שילמתם בפועל</span><input name="amount" inputmode="decimal" value="${b.amount || ''}"></label>${big ? `<label><span>בכמה תשלומים?</span>${paySel(1, maxPays(b))}</label>${fromPick(have >= b.amount ? 'pot' : D.fam.saving >= b.amount ? 'saving' : 'bank', have)}` : ''}<details class="more"><summary>תאריך אחר${big ? ', או המועד הבא' : ''}</summary><div class="stack"><label><span>מתי</span><input type="date" name="date" value="${today()}" min="${firstPay()}" max="${today()}"></label>${big ? `<label><span>מתי יגיע הבא? ${C.FREQ[b.freq]}, אז חישבתי לבד</span><select name="next">${Array.from({ length: b.freq + 3 }, (_, n) => C.addMonths(m0, n + 1)).map((d) => `<option value="${d}" ${d === next ? 'selected' : ''}>${monthName(d)}</option>`).join('')}</select></label>` : ''}</div></details><div class="row"><button class="btn grow" value="ok">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { const a = toNum(f.get('amount')); if (!a) { toast('חסר סכום'); return false; } const date = f.get('date') || today(); if (date < firstPay() || date > today()) { toast('התאריך לא מתאים'); return false; } const picked = f.get('next'), t = commit({ to: 'bills', billId: id, amount: a, cat: C.billName(D.fam, b), date, n: Number(f.get('n')) || 1 }, { src: 'manual', ...(big ? { from: f.get('from') || 'pot', nextDue: picked && picked !== next ? picked : C.nextDue(b, date) } : {}) }); U.justPaid = t.id; U.payb = id; go('paybill'); setTimeout(() => { U.justPaid = null; }, 1500); }); perMonth(); },
  paybill: (id) => { U.payb = id; U.prep = false; go('paybill'); }, setbill: (v) => { const [id, n] = v.split('|'); S.patchFam({ bills: D.fam.bills.map((x) => (x.id === id ? { ...x, amount: Number(n) } : x)) }); toast('התקציב עודכן'); },
  rmpast: (v) => { const [id, k] = v.split('|'); S.patchFam({ bills: D.fam.bills.map((x) => (x.id === id ? { ...x, past: (x.past || []).filter((y) => y.id !== k) } : x)) }); toast('נמחק'); },
  oldpay: (id, _, at = -1) => { const b = D.fam.bills.find((x) => x.id === id), m0 = today().slice(0, 8) + '01'; dialog(`<h2>תשלום מהעבר, ${esc(C.billName(D.fam, b))}</h2><p class="mut">נשמר רק להשוואה, ולא יורד מהקופה.</p><label><span>באיזה חודש?</span><select name="m">${Array.from({ length: 37 }, (_, n) => C.addMonths(m0, -n)).map((d, n) => `<option value="${d}" ${-n === at ? 'selected' : ''}>${monthOf(d)}</option>`).join('')}</select></label><label><span>כמה שילמתם?</span><input name="amount" inputmode="decimal" placeholder="0"></label><div class="row"><button class="btn grow" value="ok">שמירה</button><button class="btn soft" value="more">ועוד אחד</button></div><button class="link" value="no" style="text-align:center">ביטול</button>`, (f, v) => {
    const a = toNum(f.get('amount')), d = f.get('m'); if (!a) { toast('חסר סכום'); return false; } S.patchFam({ bills: D.fam.bills.map((x) => (x.id === id ? { ...x, past: [...(x.past || []).filter((y) => y.d !== d), { id: C.uid(), a, d }].slice(-40) } : x)) }); toast('נוסף להשוואה');
    if (v === 'more') { const n = (C.toDate(d).getFullYear() - C.toDate(m0).getFullYear()) * 12 + C.toDate(d).getMonth() - C.toDate(m0).getMonth() - b.freq; setTimeout(() => A.oldpay(id, null, Math.max(-36, n)), 0); } }); },
  way: (v) => { U.prep = true; const [id, k] = v.split('|'), b = D.fam.bills.find((x) => x.id === id); if ((b.mode === 'due') === (k === 'due')) return; const was = C.monthly(D.fam).week, bills = D.fam.bills.map((x) => (x.id === id ? { ...x, mode: k } : x)), now = C.monthly({ ...D.fam, bills }).week; S.patchFam({ bills }); toast(was === now ? 'נשמר' : `הכסף הפנוי לשבוע ${now > was ? 'יעלה' : 'ירד'} ב־${nis(Math.abs(now - was))}`); render(); },
  pm: (v) => { U.pm = v; render(); }, sqpick: (k) => { U.sq = { k, v: sqInfo().opts.find((o) => o[0] === k)[4] }; render(); }, sqok: () => sqSave(), back: () => { if (history.state?.k === 's' && history.state.n > 1) history.back(); else go(PARENT[U.screen] || 'week'); },
  notes: () => { U.notes = true; render(); },
  sqlater: () => { store('kofif.later', { m: ym(today()), at: today(), gap: plan(1)[0].gap }); U.sq = null; toast('לא שינינו כלום. ההודעה נשארת כאן בקטן'); if (U.screen === 'week') render(); else go('week'); }, unsq: () => { const m = ym(today()), q = { ...D.fam.squeeze }; delete q[m]; S.patchFam({ squeeze: q }); S.delTx('sq-' + m); toast('בוטל'); render(); },
  payany: () => { const list = D.fam.bills.filter((x) => x.freq > 1 && x.amount > 0).sort((x, y) => ((x.due || '9') < (y.due || '9') ? -1 : 1)); dialog(`<h2>איזה חשבון שילמתם?</h2>${list.map((x) => `<button class="btn soft opt" value="${esc(x.id)}">${billIcon(x, 36)}<span class="grow">${esc(C.billName(D.fam, x))}<small style="display:block">${C.FREQ[x.freq]}${x.due && !C.oddDue(x, today()) ? ', הבא: ' + monthName(x.due) : ''}</small></span><b>${nis(x.amount)}</b></button>`).join('')}<button class="link" value="no" style="text-align:center">סגירה</button>`, (f, v) => { setTimeout(() => A.pay(v), 0); }); },
  autodest: (v) => { const i = v.lastIndexOf('|'), id = v.slice(0, i), to = v.slice(i + 1), t = D.txs.find((x) => x.id === id); if (!t) return; if (to === 'home' || to === 'other') { U.autoSect = { ...U.autoSect, [id]: to }; return render(); } U.autoSect = {}; checked(t, to); },
  autook: (id) => { const t = D.txs.find((x) => x.id === id); if (t) checked(t, t.to); },
  twinsame: async (id) => { const x = D.arrived.find((y) => y.id === id), t = x && twin(x); if (!t) return; try { await S.claim(x); S.putTx({ ...t, sig: t.sig || x.sig }); toast('נשאר רישום אחד'); } catch { toast('אין חיבור. מנסים שוב אחר כך'); } },
  twintwo: async (id) => { const x = D.arrived.find((y) => y.id === id); if (!x) return; taken.add(id); try { await record(x); toast('נרשמו שתיהן'); } catch { taken.delete(id); toast('אין חיבור. מנסים שוב אחר כך'); } },
  boxoff: (key) => ask('לנתק את הטלפון?', 'חיובים חדשים ממנו לא יירשמו לבד.', 'ניתוק', () => { S.closeBox(key).catch(() => toast('הניתוק לא הצליח')); }, true),
  boxlink: async () => { let key = D.drops.find((d) => d.uid === D.user.uid && d.at > Date.now() - 36e5)?.key; try { key ||= await S.openBox(); } catch (e) { console.error(e); return toast('החיבור לא הצליח. מנסים שוב'); } dialog(`<h2>הקוד שלכם: ${key.slice(-4)}</h2><p>אותו קוד צריך להופיע באפליקציית ההודעות. לוחצים שם על ״חיבור״ ומאשרים.</p><a class="btn" style="text-align:center" href="intent://connect?k=${encodeURIComponent(D.fam.id + '.' + key)}#Intent;scheme=kofif;package=il.kofif.sms;end">להמשיך</a><button class="link" value="no" style="text-align:center">סגירה</button>`, () => {}); },
  paid: (v) => { const i = v.lastIndexOf('|'); payAsk(v.slice(0, i), v.slice(i + 1)); }, payno: (v) => { const no = store('kofif.payno') || {}, i = v.lastIndexOf('|'); store('kofif.payno', { ...Object.fromEntries(Object.entries(no).filter(([, d]) => d === today())), [v.slice(0, i) + v.slice(i + 1)]: today() }); toast('אשאל שוב מחר'); render(); },
  event: (v) => editEvent(v), cover: (v) => { const [k, n] = v.split(':'); coverPot(k, Number(n) || 0); }, fixcap: (v) => { S.patchFam({ fixCap: Number(v) }); toast('נקבעה תקרה'); }, jarset: (v) => { const [k, n] = v.split(':'); S.patchFam({ potM: { ...D.fam.potM, [k]: Number(n) } }); toast('ההפרשה עודכנה'); },
  evpay: (id) => { const e = D.fam.events.find((x) => x.id === id); dialog(`<h2>${esc(e.name)}</h2><label><span>כמה שילמתם בפועל</span><input name="amount" inputmode="decimal" value="${e.amount}"></label><div class="row"><button class="btn grow" value="ok">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { const a = toNum(f.get('amount')); if (!a) { toast('חסר סכום'); return false; } const link = linkEvent(id); commit({ to: 'ev', amount: a, cat: 'אירוע ומתנה', label: e.name }, { src: 'manual', ...link }); evDone(id); toast('ירד מקופת האירועים'); }); },
  nodue: () => { const list = D.fam.bills.filter((x) => x.freq > 1 && x.amount && (!x.due || C.oddDue(x, today()))), m0 = today().slice(0, 8) + '01';
    dialog(`<h2>מתי כל חשבון מגיע?</h2><p class="mut">מספיק חודש בערך. ככה קופיף יודע להכין את הכסף בזמן.</p>${list.map((x) => `<label><span>${esc(C.billName(D.fam, x))}, ${nis(x.amount)}, ${C.FREQ[x.freq]}</span><select name="${esc(x.id)}"><option value="">עוד לא יודע</option>${Array.from({ length: x.freq + 1 }, (_, n) => C.addMonths(m0, n)).map((d) => `<option value="${d}">${monthName(d)}</option>`).join('')}</select></label>`).join('')}<div class="row"><button class="btn grow" value="save">שמירה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { S.patchFam({ bills: D.fam.bills.map((x) => (f.get(x.id) ? { ...x, due: f.get(x.id) } : x)) }); toast('נשמר'); }); },
  gsplit: () => splitGoals(), allot: () => { const who = member(U.pot) ? U.pot : null; putAl(who, C.allot(D.fam, bal(), who, today())); toast('חולק ליעדים'); },
  gtab: (v) => { U.pot = v === 'fund' ? null : v; render(); },
  give: (v) => { const k = 'fund:' + v, max = bal()[k] || 0; dialog(`<h2>העברה ליעדי המשפחה</h2><label><span>כמה? יש ${nis(max)}</span><input name="amount" inputmode="decimal" placeholder="0"></label><div class="row"><button class="btn grow" value="ok">העברה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { const a = toNum(f.get('amount')); if (!a || a > max) { toast(a ? 'אין מספיק בקופה' : 'חסר סכום'); return false; } S.putTx(withAl({ id: C.uid(), kind: 'move', from: k, to: 'fund', amount: a, date: today(), text: `העברה מ${member(v).name}`, cat: 'העברה', by: myUid(), src: 'manual', ts: Date.now() })); toast('עבר ליעדי המשפחה'); }); },
  bought: (id) => { const g = D.fam.goals.find((x) => x.id === id), K = kind(g), who = member(g.who) ? g.who : null, x = C.goalView(D.fam, bal(), who, today()).items.find((y) => y.g.id === id), have = x ? x.have : 0, save = K === KINDS.keep;
    dialog(`<h2>${esc(g.name)}</h2><label><span>${K.ask}</span><input name="amount" inputmode="decimal" value="${x?.full || K === KINDS.buy ? g.target : Math.floor(have) || ''}"></label><p class="mut">נצברו ליעד ${nis(have)}${g.paid ? `, ו${K.paid} ${nis(g.paid)}` : ''}. הסכום יורד מ${esc(destName(C.fundKey(who)))}.</p><button class="btn" value="all">${K.all}</button><button class="btn soft" value="part">${K.part}</button><button class="link" value="no" style="text-align:center">ביטול</button>`, (f, v) => {
      const a = toNum(f.get('amount')); if (!a) { toast('חסר סכום'); return false; } const done = v === 'all' || (!save && a >= g.target), had = bal()['goal:' + id] || 0;
      commit({ to: C.fundKey(who), amount: a, cat: g.name }, { src: 'manual', al: { [id]: -Math.min(had, a) }, goal: id, part: !done && !save });
      S.patchFam({ goals: D.fam.goals.map((y) => (y.id !== id ? y : done ? { ...y, done: true } : save ? y : { ...y, target: Math.round((y.target - a) * 100) / 100, paid: (y.paid || 0) + a })) }); if (done) setTimeout(() => party(K.yay, `היעד ״${esc(D.fam.goals.find((y) => y.id === id)?.name || '')}״ הושג`), 100); else toast('נרשם, ממשיכים'); }); },
  look: () => pickLook(),
  ape: (id) => buildApe(id), av: (v) => { const [k, n] = v.split(':'); U.av.a[k] = Number(n); drawApe(); },
  notify: () => askNotify(), noask: () => { store('kofif.noask', true); render(); },
  close: (v) => { U.closing = v; go('close'); },
  cover: (v) => { const [id, k] = v.split('|'), start = U.closing, by = D.fam.cover?.start === start ? D.fam.cover.by || {} : {}; S.patchFam({ cover: { start, by: { ...by, [id]: k } } }); render(); },
  doclose: () => { const { c, al: used, ready } = gaps(U.closing); if (!ready) return; const b = bal(), al = { ...used }; for (const [g, n] of Object.entries(used)) b['goal:' + g] = (b['goal:' + g] || 0) + n; b.fund += c.net; for (const [k, n] of Object.entries(c.own)) b['fund:' + k] = (b['fund:' + k] || 0) + n;
    for (const who of [null, ...Object.keys(c.own)]) for (const [g, n] of Object.entries(C.allot(D.fam, b, who, today()))) al[g] = Math.round(((al[g] || 0) + n) * 100) / 100;
    S.setWeek(U.closing, { ...c, al, at: Date.now() }); S.patchFam({ cover: null }); const all = c.net + Object.values(c.own).reduce((a, n) => a + n, 0); toast(all > 0 ? `${nis(Math.round(all))} נכנסו ליעדים` : 'השבוע נסגר'); const more = C.openWeeks(D.fam, { ...D.weeks, [U.closing]: c }, today()); if (more.length) return A.close(more[0]); const x = C.recap(D.fam, D.txs, { ...D.weeks, [U.closing]: c }, U.closing, today()); go('week'); if (!x.over.length) setTimeout(() => party(x.streak > 1 ? `${x.streak} שבועות ברצף בלי חריגה!` : 'שבוע בלי חריגה!', all > 0 ? `${nis(Math.round(all))} נכנסו ליעדים שלכם` : 'כל הכבוד לכולם'), 100); },
  me: (v) => S.setMe(v), addperson: (k) => dialog(`<h2>מי מצטרף?</h2><label><span>שם</span><input name="name" maxlength="20"></label><div class="row"><button class="btn grow" value="ok">הוספה</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { const n = f.get('name').trim(); if (!n) return false; S.patchFam({ people: [...D.fam.people, { id: C.uid(), name: n, kind: k, amount: 0 }] }); }),
  rmperson: (v) => { const p = member(v); if (D.txs.some((t) => t.to === 'person:' + v)) return toast('יש לו הוצאות רשומות, אז אי אפשר להסיר'); ask(`להסיר את ${esc(p.name)}?`, 'התקציב האישי, ההכנסות והמזונות שלו יוסרו מהחישוב.', 'הסרה', () => S.patchFam({ people: D.fam.people.filter((x) => x.id !== v), incomes: D.fam.incomes.filter((x) => x.who !== v), bills: D.fam.bills.filter((x) => x.who !== v) }), true); },
  invite: (v) => { const p = member(v); dialog(`<h2>מזמינים את ${esc(p.name)}</h2><p>בתור מה?</p><button class="btn" value="parent">הורה: רואה ומשנה הכול</button><button class="btn soft" value="child">ילד/ה: רואה הכול, רושם/ת את שלו</button><button class="btn soft" value="view">צפייה בלבד</button><button class="link" value="no" style="text-align:center">ביטול</button>`, (f, role) => { tryIt(async () => { const i = await S.invite(v, role); dialog(`<h2>ההזמנה מוכנה</h2><p>לשימוש חד־פעמי, ותקפה ל־48 שעות. שולחים רק ל${esc(p.name)}.</p><div class="card mint code">${i.code.slice(0, 5)} ${i.code.slice(5)}</div><button class="btn" value="send">שליחת קישור</button><button class="link" value="no" style="text-align:center">סגירה</button>`, () => { share(`הזמנה להצטרף לתקציב של ${D.fam.name} בקופיף`, i.url); }); }, 'לא הצלחתי ליצור הזמנה'); }); },
  kick: (u) => ask('לנתק את החיבור?', 'האדם הזה לא יראה יותר את התקציב. ההוצאות שרשם נשארות.', 'ניתוק', () => { S.removeMember(u).catch(() => toast('לא הצליח')); }, true), leave: () => ask('לעזוב את המשפחה?', 'לא תראו יותר את התקציב. כדי לחזור צריך הזמנה חדשה.', 'עזיבה', () => { S.removeMember(D.user.uid).catch(() => toast('לא הצליח')); }, true),
  wipe: () => dialog(`<h2>למחוק את כל התקציב?</h2><p>כל ההוצאות, הקופות והשבועות יימחקו${shared() ? ' לכל המשפחה' : ''}. אי אפשר לשחזר.</p><label><span>כדי לאשר, כותבים: מחיקה</span><input name="sure" autocomplete="off"></label><div class="row"><button class="btn danger grow" value="ok">מחיקת הכול</button><button class="btn soft" value="no">ביטול</button></div>`, (f) => { if (f.get('sure').trim() !== 'מחיקה') { toast('כותבים: מחיקה'); return false; } tryIt(() => S.deleteFamily(), 'המחיקה לא הצליחה'); }),
  sharelink: () => share('קופיף: תקציב שבועי לכל המשפחה. פותחים משפחה משלכם ומתחילים', location.origin + location.pathname), install: () => { if (installEvent) { installEvent.prompt(); installEvent = null; } else dialog(`<h2>הוספה למסך הבית</h2><p>${S.isIOS ? 'בספארי: לוחצים על כפתור השיתוף, ואז על ״הוספה למסך הבית״.' : 'בתפריט הדפדפן (שלוש הנקודות) בוחרים ״התקנת האפליקציה״ או ״הוספה למסך הבית״.'}</p><button class="btn" value="no">הבנתי</button>`, () => {}); }
};
let installEvent = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (document.activeElement?.dataset?.c) document.activeElement.blur(); U.leaveAs = D.ready && history.state?.k === 's' ? snap() : null; A[b.dataset.a](b.dataset.v, b); U.leaveAs = null; mark(); });
document.addEventListener('input', (e) => { const t = e.target; if ('share' in t.dataset) { t.closest('.card').querySelector('p').textContent = `מכל 100 ₪ שנשארו בסוף השבוע: ${100 - t.value} ל${member(U.pot).name}, ${t.value} למשפחה`; return; } dirty = t.id; if (t.id === 'qtext') { U.text = t.value; U.miss = ''; U.heard = ''; if (!U.text) U.voice = false; U.undo = null; U.sect = U.dest = U.bill = null; $('#result').innerHTML = result(); } else if (t.dataset.k) { const r = t.dataset.k.split('.'); let o = U; for (const k of r.slice(0, -1)) o = o[k]; o[r.at(-1)] = t.value; } });
document.addEventListener('change', (e) => { const t = e.target; dirty = null; if ('share' in t.dataset) { const id = U.pot; S.patchFam({ people: D.fam.people.map((x) => (x.id === id ? { ...x, give: Number(t.value) } : x)) }); return void toast('יחול מסגירת השבוע הבאה'); } if (t.dataset.c && D.fam) { let v = t.value.trim(); if ('n' in t.dataset) v = toNum(v); else if (!v && t.tagName !== 'SELECT') return render(); if (t.dataset.c === 'newcar') S.patchFam({ cars: [{ id: C.uid(), name: v }] }); else setPath(t.dataset.c, v); } else if (t.dataset.a2) { U[t.dataset.a2] = t.type === 'checkbox' ? t.checked : t.value; if (t.dataset.a2 === 'bill') U.dest = 'bills'; $('#result').innerHTML = result(); } });
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; if (e.target.id === 'qtext') { e.preventDefault(); saveDraft(U.voice ? 'voice' : 'text', U.secret); } else if (e.target.dataset?.c) e.target.blur(); });

// ---- עדכונים מהנתונים ----
let offered = false, kept = new Set();
function upkeep() {
  if (!D.fam || !parent() || (shared() && !D.synced)) return;
  if (shared() && navigator.onLine === false) return;
  const miss = C.monthly(D.fam).income ? C.missingDeposits(D.fam, D.txs, today()).filter((d) => !kept.has(d.id)) : []; if (miss.length) { miss.forEach((d) => kept.add(d.id)); S.putTx(miss); }
  const b = C.rollBase(D.fam, D.txs, D.weeks, today()); if (b && b.date !== D.fam.base?.date) S.patchFam({ base: b });
}
function syncDeposit() { // כל עוד החודש לא התחלף, שינוי בתקציב מעדכן את ההפקדה שלו
  if (!D.fam || !parent() || (shared() && !D.synced)) return; const m = C.monthly(D.fam), t = D.txs.find((x) => x.id === 'dep-' + today().slice(0, 7)); if (!t) return; const { fund = 0, fix } = C.fixPart(D.fam, D.txs.filter((x) => x !== t), t.date); if (t.bills !== m.sinking || t.ev !== D.fam.potM.ev || t.fix !== fix || (t.fund || 0) !== fund || t.saving !== D.fam.saving) S.putTx({ ...t, bills: m.sinking, ev: D.fam.potM.ev, fix, fund, saving: D.fam.saving });
}
// הקוד נשמר בצד, כדי שלא ילך לאיבוד בזמן הכניסה עם Google
const keepCode = (c) => { try { if (c) sessionStorage.setItem('kofif.join', c); else sessionStorage.removeItem('kofif.join'); } catch { /* בלי אחסון */ } };
function fromHash() {
  const h = location.hash.slice(1); if (!h) return; const [k, v] = [h.split('=')[0], decodeURIComponent(h.slice(h.indexOf('=') + 1))];
  if (k === 'join') { U.code = S.cleanCode(v); keepCode(U.code); history.replaceState(history.state, '', location.pathname + location.search); if (D.fam && shared()) toast('כבר יש לך משפחה. כדי להצטרף לאחרת צריך קודם לעזוב'); }
  if (k === 'sms') { U.shared = v; history.replaceState(history.state, '', location.pathname + location.search); } if (k === 'close') { U.asked = null; U.screen = 'week'; history.replaceState(history.state, '', location.pathname + location.search); if (D.fam) onData(); } if (k === 'smsauto') { U.screen = 'smsauto'; history.replaceState(history.state, '', location.pathname + location.search); } if (k === 'quick') { U.screen = 'quick'; history.replaceState(history.state, '', location.pathname + location.search); }
}
let invTried = null;
// ---- התראות ----
// כל טלפון שומר רק על מי שמחובר בו. האחוזים נבדקים כשנרשמת הוצאה או כשמגיע עדכון, ותזכורת סוף השבוע נשלחת מהרקע (sw.js)
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { /* בלי אחסון */ } return null; };
const canNotify = () => 'Notification' in window, notifyOn = () => canNotify() && Notification.permission === 'granted' && store('kofif.notify') === true;
async function notify(title, body, tag, go_) {
  if (!notifyOn()) return; const o = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'he', dir: 'rtl', data: { go: go_ } };
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.showNotification(title, o); else new Notification(title, o); } catch (e) { console.warn(e); }
}
async function askNotify() {
  if (!canNotify()) return toast(/iPhone|iPad/.test(navigator.userAgent) ? 'באייפון: קודם מוסיפים את קופיף למסך הבית' : 'הדפדפן הזה לא תומך בהתראות');
  if (notifyOn()) { store('kofif.notify', false); S.pushOff(); U.push = null; toast('ההתראות כבויות'); return render(); }
  const ok = await Notification.requestPermission(); store('kofif.notify', ok === 'granted'); store('kofif.noask', true); render(); if (ok !== 'granted') return toast('ההתראות חסומות. אפשר לאשר בהגדרות הדפדפן');
  background(); notify('ההתראות פועלות', 'נעדכן ב־50%, ב־90%, ובסוף שבוע עם חריגה.', 'kofif-on', 'week');
}
async function background() { joinPush(); try { const reg = await navigator.serviceWorker?.ready; if (reg?.periodicSync) await reg.periodicSync.register('kofif-week', { minInterval: 6 * 3600 * 1000 }); } catch { /* רק באפליקציה מותקנת באנדרואיד */ } }
// רישום אצל השירות, כדי שהתראות יגיעו גם כשקופיף סגור. בלי ענן נשארות ההתראות מהמכשיר עצמו
async function joinPush() { if (!notifyOn() || !shared() || !D.synced || U.push === D.fam?.id) return; U.push = D.fam.id; try { const reg = await navigator.serviceWorker?.ready; await S.pushOn(reg); } catch (e) { U.push = null; console.warn('push', e); } }
function watch() {
  joinPush();
  if (!D.fam || !D.me || (shared() && !D.synced)) return; const w = week(), r = w.rows.find((x) => x.id === D.me); if (!r) return;
  const lvl = !(r.budget > 0) ? 0 : r.left < 0 ? 100 : r.spent >= r.budget * 0.9 ? 90 : r.spent >= r.budget * 0.5 ? 50 : 0, key = D.me + w.start, old = store('kofif.level') || {}, was = old.key === key ? old.lvl : 0;
  if (lvl !== was || old.key !== key) store('kofif.level', { key, lvl });
  if (lvl > was) { const left = nis(Math.max(0, Math.round(r.left))), days = w.daysLeft === 1 ? 'היום האחרון בשבוע' : `עוד ${w.daysLeft} ימים לסוף השבוע`, [t, b] = lvl === 100 ? [`חרגת ב־${nis(Math.round(-r.left))}`, 'בסוף השבוע תבחרו מאיפה להשלים.'] : [`הגעת ל־${Math.floor((r.spent / r.budget) * 100)}% מהתקציב השבועי`, `נשארו ${left}, ${days}.`]; notify(t, b, 'kofif-level', 'week'); setTimeout(() => toast(`${t}. ${lvl === 100 ? '' : 'נשארו ' + left}`), 900); }
  // לתזכורת של סוף השבוע: רק הסכומים שצריך, נשמר במכשיר
  const late = C.openWeeks(D.fam, D.weeks, today())[0] || w.start, v = late === w.start ? w : C.weekView(D.fam, D.txs, D.weeks, late, today()), over = (id) => Math.max(0, Math.round(-(v.rows.find((x) => x.id === id)?.left || 0)));
  const state = JSON.stringify({ end: v.end, start: late, me: over(D.me), home: parent() ? over('home') : 0, parent: parent(), on: notifyOn() }); if (state !== watch.last && 'caches' in window) { watch.last = state; caches.open('state').then((c) => c.put('kofif-week', new Response(state))).catch(() => {}); }
}
function onData() {
  if (D.error) toast(D.error); if (!D.ready) return; if (D.fam) C.splitTransit(D.fam);
  if (D.fam && U.shared && D.synced !== false) { const t = U.shared; U.shared = null; U.screen = 'inbox'; if (!readSms(t)) toast('לא מצאתי חיוב חדש בהודעה'); }
  if (D.user && !D.fam && U.code && invTried !== U.code) { invTried = U.code; A.lookup(); }
  const copy = D.user && !D.fam && !offered && S.hasCloud && !U.code && S.localCopy();
  if (copy?.fam) { offered = true; ask('להעביר את התקציב מהמכשיר?', `כבר התחלתם תקציב במכשיר הזה (${esc(copy.fam.name)}). אפשר להמשיך איתו בחשבון המשותף.`, 'העברה', () => { tryIt(async () => { await S.createCloud(copy.fam, copy.me, copy); S.wipeLocal(); }, 'ההעברה לא הצליחה'); }); }
  autoBackup(); takeAll(); upkeep(); syncDeposit(); later(); watch(); if (D.fam && parent() && D.synced !== false && U.asked !== C.weekOf(today())) { const late = C.openWeeks(D.fam, D.weeks, today()); if (late.length && U.screen === 'week' && !$('#dlg').open) { U.asked = C.weekOf(today()); A.close(late[0]); } }
}
let day = today(); const newDay = () => { if (!document.hidden && day !== today()) { day = today(); onData(); } }; document.addEventListener('visibilitychange', newDay); setInterval(newDay, 60000); navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.go === 'close' && D.fam) { const late = C.openWeeks(D.fam, D.weeks, today()); if (late.length) A.close(late[0]); else go('week'); } }); if (notifyOn()) background();
try { U.code = sessionStorage.getItem('kofif.join') || ''; } catch { /* בלי אחסון */ }
fromHash(); addEventListener('hashchange', () => { fromHash(); onData(); });
if (!history.state?.k) history.replaceState({ k: 'door' }, '');
// הרישום הראשון נוסף רק אחרי נגיעה: הדפדפן מדלג על רישום שנוסף בלי פעולה של המשתמש
addEventListener('click', () => { if (D.ready && history.state?.k === 'door' && !U.exit) history.pushState(snap(1), ''); }, true);
let skip = false; const stay = () => { U.exit = false; skip = true; history.go(1); };
addEventListener('popstate', (e) => {
  if (skip) { skip = false; return; } if (unwind) { unwind = false; const now = snap(2); history.replaceState({ ...snap(1), screen: 'week' }, ''); if (U.screen !== 'week') history.pushState(now, ''); return; } const t = e.state, d = $('#dlg'); if (!t?.k) return;
  if (d.open) { d.close('no'); skip = true; return history.go(1); } // קודם סוגרים את החלון הפתוח
  if (t.k === 'door') { U.exit = true; dialog('<h2>לצאת מקופיף?</h2><div class="row"><button class="btn grow" value="no">להישאר</button><button class="btn soft" value="out">יציאה</button></div>', () => { U.exit = false; U.out = true; history.back(); setTimeout(() => { window.close(); setTimeout(() => { U.out = false; if (!document.hidden) toast('אפשר לסגור את החלון'); }, 400); }, 300); }); return; }
  Object.assign(U, { who: t.who, pot: t.pot, closing: t.closing, open: t.open, month: t.month, payb: t.payb }); let to = t.screen; if (to === 'close' && (!D.fam || !C.openWeeks(D.fam, D.weeks, today()).includes(t.closing))) to = 'week'; show(to); scrollTo(0, t.at || 0);
});
$('#dlg').addEventListener('close', () => { if (U.exit && !U.out) stay(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(console.error); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('קופיף התעדכן. הגרסה החדשה תופיע בפתיחה הבאה'); }); }
// עדכון לבד: כשעלתה גרסה חדשה טוענים אותה, אבל לא באמצע הקלדה, חלון פתוח או הוצאה שלא נשמרה
let fresh = null;
const idle = () => !$('#dlg').open && !U.busy && !U.rec && !U.text.trim() && !U.inbox.length && !$('#sms')?.value && D.fam && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
function takeUpdate() {
  if (!fresh || !idle()) return; let last = ''; try { last = sessionStorage.getItem('kofif.updated') || ''; } catch { return; }
  const [v, at] = last.split('|'); if (v === fresh && Date.now() - Number(at) < 90000) return; // ניסינו עכשיו וקיבלנו עדיין את הישנה: מנסים שוב אחרי דקה וחצי, בלי לולאה
  sessionStorage.setItem('kofif.updated', fresh + '|' + Date.now()); sessionStorage.setItem('kofif.screen', JSON.stringify([U.screen === 'paybill' ? 'bills' : U.screen === 'tidy' ? 'bills' : ['close', 'person'].includes(U.screen) ? 'week' : U.screen, U.open])); location.reload();
}
async function checkUpdate() {
  if (document.hidden || navigator.onLine === false) return;
  try { const t = await (await fetch('js/config.js', { cache: 'no-store' })).text(), v = t.match(/VERSION = '([^']+)'/)?.[1]; if (v && v !== VERSION) fresh = v; } catch { return; } takeUpdate();
}
try { const b = JSON.parse(sessionStorage.getItem('kofif.screen')); if (b) { sessionStorage.removeItem('kofif.screen'); [U.screen, U.open] = b; if ((sessionStorage.getItem('kofif.updated') || '').split('|')[0] === VERSION) setTimeout(() => toast('קופיף התעדכן'), 1200); } } catch { /* בלי אחסון */ }
document.addEventListener('visibilitychange', checkUpdate); setInterval(checkUpdate, 120000); setInterval(takeUpdate, 5000); setTimeout(checkUpdate, 4000);
S.connect(onData);

document.addEventListener('toggle', (e) => { if (e.target.dataset?.adv !== undefined && e.target.isConnected) U.adv = e.target.open; }, true);
