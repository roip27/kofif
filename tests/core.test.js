import test from 'node:test';
import { kindOf } from '../js/kinds.js';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
import * as P from '../js/parse.js';

const fam = () => {
  const f = C.newFamily({ name: 'בדיקה', today: '2027-01-03', people: [{ id: 'a', name: 'אבא', amount: 500 }, { id: 'b', name: 'אמא', amount: 500 }, { id: 'c', name: 'הילדה', amount: 100 }] });
  f.incomes = [{ id: 'i', name: 'x', amount: 24000 }]; f.saving = 3000; f.potM = { ev: 600, fix: 550 };
  const set = { 'משכנתא או שכירות': 5200, חשמל: 960, מים: 320, ארנונה: 7440, אינטרנט: 100, טלוויזיה: 90, נטפליקס: 50, 'גן ובית ספר': 300, צהרון: 800, חוגים: 300, 'מקיף או צד ג': 3600, 'ביטוח בריאות': 350, 'ביטוח חיים': 250 };
  f.bills.forEach((b) => { b.amount = set[b.name] || 0; });
  f.shared = f.shared.filter((x) => x.id !== 'transit'); f.shared.push({ id: 'fun', name: 'בילויים', amount: 0 }); [900, 250, 250].forEach((n, i) => { f.shared[i].amount = n; });
  return f;
};
const out = (to, amount, date = '2027-01-04', x = {}) => ({ id: C.uid(), kind: 'out', to, amount, date, by: 'u', src: 'text', ...x });

test('חודש ושבוע', () => { const m = C.monthly(fam()); assert.deepEqual([m.bills, m.sinking, m.free, m.week, m.rest], [9000, 1560, 10850, 2503, 3]); });
test('שבוע מתחיל בראשון, גם סביב שעון קיץ', () => { assert.equal(C.weekOf('2027-01-01'), '2026-12-27'); assert.equal(C.daysBetween('2027-03-20', '2027-04-03'), 14); assert.equal(C.addMonths('2027-01-31', 1), '2027-02-28'); });
test('שבוע ראשון חלקי', () => { const f = fam(); f.start = '2027-01-01'; const v = C.weekView(f, [], {}, '2026-12-27', '2027-01-01'); assert.equal(v.rows[1].budget, Math.round(500 * 2 / 7)); assert.equal(v.pace, 0.5); });
test('סגירה: כיסוי מהחיסכון ומהשבוע הבא', () => {
  const f = fam(), tx = [out('shared:super', 1120), out('person:a', 545), out('person:b', 310), out('person:c', 60)], v = C.weekView(f, tx, {}, '2027-01-03', '2027-01-10');
  assert.equal(v.left, 465); const s = C.closing(v, 'save'), n = C.closing(v, 'next'); assert.deepEqual([s.net, s.own, s.over, n.net, n.own, n.carry], [280, { a: -45, b: 190, c: 40 }, 45, 280, { a: 0, b: 190, c: 40 }, { a: 45 }]);
  assert.equal(s.net + s.own.a + s.own.b + s.own.c, v.left); // שום שקל לא הולך לאיבוד
  const W = { '2027-01-03': s }, give = { id: 'g', kind: 'move', from: 'fund:b', to: 'fund', amount: 100, date: '2027-01-11' }, buy = out('fund:b', 30, '2027-01-11'); assert.deepEqual(C.balances(f, [give, buy], W), { bills: 0, ev: 0, fix: 0, fund: 380, 'fund:a': -45, 'fund:b': 60, 'fund:c': 40 });
  f.base = { date: '2027-01-10', ...C.balances(f, [], W) }; assert.equal(C.balances(f, [give, buy], W)['fund:b'], 60); f.people.splice(1, 1); const z = C.balances(f, [give, buy], W); assert.deepEqual([z.fund, 'fund:b' in z], [440, false]); assert.equal(C.average(W, 8, 'c'), 40);
  const nx = C.weekView(f, tx, { '2027-01-03': n }, '2027-01-10', '2027-01-10'); assert.equal(nx.rows[1].budget, 455);
});
test('חלק מהחיסכון האישי למשפחה', () => {
  const f = fam(), tx = [out('shared:super', 1120), out('person:a', 545), out('person:b', 310), out('person:c', 60)]; f.people[1].give = 25; f.people[0].give = 50;
  const q = C.closing(C.weekView(f, tx, {}, '2027-01-03', '2027-01-10'), 'save'); assert.deepEqual([q.net, q.own], [327.5, { a: -45, b: 142.5, c: 40 }]); assert.equal(q.net + q.own.a + q.own.b + q.own.c, 465);
});
test('כל מי שחרג משלים ממקור אחר', () => {
  const f = fam(), tx = [out('shared:super', 1500), out('person:a', 545), out('person:b', 520)], v = C.weekView(f, tx, {}, '2027-01-03', '2027-01-10'), q = C.closing(v, { home: 0, a: 45, b: 5 });
  assert.deepEqual([q.net, q.own, q.carry], [0, { a: -45, b: -5, c: 100 }, { home: 100, b: 15 }]); const n = C.weekView(f, tx, { '2027-01-03': q }, '2027-01-10', '2027-01-10').rows; assert.deepEqual(n.map((x) => x.budget), [1300, 500, 485, 100]);
});
test('שינוי תקציב לא משנה שבוע סגור', () => { const f = fam(), c = C.closing(C.weekView(f, [], {}, '2027-01-03', '2027-01-10'), 'save'); f.people[0].amount = 900; assert.equal(C.weekView(f, [], { '2027-01-03': c }, '2027-01-03', '2027-01-10').rows[1].budget, 500); });
test('קופות', () => {
  const f = fam(), deps = C.missingDeposits(f, [], '2027-02-10'); assert.deepEqual(deps.map((d) => d.id), ['dep-2027-01', 'dep-2027-02']); assert.equal(deps[0].date, '2027-01-03');
  const mort = f.bills[0], el = f.bills[1], tx = [...deps, out('bills', 960, '2027-01-05', { eff: C.billEffect(el, 960) }), out('bills', 5250, '2027-01-05', { eff: C.billEffect(mort, 5250) }), out('fix', 350), { ...out('fund', 200), kind: 'in' }];
  assert.deepEqual(C.balances(f, tx, { '2027-01-03': { net: 465 } }), { bills: 3120 - 960 - 50, ev: 1200, fix: 750, fund: 665 });
});
test('קיבוע יתרות לא משנה אותן', () => {
  const f = fam(), weeks = {}, tx = [...C.missingDeposits(f, [], '2027-09-15')];
  for (let w = '2027-01-03'; w < '2027-09-12'; w = C.addDays(w, 7)) { weeks[w] = { net: 100 }; tx.push(out('ev', 10, w)); }
  const before = C.balances(f, tx, weeks), base = C.rollBase(f, tx, weeks, '2027-09-15'); assert.ok(base); f.base = base;
  assert.deepEqual(C.balances(f, tx.filter((t) => t.date >= base.date), weeks), before); assert.deepEqual(C.missingDeposits(f, tx.filter((t) => t.date >= base.date), '2027-09-15'), []); assert.deepEqual(C.openWeeks(f, weeks, '2027-09-15'), []);
});
test('יעדים: חלוקה חכמה, כסף ששויך נשאר, עודף עובר הלאה', () => {
  const f = fam(), T = '2027-01-03'; f.goals = [{ id: 'x', name: 'קרוב', target: 1000, due: '2027-03-14' }, { id: 'y', name: 'רחוק', target: 10400 }, { id: 'z', name: 'שלי', target: 300, who: 'b' }];
  let v = C.goalView(f, { fund: 0 }, null, T); assert.deepEqual(v.items.map((x) => x.pct), [50, 50]); assert.equal(Math.round(C.needOf(f.goals[0], 0, T)), 100); assert.equal(v.manual, false);
  f.goals[0].due = '2027-02-07'; assert.deepEqual(C.goalView(f, { fund: 0 }, null, T).items.map((x) => x.pct), [67, 33]);
  f.goals[0].pct = 80; f.goals[1].pct = 20; let b = { fund: 500 }; assert.deepEqual(C.allot(f, b, null, T), { x: 400, y: 100 });
  b = { fund: 500, 'goal:x': 400, 'goal:y': 100 }; f.goals[0].pct = 0; f.goals[1].pct = 100; v = C.goalView(f, b, null, T); assert.deepEqual(v.items.map((x) => x.have), [400, 100]); // שינוי אחוזים לא מזיז כסף
  b.fund = 700; assert.deepEqual(C.allot(f, b, null, T), { y: 200 }); f.goals[0].pct = 90; f.goals[1].pct = 10; b.fund = 1500; assert.deepEqual(C.allot(f, b, null, T), { x: 600, y: 400 }); // היעד הקרוב מתמלא והשאר עובר
  assert.deepEqual(C.allot(f, { 'fund:b': 500 }, 'b', T), { z: 300 }); assert.equal(C.goalView(f, { 'fund:b': 500, 'goal:z': 300 }, 'b', T).free, 200);
  v = C.goalView(f, { fund: 250, 'goal:x': 400, 'goal:y': 100 }, null, T); assert.deepEqual(v.items.map((x) => x.have), [200, 50]); assert.deepEqual(C.allot(f, { fund: 450, 'goal:x': 400, 'goal:y': 100 }, null, T), {}); // קודם סוגרים חוסר
  for (const l of [[50, 50], [34, 33, 33], [100, 0, 0], [0, 0]]) for (const n of [0, 35, 100]) { const q = C.setPct(l, 0, n); assert.equal(q.reduce((a, x) => a + x, 0), 100); assert.equal(q[0], n); }
  assert.deepEqual(C.balances(f, [{ id: '1', kind: 'al', to: 'fund', amount: 5, al: { x: 5 }, date: T }], { [T]: { net: 50, al: { x: 20, y: 30 } } }), { bills: 0, ev: 0, fix: 0, fund: 50, 'goal:x': 25, 'goal:y': 30 });
});
test('כפילות', () => {
  const a = out('shared:super', 412, '2027-01-04'); assert.ok(C.findDuplicate(out('person:a', 412, '2027-01-05', { src: 'sms', sig: 's' }), [a])); assert.equal(C.findDuplicate(out('shared:super', 412, '2027-01-04'), [a]), null);
  assert.ok(C.findDuplicate(out('shared:super', 412, '2027-01-04', { by: 'z' }), [a])); assert.equal(C.findDuplicate(out('person:a', 412, '2027-01-09', { src: 'sms' }), [a]), null);
});
test('משפטים', () => {
  const f = fam(), u = (t) => { const r = P.understand(t, f, 'a'); return [r.amount, r.to, r.billId ? f.bills.find((b) => b.id === r.billId).name : null]; };
  assert.deepEqual(u('קניתי קפה ב־16 שקל'), [16, 'person:a', null]); assert.deepEqual(u('סופר 230'), [230, 'shared:super', null]); assert.deepEqual(u('תיקון מזגן 350'), [350, 'fix', null]);
  assert.deepEqual(u('מתנה לחתונה 500'), [500, 'ev', null]); assert.deepEqual(u('שילמתי לחברת החשמל 1,240.50 ש"ח'), [1240.5, 'bills', 'חשמל']); assert.deepEqual(u('חשמלאי 400'), [400, 'fix', null]);
  assert.deepEqual(u('ביטוח רכב 3600'), [3600, 'bills', 'מקיף או צד ג']); assert.deepEqual(u("ביטוח צד ג' 1200"), [1200, 'bills', 'מקיף או צד ג']); assert.deepEqual(u('ביטוח חובה 1500'), [1500, 'bills', 'ביטוח חובה']);
  assert.deepEqual(u('מוסך 900'), [900, 'bills', 'טיפולים']); assert.deepEqual(u('תיקון רכב 700'), [700, 'bills', 'טיפולים']); assert.deepEqual(u('טסט 1300'), [1300, 'bills', 'אגרת טסט']); assert.deepEqual(u('טעינה חשמלית 45'), [45, 'shared:car', null]); assert.deepEqual(u('ביטוח בריאות 350'), [350, 'bills', 'ביטוח בריאות']); assert.deepEqual(u('תדלקתי ב-200'), [200, 'shared:car', null]); assert.deepEqual(u('קפה עשרים ושלוש שקל'), [23, 'person:a', null]);
  assert.deepEqual(u('2 קפה 32'), [32, 'person:a', null]); assert.deepEqual(u('משכנתא 5200'), [5200, 'bills', 'משכנתא או שכירות']); assert.equal(P.understand('גרביים 30', f, 'a').sure, false);
  assert.deepEqual(u('צעצוע 60'), [60, 'person:a', null]); assert.equal(u('מסעדה 200')[1], 'shared:fun'); f.shared[2].amount = 0; assert.equal(u('מסעדה 200')[1], 'person:a'); f.shared.splice(2, 1); assert.equal(u('סרט 90')[1], 'person:a'); f.people[2].kind = 'child'; assert.equal(u('מתנה להילדה 50')[1], 'person:a'); assert.equal(u('מתנה לילדים 50')[1], 'person:a'); assert.equal(u('מתנה לחתונה 50')[1], 'ev'); assert.deepEqual(u('סופר פארם 80'), [80, 'shared:super', null]); assert.deepEqual(u('אוטובוס 8'), [8, 'shared:car', null]); assert.deepEqual(u('מתנה ליום הולדת 120'), [120, 'ev', null]);
  f.shared.push({ id: 'kids', name: 'ילדים', amount: 0 }, { id: 'health', name: 'בריאות', amount: 0 }); assert.deepEqual(u('לגו 60'), [60, 'person:a', null]); assert.equal(u('חיתולים 60')[1], 'shared:kids'); assert.deepEqual(u('סופר פארם 80'), [80, 'shared:health', null]); assert.deepEqual(u('סופר 80'), [80, 'shared:super', null]);
  f.bills.push({ id: 'q', group: 'kids', name: 'שיעורים פרטיים', amount: 400, freq: 1, due: '' }); assert.equal(u('שיעורים פרטיים 150')[1], 'bills'); assert.equal(u('משחק שולחן 50')[1], 'person:a');
  f.learn.גרביים = { to: 'person:c', cat: 'גרביים' }; assert.equal(P.understand('גרביים 30', f, 'a').to, 'person:c'); assert.equal(P.understand('constructor 5', f, 'a').to, 'person:a');
});
test('עוזרת בית: שעות, שבוע בלי, שבוע כפול', () => {
  const f = fam(); f.shared.push({ id: 'clean', name: 'עוזרת בית', amount: 120, rate: 60, roll: true });
  for (const [t, n] of [['עוזרת 3 שעות', 180], ['עוזרת שעתיים', 120], ['העוזרת באה ל4 שעות', 240], ['עוזרת שלוש שעות', 180], ['עוזרת שעתיים וחצי', 150], ['עוזרת 3 וחצי שעות', 210], ['עוזרת 200 ל-3 שעות', 200], ['עוזרת 3 שעות 190 שקל', 190], ['עוזרת 250', 250], ['ניקיון שעה', 60]]) { const r = P.understand(t, f, 'a'); assert.deepEqual([r.to, r.amount], ['shared:clean', n], t); }
  const u = (t) => P.understand(t, f, 'a'); assert.equal(u('חניה 3 שעות 20').amount, 20); assert.equal(u('חניה 3 שעות').amount, 0); assert.equal(u('רכבת 30').to, 'shared:car'); f.shared.push({ id: 'transit', name: 'תחבורה ציבורית', amount: 50 }); assert.equal(u('רכבת 30').to, 'shared:transit'); assert.equal(u('דלק 200').to, 'shared:car'); f.shared.pop();
  const out = (d, to, amount) => ({ id: d + to, kind: 'out', date: d, to, amount }), v = (txs, w, s) => C.weekView(f, txs, w, s, '2027-02-01'), home = (x) => x.rows[0];
  const w1 = v([out('2027-01-04', 'shared:super', 1200)], {}, '2027-01-03'), c1 = C.closing(w1, null); assert.deepEqual(c1.roll, { clean: 120 }); assert.equal(c1.under + 120, w1.left);
  const W = { '2027-01-03': c1 }, w2 = v([out('2027-01-11', 'shared:clean', 240)], W, '2027-01-10'), l = w2.lines.find((x) => x.id === 'clean'); assert.deepEqual([l.budget, l.spent, home(w2).budget], [240, 240, 1640]); assert.deepEqual(C.closing(w2, null).roll, {});
  assert.deepEqual(C.closing(v([out('2027-01-04', 'shared:super', 1480)], {}, '2027-01-03'), null).roll, { clean: 40 }); assert.deepEqual(C.closing(v([out('2027-01-04', 'shared:super', 1700)], {}, '2027-01-03'), 'save').roll, {});
  f.shared.pop(); assert.equal(home(v([], W, '2027-01-10')).budget, 1520); // קטגוריה שנמחקה: הכסף חוזר לבית ולא נעלם
});
test('דלק ותחבורה ציבורית בנפרד, בלי כפילות', () => {
  const f = { shared: [{ id: 'super', name: 'סופר', amount: 5 }, { id: 'car', name: 'דלק ותחב״צ', amount: 250 }, { id: 'fun', name: 'בילויים', amount: 0 }] }; C.splitTransit(C.splitTransit(f));
  assert.deepEqual(f.shared.map((x) => [x.id, x.name, x.amount]), [['super', 'סופר', 5], ['car', C.FUEL, 250], ['transit', 'תחבורה ציבורית', 0], ['fun', 'בילויים', 0]]);
  const rows = C.homeRows(f.shared).map((x) => x.id); assert.deepEqual(rows, ['super', 'car', 'transit', 'clean', 'kids', 'health', 'pets']);
  const g = { shared: [{ id: 'car', name: 'דלק ותחב״צ', amount: 0 }, { id: 'transit', name: 'תחבורה ציבורית', amount: 60 }] }; C.splitTransit(g); assert.equal(g.shared.length, 2); assert.equal(C.homeRows(g.shared)[0].id, 'transit');
});
test('ילדים: צורך מול מותרות', () => {
  const f = fam(); f.people[2].kind = 'child'; f.people[2].name = 'נגה'; const u = (t) => P.understand(t, f, 'a').to;
  assert.equal(u('צעצוע לנגה 60'), 'person:a'); assert.equal(u('נעליים לנגה 180'), 'person:a'); f.shared.push({ id: 'kids', name: 'צרכים של הילדים', amount: 50 });
  assert.equal(u('בגדים לילדה 180'), 'person:a'); assert.equal(u('ילקוט 250'), 'shared:kids'); assert.equal(u('לגו 90'), 'person:a'); assert.equal(u('איקאה 400'), 'person:a'); assert.equal(u('נעליים 300'), 'person:a'); assert.equal(u('מתנה לנגה 100'), 'person:a');
});
test('מי קנה', () => {
  const f = fam(); f.people = [{ id: 'a', name: 'רועי', kind: 'parent', amount: 0 }, { id: 'b', name: 'מעיין', kind: 'parent', amount: 0 }, { id: 'c', name: 'נגה', kind: 'child', amount: 0 }];
  const u = (t) => { const r = P.understand(t, f, 'a'); return [r.to, r.sure]; };
  for (const [t, to, sure] of [['קפה 16', 'person:a', true], ['מעיין קנתה קפה 16', 'person:b', true], ['מעין קפה 16', 'person:b', true], ['קפה 16 של מעיין', 'person:b', true], ['צעצוע לנגה 60', 'person:a', true], ['נעליים של נגה 200', 'person:a', true], ['נגה קנתה ארטיק 8', 'person:c', true], ['נוגה ארטיק 8', 'person:c', true], ['קפה 16 מהתקציב של נגה', 'person:c', true], ['מעיין קנתה בסופר 200', 'shared:super', true], ['גרביים 30', 'person:a', false], ['קפה עם מעיין 40', 'person:a', true]]) assert.deepEqual(u(t), [to, sure], t);
  assert.equal(P.understand('מעיין גרביים 30', f, 'a').cat, 'גרביים');
});
test('משוער ומדויק', () => {
  assert.equal(C.isEst({ freq: 2 }), true); assert.equal(C.isEst({ freq: 1 }), false); assert.equal(C.isEst({ freq: 1, est: true }), true); assert.equal(C.isEst({ freq: 12, est: false }), false);
  const h = [300, 400, 500, 600, 700, 800, 900].map((a) => ({ a })); assert.equal(C.learned({ freq: 2 }), null); assert.deepEqual(C.learned({ freq: 2, hist: h }), { amount: 650, n: 6 }); assert.deepEqual(C.learned({ freq: 12, hist: h }), { amount: 900, n: 1 }); assert.deepEqual(C.learned({ freq: 2, hist: h.slice(0, 1) }), { amount: 300, n: 1 }); assert.deepEqual(C.learned({ freq: 1, hist: h }), { amount: 900, n: 1 }); assert.equal(C.learned({ freq: 1, est: true, hist: h }).n, 7);
});
test('ציורים: ספרייה פתוחה לפי השם', async () => {
  const fs = await import('node:fs'), V = await import('../js/scenes.js'); assert.match(V.scene('טלסקופ'), /^<svg/); // בלי המילון: מתנה, בלי ליפול
  V.setPictures(JSON.parse(fs.readFileSync(new URL('../data/emoji-he.json', import.meta.url))));
  for (const [n, e] of [['טלסקופ', '🔭'], ['כדור פורח', '🎈'], ['חתול', '🐈'], ['גיטרה חדשה', '🎸'], ['לפיל', '🐘']]) assert.ok(V.scene(n).includes(e), n);
  for (const [n, k] of [['חופשה ביוון', 'beach'], ['אופניים חשמליים', 'bike'], ['ונצואלה', 'flight'], ['טיול לפורטוגל', 'flight'], ['אקווריום חדש', 'fish'], ['בלה בלה', null]]) assert.equal(V.sceneOf(n), k, n);
  for (const bad of ['<script>', '"><img src=x>', 'e:<b>']) { assert.ok(!/<script|<img|<b>/.test(V.scene(bad, bad))); }
});
test('קופת חשבונות קדימה', () => {
  const b = (amount, freq, due) => ({ id: due + amount, group: 'home', name: 'x', amount, freq, due }), f = { ...fam(), bills: [b(1200, 12, '2027-01-01'), b(600, 2, '2027-02-01')] }; // 100 + 300 בחודש
  assert.deepEqual(C.billsAhead(f, 400, '2027-01-15', 12), { need: 1000, when: '2027-01', lowAt: '2027-02' }); assert.equal(C.billsAhead(f, 1400, '2027-01-15', 12).need, 0); assert.equal(C.billsAhead({ ...f, bills: [] }, 0, '2027-01-15').need, 0);
});
test('סוג יעד לפי השם', async () => { const V = await import('../js/scenes.js'); for (const [n, k] of [['כיסוי מינוס', 'debt'], ['כיסוי המינוס בבנק', 'debt'], ['החזר הלוואה', 'debt'], ['חופשה ביוון', 'trip'], ['לונדון', 'trip'], ['בת מצווה לנגה', 'pay'], ['יישור שיניים', 'pay'], ['קרן חירום', 'keep'], ['טלסקופ', 'buy'], ['אופניים', 'buy']]) assert.equal(V.kindOf(n), k, n); });
test('פנסיה לעוזרת היא חשבון שנתי', () => {
  const f = fam(); f.shared.push({ id: 'clean', name: 'עוזרת בית', amount: 120, rate: 60 }); const u = (t) => { const r = P.understand(t, f, 'a'); return [r.to, r.billId, r.sure]; };
  assert.deepEqual(u('פנסיה לעוזרת 1500'), ['bills', null, false]); f.bills.push({ id: 'pn', group: 'home', name: 'פנסיה לעוזרת', amount: 1500, freq: 12, due: '' }); assert.deepEqual(u('שילמתי פנסיה לעוזרת 1500'), ['bills', 'pn', true]); assert.deepEqual(u('עוזרת 180'), ['shared:clean', null, true].map((x, i) => (i === 1 ? undefined : x)));
  f.shared.pop(); assert.notEqual(u('עוזרת 180')[1], 'pn');
});
test('בננות: כל אחת תקציב של יום', async () => { const { days } = await import('../js/apes.js'), sum = (l) => l.reduce((a, x) => a + x, 0);
  assert.deepEqual(days(350, 700), [1, 1, 1, 0.5, 0, 0, 0]); assert.equal(sum(days(700, 700)), 7); assert.equal(sum(days(-50, 700)), 0); assert.equal(days(-50, 700).length, 7); assert.deepEqual(days(200, 200, 2), [1, 1]); assert.deepEqual(days(0, 0), []); assert.deepEqual(days(698, 700), [1, 1, 1, 1, 1, 1, 1]); });
test('חריגה: בננה על הפנים, ורק בחריגה', async () => { const { ape, den, mark, splat } = await import('../js/apes.js');
  for (const f of [(l) => ape(0, '#ff9b85', l, 100, l < 0 ? 'over' : 'ok'), (l) => den('#7db8ff', l, 100, 'ok'), (l) => mark(l < 0)]) { assert.ok(f(-1).includes(splat)); assert.ok(!f(0).includes(splat)); } });
test('הקצאה: כמה מההכנסה תפוס ומה נשאר', () => { const f = (home, me) => ({ incomes: [{ amount: 10000 }], bills: [{ amount: 3000, freq: 1 }, { amount: 1200, freq: 12 }], saving: 900, potM: { ev: 100, fix: 100 }, shared: [{ amount: home }], people: [{ amount: me }] });
  let x = C.alloc(f(600, 300)); assert.deepEqual([x.bills, x.save, x.home, x.people, x.used, x.left, x.st, x.pct], [3100, 1100, 2600, 1300, 8100, 1900, 'free', 81]);
  x = C.alloc(f(1200, 300)); assert.deepEqual([x.left, x.st, x.pct, x.week], [-700, 'over', 107, -161.54]);
  const m = C.monthly(f(0, 0)); x = C.alloc(f(m.week, 0)); assert.deepEqual([x.st, x.pct], ['full', 100]); });
test('אירועים: כמה להפריש בחודש, ומתי לא יספיק', () => { const f = { potM: { ev: 200, fix: 0 }, evExtra: 100, events: [{ id: 'a', name: 'חתונה', due: '2027-03-01', amount: 800 }, { id: 'b', name: 'בר מצווה', due: '2027-07-01', amount: 1000 }, { id: 'c', due: '2027-02-01', amount: 9999, done: true }] };
  let p = C.eventPlan(f, 200, '2027-01-10'); assert.equal(p.need, 400); assert.deepEqual([p.miss.e.id, p.miss.sum], ['a', 400]);
  p = C.eventPlan({ ...f, potM: { ev: 400, fix: 0 } }, 200, '2027-01-10'); assert.equal(p.miss, null); p = C.eventPlan({ ...f, events: [] }, 0, '2027-01-10'); assert.deepEqual(p, { need: 100, miss: null });
  p = C.eventPlan({ potM: { ev: 50, fix: 0 }, events: [{ id: 'y', due: '2027-01-01', amount: 600, yearly: true }] }, 600, '2027-01-10'); assert.equal(p.need, 50); assert.equal(p.miss, null);
  const g = { potM: { ev: 300, fix: 0 }, events: [{ id: 'w', due: '2027-03-01', amount: 2400 }, { id: 'd', due: '2027-01-01', amount: 200 }] }; p = C.eventPlan(g, 300, '2027-01-03', 300); assert.equal(p.need, 870); assert.equal(C.eventPlan({ ...g, potM: { ev: 870, fix: 0 } }, 870, '2027-01-03', 870).miss, null); assert.equal(C.eventPlan({ ...g, potM: { ev: 870, fix: 0 } }, 870, '2027-01-03', 870).need, 870); });
test('תיקונים: מעל התקרה עובר ליעדים, ותיקון ממלא מחדש', () => { const f = { ...fam(), fixCap: 1000, potM: { ev: 0, fix: 400 } }, run = (txs, d) => [...txs, ...C.missingDeposits(f, txs, d)];
  let x = run([], '2027-03-10'); assert.deepEqual(x.map((d) => [d.fix, d.fund || 0]), [[400, 0], [400, 0], [200, 200]]); let b = C.balances(f, x, {}); assert.deepEqual([b.fix, b.fund], [1000, 200]);
  x = run([...x, { id: 'r', kind: 'out', to: 'fix', amount: 700, date: '2027-03-15', text: '' }], '2027-04-02'); assert.deepEqual([x.at(-1).fix, x.at(-1).fund || 0], [400, 0]); assert.equal(C.balances(f, x, {}).fix, 700);
  assert.deepEqual(C.fixPart(f, x.filter((d) => d.id !== 'dep-2027-03'), '2027-03-01'), { fix: 200, fund: 200 }); assert.equal(C.monthsToFull(700, 1000, 400), 1); assert.equal(C.monthsToFull(1000, 1000, 400), 0); });
test('ממוצע מהקופה רק אחרי שלושה חודשים מלאים', () => { const f = { start: '2027-01-10' }, o = (date, amount, cat = '') => ({ kind: 'out', to: 'fix', date, amount, cat }), l = [o('2027-01-15', 5000), o('2027-02-03', 900), o('2027-04-20', 600), o('2027-04-21', 9000, 'קופה'), o('2027-05-02', 800)];
  assert.equal(C.potSpend(f, l, 'fix', '2027-04-28'), null); assert.deepEqual(C.potSpend(f, l, 'fix', '2027-05-05'), { n: 3, avg: 500 }); });
test('סיכום שבוע: כמה יצא, על מה, ורצף', () => { const f = { ...fam(), start: '2026-12-13' }, o = (date, to, amount) => ({ id: date + to, kind: 'out', date, to, amount }), txs = [o('2026-12-14', 'shared:super', 300), o('2026-12-21', 'shared:super', 500), o('2026-12-28', 'shared:super', 350), o('2026-12-29', 'person:a', 20)], weeks = { '2026-12-13': {}, '2026-12-20': {} };
  let x = C.recap(f, txs, weeks, '2026-12-27', '2027-01-03'); assert.deepEqual([x.top.to, x.top.sum, x.diff, x.streak, x.over.length], ['shared:super', 350, -130, 3, 0]);
  x = C.recap(f, [...txs, o('2026-12-30', 'person:a', 99999)], weeks, '2026-12-27', '2027-01-03'); assert.equal(x.streak, 0); assert.equal(x.over.length, 1); });
test('תשלומים: חלוקה, זיהוי במשפט וכפילות', () => {
  const l = C.installments({ id: 'x', kind: 'out', amount: 1000, date: '2027-01-31', to: 'person:a' }, 3); assert.deepEqual(l.map((t) => [t.amount, t.date, t.inst.i]), [[333.34, '2027-01-31', 1], [333.33, '2027-02-28', 2], [333.33, '2027-03-31', 3]]); assert.equal(l[0].id, 'x');
  assert.deepEqual(P.payments('מקרר 3000 ב-10 תשלומים'), { n: 10, text: 'מקרר 3000' }); assert.deepEqual(P.payments('ספה ב 4200 שקל בשישה תשלומים'), { n: 6, text: 'ספה ב 4200 שקל' }); assert.equal(P.payments('טלפון 2400 בשנים עשר תשלומים').n, 12); assert.equal(P.payments('קפה 16').n, 1); assert.equal(P.payments('12 תשלומים טלפון 2400').n, 12); assert.equal(P.payments('טלוויזיה 2400 בשתים עשרה תשלומים').n, 12);
  assert.ok(C.findDuplicate({ id: 's', kind: 'out', amount: 1000, date: '2027-01-31', src: 'sms', sig: 'q' }, l.map((t) => ({ ...t, src: 'text', by: 'u' })))); });
test('משכורות: כל אחת ביום שלה', () => { const f = { start: '2027-01-01', incomes: [{ id: 'a', amount: 10, day: '10' }, { id: 'b', amount: 10, day: '1' }, { id: 'c', amount: 10, day: '0' }, { id: 'd', amount: 10 }, { id: 'e', amount: 10, day: '31' }], paid: { b: { '2027-01': 9 } } }, d = (t) => C.payDue(f, t).map((p) => p.x.id + p.at.slice(5));
  assert.deepEqual(d('2027-01-05'), []); assert.deepEqual(d('2027-01-10'), ['a01-10']); assert.deepEqual(d('2027-01-31'), ['a01-10', 'c01-31', 'e01-31']); assert.deepEqual(d('2027-02-28'), ['a01-10', 'c01-31', 'e01-31', 'a02-10', 'b02-01', 'c02-28', 'e02-28']);
  assert.equal(C.lowest({ paid: { a: { '2027-01': 9, '2027-02': 7, '2027-03': 8 } } }, 'a'), 7); assert.equal(C.lowest(f, 'b'), null); });
test('כל הוצאה יורדת ממי שדיווח, אלא אם נאמר אחרת', () => { const f = { ...fam(), learn: {} }, go = (s) => P.mineFirst(P.understand(s, f, 'a'), 'a', s);
  let q = go('סופר 412'); assert.deepEqual([q.to, q.hint, q.sure, q.amount], ['person:a', 'shared:super', true, 412]); assert.equal(go('סופר מהבית 412').to, 'shared:super'); assert.equal(go('זברה 30').to, 'person:a'); assert.equal(go('חשמל 400').to, 'bills');
  f.learn = { [q.key]: { to: 'shared:super' } }; assert.equal(go('סופר 412').to, 'shared:super'); });
test('גיבוי: רק קובץ שלנו ורק של המשפחה הזו', () => { const ok = { app: 'kofif', v: 1, fam: { people: [{ id: 'a' }], bills: [] }, txs: [], weeks: {} }; assert.equal(C.badBackup(ok, { u: 'a' }), ''); assert.ok(C.badBackup(ok, { u: 'z' })); assert.ok(C.badBackup(null)); assert.ok(C.badBackup({ ...ok, txs: 5 })); });
test('מזונות', () => {
  const f = fam(); f.people = [{ id: 'a', name: 'רועי', kind: 'parent', amount: 0 }, { id: 'b', name: 'מעיין', kind: 'parent', amount: 0 }]; const [a, b] = f.people, u = (t, me = a.id) => { const r = P.understand(t, f, me); return [r.to, r.billId, r.sure, r.amount]; };
  assert.deepEqual(u('מזונות 2500'), ['bills', null, false, 2500]);
  f.bills.push({ id: 'x', group: 'kids', name: 'מזונות, ' + a.name, who: a.id, amount: 2500, freq: 1 }); assert.deepEqual(u('שילמתי מזונות 2500'), ['bills', 'x', true, 2500]);
  f.bills.push({ id: 'y', group: 'kids', name: 'מזונות, ' + b.name, who: b.id, amount: 1800, freq: 1 }); assert.deepEqual(u('מזונות 1800', b.id), ['bills', 'y', true, 1800]); assert.equal(u(`מזונות ${b.name} 1800`)[1], 'y'); assert.equal(u('קיבלתי מזונות 900')[2], false);
});
test('כמה רכבים', () => {
  const f = fam(), old = f.bills.filter((b) => b.group === 'car'); f.cars = [{ id: 'm', name: 'מאזדה' }, { id: 't', name: 'טויוטה' }]; old[0].car = 'm'; f.bills.push(...old.map((b) => ({ ...b, id: b.id + 't', car: 't' })));
  const u = (t) => { const r = P.understand(t, f, 'a'); return [r.cat, r.sure]; };
  assert.deepEqual(u('טסט טויוטה 1300'), ['אגרת טסט, טויוטה', true]); assert.deepEqual(u('מוסך למאזדה 900'), ['טיפולים, מאזדה', true]); assert.deepEqual(u('ביטוח חובה 1500'), ['ביטוח חובה, מאזדה', false]); assert.deepEqual(u('חשמל 300'), ['חשמל', true]);
  f.cars = [f.cars[0]]; assert.equal(C.billName(f, old[1]), 'אגרת טסט');
});
test('הודעות חיוב', () => {
  const p = (s) => P.parseSms(s, '2027-01-05');
  let r = p('שלום, בכרטיסך המסתיים ב-1234 אושרה עסקה בסך 412.90 ש"ח בבית העסק שופרסל דיל נהריה בתאריך 04/01/2027 בשעה 18:23'); assert.deepEqual([r.amount, r.shop, r.date], [412.9, 'שופרסל דיל נהריה', '2027-01-04']);
  r = p('בוצעה עסקה ע"ס 16 ₪ ב-ארומה, כרטיס 9876'); assert.deepEqual([r.amount, r.shop], [16, 'ארומה']); assert.equal(p('קוד האימות שלך: 12345 לחיוב 50 ש"ח קוד אימות'), null); assert.equal(p('מבצע מטורף בחנות'), null);
  r = p('חיוב 1,960 ש"ח לטובת חברת החשמל'); assert.deepEqual([r.amount, P.understand('1960 ש"ח', fam(), 'a', r.shop).to], [1960, 'bills']); assert.equal(p('זיכוי בסך 50 ש"ח בבית העסק זארה').refund, true);
  assert.equal(p('עסקה בסך 120 ש"ח בבית העסק גלגל"ץ סטור').shop, 'גלגל"ץ סטור'); assert.equal(p('עסקה בסך 9 ש"ח בבית העסק "ארומה"').shop, 'ארומה'); r = p('עסקה בסך 20 ש"ח בבית העסק קיוסק ב-31/12'); assert.equal(r.date, '2026-12-31');
});

// אותו קובץ נבדק גם ב-Java, בקורא ההודעות שבטלפון (android/test/ParserTest.java)
test('קורא ההודעות בטלפון ובאתר מסכימים', async () => { const fs = await import('node:fs'); for (const l of fs.readFileSync(new URL('./sms.tsv', import.meta.url), 'utf8').trimEnd().split('\n')) { const [t, want] = l.split('\t'), r = P.parseSms(t, '2027-01-05'); assert.equal(r ? [r.amount, r.shop, r.date, r.refund, r.sig, !r.refund && P.isCharge(t)].join('|') : '-', want, t); } });

test('החשבון הבא נספר מהחודש שבו שילמו', () => {
  const el = { freq: 2, amount: 900, due: '2027-06-01' };
  assert.equal(C.nextDue(el, '2027-02-17'), '2027-04-01'); assert.equal(C.nextDue({ ...el, due: '' }, '2027-02-28'), '2027-04-01'); assert.equal(C.nextDue({ ...el, due: '2027-04-01' }, '2027-02-20'), '2027-04-01');
  assert.equal(C.nextDue({ freq: 12, due: '2027-01-01' }, '2027-01-05'), '2028-01-01'); assert.equal(C.nextDue({ freq: 12, due: '2028-01-01' }, '2027-01-05'), '2028-01-01'); assert.equal(C.nextDue({ freq: 12, due: '2027-06-01' }, '2027-05-30'), '2028-06-01');
  assert.equal(C.oddDue(el, '2027-01-02'), true); assert.equal(C.oddDue({ ...el, due: '2027-03-01' }, '2027-01-02'), false); assert.equal(C.oddDue({ freq: 12, amount: 1, due: '2029-01-01' }, '2027-01-02'), true); assert.equal(C.oddDue({ freq: 12, amount: 1, due: '2028-02-01' }, '2026-12-30'), false);
});

test('מעקב תשלומים: כל המקורות, והשוואה לשנה שעברה', () => {
  const b = { id: 'e', past: [{ id: 'p1', a: 1000, d: '2026-02-01' }, { id: 'p2', a: 800, d: '2026-12-01' }], hist: [{ id: 't1', a: 5, d: '2027-02-10' }, { id: 't0', a: 900, d: '2026-06-03' }, { id: 'x', a: 7 }] };
  const log = C.payLog(b, [{ id: 't1', kind: 'out', to: 'bills', billId: 'e', amount: 1200, date: '2027-02-10' }, { id: 'z', kind: 'out', to: 'bills', billId: 'other', amount: 3, date: '2027-02-10' }]);
  assert.deepEqual(log.map((x) => x.a), [1000, 900, 800, 1200]); assert.deepEqual(C.payCompare(log, 3), { year: true, a: 1000, diff: 200, pct: 20 }); assert.equal(C.payCompare(log, 2).year, false); assert.equal(C.payCompare(log, 0), null);
  assert.deepEqual(C.payStats(log, '2027-02-15'), { year: 2900, n: 3, avg: 967 });
});

test('מצב חשבון: מחכה, שולם, באיחור', () => {
  const s = (due, log, freq = 2) => C.billState({ freq, amount: 5, due }, log, '2027-02-10').st, pay = (d) => [{ id: 'a', a: 5, d }];
  assert.equal(s('2027-02-01', []), 'now'); assert.equal(s('2027-01-01', []), 'late'); assert.equal(s('2027-04-01', pay('2027-02-09')), 'paid'); assert.equal(s('2027-03-01', pay('2027-01-09')), 'paid'); assert.equal(s('2027-03-01', []), 'wait'); assert.equal(s('', []), 'none'); assert.equal(s('2027-09-01', []), 'none');
  assert.equal(s('2027-02-01', pay('2026-12-09')), 'now'); assert.equal(s('2027-03-01', [{ id: 'p', a: 5, d: '2027-02-01', past: true }]), 'wait'); assert.equal(s('2028-01-01', pay('2027-01-05'), 12), 'paid');
});

test('תמונת החודש: תשלומים, משוער מול בפועל, וחודש חנוק', () => {
  const f = { start: '2027-01-01', incomes: [{ amount: 30000 }], saving: 10000, potM: { ev: 0, fix: 0 }, shared: [{ id: 's', amount: 1000 }], people: [{ id: 'p', name: 'א', amount: 1000 }], bills: [{ id: 'r', name: 'ארנונה', freq: 12, amount: 12000, due: '2027-01-01', group: 'home' }, { id: 'n', name: 'נט', freq: 1, amount: 100, group: 'media' }] };
  let pl = C.monthPlan(f, [], 1000, '2027-01-02', 12); assert.equal(pl[0].gap, 11000); assert.equal(pl[0].items[0].st, 'est'); assert.equal(pl[1].gap, 0); assert.equal(pl[11].pot, 11000);
  const g = { ...f, bills: [{ ...f.bills[0], due: '2028-01-01' }, f.bills[1]] }, t = { id: 'a', kind: 'out', to: 'bills', billId: 'r', amount: 11800, date: '2027-01-02' }, l = C.installments(t, 4).map((x) => ({ ...x, eff: x.amount }));
  assert.equal(C.balances(g, l, {}, '2027-01-02').bills, -2950); assert.equal(C.balances(g, l, {}, '2027-02-02').bills, -5900);
  pl = C.monthPlan(g, l, 1000 - 2950, '2027-01-02', 12); assert.deepEqual(pl.slice(0, 5).map((x) => x.gap), [1950, 1950, 1950, 1950, 0]); assert.deepEqual(pl[1].items.map((x) => [x.st, x.inst.i, x.a]), [['set', 2, 2950]]); assert.equal(C.billsAhead(g, -1950, '2027-01-02', 12, l).need, 7800);
  assert.deepEqual(C.payLog(g.bills[0], l).map((x) => [x.a, x.n]), [[11800, 4]]);
  const q = { ...f, squeeze: { '2027-01': { pct: 30, from: '2027-01-10' } } }; assert.equal(C.weekView(q, [], {}, '2027-01-10', '2027-01-10').rows[1].budget, 700); assert.equal(C.weekView(q, [], {}, '2027-01-10', '2027-01-10').rows[0].budget, 1000); assert.equal(C.weekView(q, [], {}, '2027-01-03', '2027-01-04').rows[1].budget, 1000); assert.equal(C.weekView(q, [], {}, '2027-02-07', '2027-02-07').rows[1].budget, 1000);
  assert.deepEqual(C.weeksLeft(f, '2027-01-02'), { n: 5, from: '2027-01-03', people: 5000 });
});

test('אייקון לפי סוג התשלום', () => {
  const e = (t, c, to, p) => kindOf(t, c, to, p)[0];
  for (const [t, x] of Object.entries({ 'קניתי בסופר': '🛒', 'שופרסל דיל נהריה': '🛒', 'סופר פארם': '💊', 'חשמל': '⚡', 'ארנונה': '🏛️', 'מים': '💧', 'KSP': '💻', 'K.S.P מחשבים': '💻', 'iHerb LLC': '🌿', 'AMZN Mktp': '📦', 'Amazon.com': '📦', 'ALIEXPRESS.COM': '✈️', 'מכולת': '🏪', 'מסעדה': '🍽️', 'בית קפה': '☕', 'קפה': '☕', 'חנות צעצועים': '🧸', 'מחסני חשמל': '🔌', 'דלק': '⛽', 'משהו אחר': '🛍️', 'ביטוח חובה, מאזדה': '🛡️', 'טיפולים': '🔧', 'בשולחן': '🛍️' })) assert.equal(e(t), x, t);
  assert.equal(e('דוד', 'סופר'), '🛒'); assert.equal(e('1234', '', 'bills', 'חשמל'), '⚡'); assert.equal(e('1234', '', 'bills'), '🧾');
});

test('יצא בפועל מול נשמר, מקור הכסף, ותשלום כשמגיע', () => {
  const b = { id: 'i', name: 'ביטוח דירה', freq: 12, amount: 1200, due: '2028-01-01', group: 'ins' }, f = { start: '2027-01-01', incomes: [{ amount: 9000 }], saving: 2000, potM: { ev: 0, fix: 0 }, shared: [], people: [], bills: [b] };
  const paid = (from) => [{ id: 'dep-2027-01', kind: 'dep', date: '2027-01-01', bills: 100, ev: 0, fix: 0 }, { id: 't', kind: 'out', to: 'bills', billId: 'i', amount: 1200, date: '2027-01-02', from, eff: from === 'pot' ? 1200 : 0 }], have = (x) => C.balances(f, x, {}, '2027-01-02').bills;
  assert.equal(have(paid('bank')), 100); assert.equal(have(paid('pot')), -1100);
  const pl = C.monthPlan(f, paid('saving'), 100, '2027-01-02', 13); assert.deepEqual([pl[0].out, pl[0].due, pl[0].next, pl[0].gap, pl[0].cut], [1200, 0, 0, 0, 1200]); assert.deepEqual([pl[1].out, pl[1].due, pl[1].next, pl[1].cut], [0, 0, 100, 0]); assert.deepEqual([pl[12].due, pl[12].next, pl[12].gap], [1200, 0, 0]);
  assert.equal(C.savedFor(f, 100, '2027-02-03').i, 100); assert.equal(C.savedFor(f, 900, '2027-04-03').i, 300); assert.equal(C.savedFor(f, 50, '2027-04-03').i, 50);
  const g = { ...f, bills: [{ ...b, mode: 'due' }] }; assert.equal(C.monthly(g).sinking, 0); assert.equal(C.monthly(g).bills, 0); assert.equal(C.monthPlan(g, [], 0, '2027-01-02', 13)[12].gap, 1200); assert.equal(C.monthPlan(g, [], 0, '2027-01-02', 13)[3].next, 0);
});
