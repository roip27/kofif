// חישובי התקציב. קובץ טהור: בלי מסך ובלי רשת, כדי שאפשר יהיה לבדוק אותו.
const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const addMonths = (s, n) => {
  const d = toDate(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d);
};
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export const weekOf = (s) => addDays(s, -toDate(s).getDay()); // השבוע מתחיל ביום ראשון
const r2 = (n) => Math.round(n * 100) / 100;
const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);

export const FREQ = { 1: 'חודשי', 2: 'דו־חודשי', 3: 'רבעוני', 6: 'חצי שנתי', 12: 'שנתי' };
export const nextFreq = (f) => ({ 1: 2, 2: 3, 3: 6, 6: 12, 12: 1 }[f] || 1);
export const GROUPS = { home: 'הבית', car: 'הרכב', media: 'תקשורת ומנויים', kids: 'הילדים', ins: 'ביטוחים' };

// כמה מההכנסה כבר מוקצה, הכול בחודש. שבוע שווה 52/12 בחודש; עד 5 ₪ זה רק עיגול
export function alloc(f) {
  const m = monthly(f), k = 52 / 12, home = r2(sum(f.shared, (x) => x.amount) * k), people = r2(sum(f.people, (x) => x.amount) * k), save = r2(f.saving + m.pots), used = r2(m.bills + save + home + people), left = r2(m.income - used);
  const st = left < -5 ? 'over' : left > 5 ? 'free' : 'full';
  // לא מעגלים ל־100% כשעוד נשאר כסף, וגם לא כשיש חריגה
  const raw = m.income > 0 ? (used / m.income) * 100 : 0, pct = st === 'free' ? Math.min(99, Math.round(raw)) : st === 'over' ? Math.max(101, Math.round(raw)) : 100;
  return { income: m.income, bills: m.bills, save, home, people, used, left, st, pct: m.income > 0 ? pct : 0, week: r2(left / k) };
}
// כמה שומרים בכל חודש לחשבון. mode 'due': לא שומרים, משלמים כשמגיע
export const perMonth = (b) => (b.freq > 1 && b.mode === 'due' ? 0 : b.amount / b.freq);
export function monthly(f) {
  const income = sum(f.incomes, (x) => x.amount), bills = sum(f.bills, perMonth);
  const sinking = sum(f.bills.filter((b) => b.freq > 1), perMonth);
  const pots = f.potM.ev + f.potM.fix, free = income - bills - f.saving - pots;
  const week = Math.floor((free * 12) / 52);
  const given = sum(f.shared, (x) => x.amount) + sum(f.people, (x) => x.amount);
  return { income: r2(income), bills: r2(bills), sinking: r2(sinking), pots, free: r2(free), week, given, rest: week - given };
}

// כל ההוצאות המשתנות של הבית. מה שעוד אין לו תקציב מופיע ברשימה ונשמר רק כשקובעים לו סכום
export const FUEL = 'דלק, טעינה וחניה';
export const HOME = [['super', 'סופר', false, 'אוכל וחומרי ניקוי'], ['car', FUEL, false, 'גם כביש 6 וחניון'], ['transit', 'תחבורה ציבורית', false, 'רכבת, אוטובוס, מונית'], ['clean', 'עוזרת בית', true, 'לפי שעות'],
  ['kids', 'צרכים של הילדים', true, 'חיתולים, ציוד לגן ולבית הספר'], ['health', 'בריאות', true, 'תרופות, רופא, משקפיים'], ['pets', 'חיות מחמד', false, 'אוכל, וטרינר']];
export const hint = (id) => HOME.find((x) => x[0] === id)?.[3] || '';
// משפחות שנפתחו כשדלק ותחבורה ציבורית היו שורה אחת: מפרידים, והתקציב נשאר בדלק
export function splitTransit(f) {
  const i = f.shared.findIndex((s) => s.id === 'car'); if (i >= 0 && f.shared[i].name === 'דלק ותחב״צ') f.shared[i] = { ...f.shared[i], name: FUEL };
  if (i >= 0 && !f.shared.some((s) => s.id === 'transit')) f.shared.splice(i + 1, 0, { id: 'transit', name: 'תחבורה ציבורית', amount: 0 });
  const k = f.shared.findIndex((s) => s.id === 'kids' && s.name === 'ילדים'); if (k >= 0) f.shared[k] = { ...f.shared[k], name: 'צרכים של הילדים' };
  return f;
}
export const homeRows = (lines) => { const on = (l) => l.amount || l.spent || l.kept, rest = HOME.filter(([id, n]) => !lines.some((l) => l.id === id || l.name.trim() === n)).map(([id, name]) => ({ id, name, amount: 0, spent: 0, kept: 0, budget: 0 })), all = [...lines.filter((l) => l.id !== 'fun' || on(l)), ...rest]; return [...all.filter(on), ...all.filter((l) => !on(l))]; };

// כמה רכבים: לכל חשבון רכב יש שיוך. חשבון בלי שיוך שייך לרכב הראשון
export const carOf = (f, b) => (b.group === 'car' && f.cars?.length > 1 ? f.cars.find((c) => c.id === b.car) || f.cars[0] : null);
export const billName = (f, b) => { const c = carOf(f, b); return c ? `${b.name}, ${c.name}` : b.name; };

// משוער או מדויק. כל עוד לא סימנו: חשבון שלא מגיע כל חודש הוא הערכה, וחודשי הוא סכום קבוע
export const isEst = (b) => b.est ?? b.freq > 1;
// הסכום המתוכנן לפי מה ששולם בפועל: שנתי לפי הפעם האחרונה, אחרים לפי ממוצע של שנה לכל היותר
export function learned(b, hist = b.hist || []) {
  if (!hist.length) return null; const n = b.freq === 12 || !isEst(b) ? 1 : Math.max(2, Math.round(12 / b.freq)), last = hist.slice(-n); return { amount: Math.round(sum(last, (x) => x.a) / last.length), n: last.length };
}

export const isShared = (to) => to.startsWith('shared:');
export const isPerson = (to) => to.startsWith('person:');
export const isWeekly = (to) => isShared(to) || isPerson(to);
export const groupOf = (to) => (isShared(to) ? 'home' : to.slice(7));

// השבוע הראשון חלקי: התקציב יחסי לימים שנשארו בו
export const factor = (f, start) => (start === weekOf(f.start) ? (7 - daysBetween(start, f.start)) / 7 : 1);

export function weekView(f, txs, weeks, start, today) {
  const end = addDays(start, 6), k = factor(f, start), prev = weeks[addDays(start, -7)], carry = prev?.carry || {}, kept = prev?.roll || {};
  const snap = weeks[start]?.budgets;
  const mine = txs.filter((t) => t.kind === 'out' && isWeekly(t.to) && t.date >= start && t.date <= end);
  const row = (id, name, base, more = 0) => {
    const budget = snap && id in snap ? snap[id] : r2(Math.round(base * k) - (carry[id] || 0) + more);
    const spent = r2(sum(mine.filter((t) => groupOf(t.to) === id), (t) => t.amount));
    return { id, name, budget, spent, left: r2(budget - spent), carry: carry[id] || 0 };
  };
  const rows = [row('home', 'הבית', sum(f.shared, (x) => x.amount), sum(Object.values(kept), (x) => x)), ...f.people.map((p) => ({ ...row(p.id, p.name, p.amount * (1 - cutOf(f, start) / 100)), give: p.give || 0 }))];
  const lines = f.shared.map((s) => ({ ...s, kept: kept[s.id] || 0, budget: r2(Math.round(s.amount * k) + (kept[s.id] || 0)), spent: r2(sum(mine.filter((t) => t.to === 'shared:' + s.id), (t) => t.amount)) }));
  const daysLeft = today < start ? 7 : today > end ? 0 : 7 - daysBetween(start, today);
  const span = Math.round(7 * k);
  return { start, end, rows, lines, txs: mine, daysLeft, pace: Math.min(1, Math.max(0, daysLeft - 1) / span), budget: sum(rows, (x) => x.budget), spent: r2(sum(rows, (x) => x.spent)), left: r2(sum(rows, (x) => x.left)), closed: !!weeks[start], ended: today > end };
}

// הוצאה שלא מגיעה בכל שבוע (roll): מה שנשאר בה מחכה לשבוע הבא ולא עובר לחיסכון. אף פעם לא יותר ממה שבאמת נשאר לבית
export function keep(view) {
  const room = Math.max(0, view.rows.find((x) => x.id === 'home')?.left || 0), lines = view.lines.filter((l) => l.roll && l.budget > l.spent), want = sum(lines, (l) => l.budget - l.spent), part = want > room ? room / want : 1;
  return Object.fromEntries(lines.map((l) => [l.id, Math.floor((l.budget - l.spent) * part * 100) / 100]).filter(([, n]) => n > 0));
}

// סגירת שבוע. cover: כמה מהחריגה של כל אחד מושלם מהיעדים שלו, { מזהה: סכום }. השאר יורד מהתקציב שלו בשבוע הבא.
// 'save' ו-'next' הם הכול מהיעדים או הכול משבוע הבא
export function closing(view, cover) {
  const roll = keep(view), under = r2(sum(view.rows, (x) => Math.max(0, x.left)) - sum(Object.values(roll), (x) => x)), over = r2(sum(view.rows, (x) => Math.max(0, -x.left)));
  const carry = {};
  const take = (x) => (cover === 'save' ? -x.left : cover && typeof cover === 'object' ? Math.min(-x.left, Math.max(0, cover[x.id] || 0)) : cover === 'next' ? 0 : -x.left);
  for (const x of view.rows) if (x.left < 0 && -x.left - take(x) > 0.001) carry[x.id] = r2(-x.left - take(x));
  // מה שנשאר לבית הולך ליעדי המשפחה, ומה שנשאר לאדם הולך ליעדים שלו. חריגה יורדת מאותה קופה
  const to = (x) => (x.left < 0 ? -take(x) || 0 : x.id === 'home' ? x.left - sum(Object.values(roll), (n) => n) : x.left);
  // give: איזה אחוז ממה שאדם חסך הולך ליעדי המשפחה. חריגה נשארת כולה אצלו
  const people = view.rows.filter((x) => x.id !== 'home').map((x) => { const n = to(x), g = n > 0 ? r2((n * (x.give || 0)) / 100) : 0; return [x.id, r2(n - g), g]; });
  const own = Object.fromEntries(people.map(([id, n]) => [id, n])), net = r2(to(view.rows.find((x) => x.id === 'home')) + sum(people, (x) => x[2]));
  return { under, over, net, own, carry, roll, budgets: Object.fromEntries(view.rows.map((x) => [x.id, x.budget])), cover: over ? (typeof cover === 'object' ? 'each' : cover) : null };
}

export function openWeeks(f, weeks, today) {
  const out = [];
  for (let w = f.base?.date && f.base.date > weekOf(f.start) ? f.base.date : weekOf(f.start); w < weekOf(today); w = addDays(w, 7)) if (!weeks[w]) out.push(w);
  return out;
}

// קופת תיקונים עם תקרה: מה שמעליה עובר ליעדי המשפחה. נקבע לפי היתרה שלפני ההפקדה, כדי שתיקון באמצע החודש לא ישנה הפקדה שכבר נרשמה
export function fixPart(f, txs, date) {
  const m = f.potM.fix, cap = f.fixCap || 0; if (!cap) return { fix: m }; const have = balances(f, txs.filter((t) => t.date < date), {}).fix, fix = r2(Math.min(m, Math.max(0, cap - have))); return fix < m ? { fix, fund: r2(m - fix) } : { fix };
}
// הפקדות חודשיות לקופות שעוד לא נרשמו
export function missingDeposits(f, txs, today) {
  const have = new Set(txs.filter((t) => t.kind === 'dep').map((t) => t.id)), m = monthly(f), out = [];
  const from = f.base?.date && f.base.date > f.start ? addMonths(f.base.date.slice(0, 8) + '01', 1) : f.start.slice(0, 8) + '01';
  for (let d = from; d <= today; d = addMonths(d, 1)) {
    const id = 'dep-' + d.slice(0, 7);
    if (!have.has(id)) out.push({ id, kind: 'dep', date: d < f.start ? f.start : d, bills: m.sinking, ev: f.potM.ev, ...fixPart(f, [...txs, ...out], d < f.start ? f.start : d), saving: f.saving });
  }
  return out;
}

// till: תשלומים עתידיים של חשבון עוד לא ירדו מהקופה
export function balances(f, txs, weeks, till = '9999') {
  const b = { bills: 0, ev: 0, fix: 0, fund: 0, ...(f.base || {}) }, from = f.base?.date || '';
  for (const t of txs) {
    if (t.date < from || t.date > till) continue;
    for (const [g, n] of Object.entries(t.al || {})) b['goal:' + g] = (b['goal:' + g] || 0) + n;
    if (t.kind === 'al') continue;
    if (t.kind === 'move') { b[t.from] = (b[t.from] || 0) - t.amount; b[t.to] = (b[t.to] || 0) + t.amount; } else if (t.kind === 'dep') { b.bills += t.bills; b.ev += t.ev; b.fix += t.fix; b.fund += t.fund || 0; }
    else if (!isWeekly(t.to)) b[t.to] = (b[t.to] || 0) + (t.kind === 'in' ? t.amount : -(t.eff ?? t.amount));
  }
  for (const [s, w] of Object.entries(weeks)) if (s >= from) { for (const [g, n] of Object.entries(w.al || {})) b['goal:' + g] = (b['goal:' + g] || 0) + n; b.fund += w.net; for (const [id, n] of Object.entries(w.own || {})) b['fund:' + id] = (b['fund:' + id] || 0) + n; }
  // מי שכבר לא במשפחה: מה שחסך עובר לקופה המשפחתית
  for (const k of Object.keys(b)) if (k.startsWith('fund:') && !f.people.some((p) => 'fund:' + p.id === k)) { b.fund += b[k]; delete b[k]; }
  return Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'date').map(([k, n]) => [k, r2(n)]));
}

// אחרי כמה חודשים מקבעים יתרות, כדי לא לטעון את כל ההיסטוריה בכל פתיחה
export function rollBase(f, txs, weeks, today) {
  const cut = weekOf(addDays(today, -120)), from = f.base?.date || weekOf(f.start);
  if (daysBetween(from, cut) < 60) return null;
  for (let w = from; w < cut; w = addDays(w, 7)) if (!weeks[w]) return null;
  return { date: cut, ...balances(f, txs.filter((t) => t.date < cut), Object.fromEntries(Object.entries(weeks).filter(([s]) => s < cut))) };
}

// תשלומים של חשבון שכבר נרשמו ועוד לא ירדו
const laterPays = (txs, today) => txs.filter((t) => t.kind === 'out' && t.to === 'bills' && t.date > today);
// תמונת החודשים: כל מה שיורד בכל חודש, בסכום האמיתי אם כבר דווח ומשוער אם לא. gap: כמה חסר בחודש הזה אחרי מה שנצבר בקופה
export function monthPlan(f, txs, have, today, n = 12) {
  const m = monthly(f), a = alloc(f), m0 = today.slice(0, 8) + '01', base = sum(f.bills.filter((b) => b.freq === 1), (b) => b.amount), out = []; let pot = have;
  for (let k = 0; k < n; k++) {
    const d = addMonths(m0, k), ym = d.slice(0, 7), items = []; let extra = 0;
    for (const t of txs) if (t.kind === 'out' && t.to === 'bills' && t.billId && t.date.slice(0, 7) === ym) { const b = f.bills.find((x) => x.id === t.billId); if (b?.freq === 1) extra += t.eff ?? 0; else items.push({ id: t.id, billId: t.billId, name: b ? billName(f, b) : t.text, a: t.amount, st: t.date > today ? 'set' : 'paid', d: t.date, inst: t.inst || null, from: t.from || 'pot', eff: t.eff ?? t.amount }); }
    for (const b of f.bills) if (b.freq > 1 && b.amount > 0 && b.due) for (let at = b.due; at.slice(0, 7) <= ym; at = addMonths(at, b.freq)) if (at.slice(0, 7) === ym || (!k && at === b.due && at.slice(0, 7) < ym)) items.push({ billId: b.id, name: billName(f, b), a: b.amount, st: 'est', d: at, late: at.slice(0, 7) < ym });
    if (k) pot += m.sinking; pot -= sum(items.filter((x) => x.st !== 'paid'), (x) => x.eff ?? x.a);
    // ההפרשה של חשבון שמגיע החודש הולכת אליו עצמו. מה שנשאר נשמר לחשבונות הבאים
    const here = new Set(items.map((x) => x.billId)), next = sum(f.bills.filter((b) => b.freq > 1 && !here.has(b.id)), perMonth), cut = sum(items.filter((x) => x.from === 'saving'), (x) => x.a);
    const gap = pot < -0.5 ? r2(-pot) : 0; pot = Math.max(0, pot);
    out.push({ m: ym, d, items: items.sort((x, y) => (x.d < y.d ? -1 : 1)), big: r2(sum(items, (x) => x.a)), fixed: r2(base + extra), save: a.save, week: r2(a.home + a.people), income: a.income, free: a.left, gap, pot: r2(pot), out: r2(sum(items.filter((x) => x.st === 'paid'), (x) => x.a)), due: r2(sum(items.filter((x) => x.st !== 'paid'), (x) => x.a)), next: r2(next), cut: r2(cut) });
  }
  return out;
}
// כמה כבר נשמר לכל חשבון: לפי החודשים שעברו, ולא יותר ממה שבאמת יש בקופה. מי שמגיע קודם מקבל קודם
export function savedFor(f, have, today) {
  let left = Math.max(0, have); const out = {};
  for (const b of f.bills.filter((x) => x.freq > 1 && x.amount > 0 && x.due && perMonth(x) > 0 && !oddDue(x, today)).sort((x, y) => (x.due < y.due ? -1 : 1))) { const want = Math.min(b.amount, Math.max(0, b.freq - Math.max(0, monthGap(today, b.due))) * perMonth(b)), n = Math.min(want, left); out[b.id] = r2(n); left -= n; }
  return out;
}
// כמה שבועות מהחודש עוד לא התחילו, וכמה כסף אישי יש בהם
export function weeksLeft(f, today) { const out = []; for (let w = addDays(weekOf(today), 7); w.slice(0, 7) <= today.slice(0, 7); w = addDays(w, 7)) out.push(w); return { n: out.length, from: out[0] || null, people: out.length * sum(f.people, (p) => p.amount) }; }
// חודש חנוק: התקציב האישי קטן בשבועות שנבחרו. הבית לא נוגעים בו
export const cutOf = (f, start) => { const q = f.squeeze?.[start.slice(0, 7)]; return q?.pct && q.from && start >= q.from ? q.pct : 0; };

// קופת החשבונות קדימה, חודש אחרי חודש, כולל ההפקדות שעוד יגיעו. need: כמה להכניס היום כדי שאף פעם לא יחסר
export function billsAhead(f, have, today, months = 12, txs = []) {
  const dep = monthly(f).sinking, list = f.bills.filter((b) => b.freq > 1 && b.amount > 0 && b.due).map((b) => ({ b, at: b.due < today ? today : b.due })), m0 = today.slice(0, 8) + '01'; let left = have, low = have, when = null, lowAt = null;
  for (let k = 0; k < months; k++) { const m = addMonths(m0, k).slice(0, 7); if (k) left += dep; for (const x of list) while (x.at.slice(0, 7) <= m) { left -= x.b.amount; x.at = addMonths(x.at, x.b.freq); } left -= sum(laterPays(txs, today).filter((t) => t.date.slice(0, 7) === m), (t) => t.eff ?? t.amount); if (left < -0.5 && !when) when = m; if (left < low) { low = left; lowAt = m; } }
  return { need: r2(Math.max(0, -low)), when, lowAt };
}

// חשבון חודשי קבוע לא עובר בקופה, ולכן רק ההפרש מהסכום המתוכנן משפיע עליה
export const billEffect = (bill, amount) => (bill && bill.freq === 1 ? r2(amount - bill.amount) : amount);

export function upcoming(f, today, days = 45) {
  const end = addDays(today, days);
  return f.bills.filter((b) => b.freq > 1 && b.amount > 0 && b.due && b.due <= end).sort((a, b) => (a.due < b.due ? -1 : 1));
}

// החשבון הבא נספר מהחודש שבו שילמו בפועל. חשבון שנתי ששולם עד חודשיים לפני הזמן או אחריו נשאר בחודש הקבוע שלו
const monthGap = (a, b) => (toDate(b).getFullYear() - toDate(a).getFullYear()) * 12 + toDate(b).getMonth() - toDate(a).getMonth();
export const nextDue = (b, paid) => addMonths(b.freq >= 12 && b.due && Math.abs(monthGap(b.due, paid)) <= 2 ? b.due.slice(0, 8) + '01' : paid.slice(0, 8) + '01', b.freq);
// מועד רחוק יותר ממחזור שלם לא יכול להיות נכון
export const oddDue = (b, today) => b.freq > 1 && b.amount > 0 && !!b.due && monthGap(today, b.due) > b.freq + (b.freq >= 12 ? 2 : 0);

// כל התשלומים של חשבון, מהישן לחדש. past: תשלומים ישנים שנוספו רק להשוואה, בלי לגעת בקופה
export function payLog(b, txs) {
  const out = (b.past || []).map((x) => ({ id: x.id, a: x.a, d: x.d, past: true })), seen = new Set();
  for (const t of txs) if (t.kind === 'out' && t.billId === b.id && t.to === 'bills') { if (t.inst && t.inst.i > 1) continue; seen.add(t.id); out.push({ id: t.id, a: t.inst ? t.inst.total : t.amount, d: t.date, ts: t.ts, ...(t.inst ? { n: t.inst.n } : {}), ...(t.plan ? { plan: t.plan } : {}) }); } else seen.add(t.id);
  for (const h of b.hist || []) if (h.d && !seen.has(h.id)) out.push({ id: h.id, a: h.a, d: h.d, ...(h.n ? { n: h.n } : {}) });
  return out.sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
}
// מה המצב של חשבון עכשיו: late באיחור, now מגיע החודש, paid שולם במחזור הזה, wait עוד לא הגיע, none בלי חודש
export function billState(b, log, today) {
  const last = [...log].reverse().find((x) => !x.past) || null, gap = b.due ? monthGap(today, b.due) : null, paid = last && monthGap(last.d, today) < b.freq;
  return { st: gap !== null && gap < 0 ? 'late' : gap === 0 ? 'now' : paid ? 'paid' : gap === null || oddDue(b, today) ? 'none' : 'wait', last };
}
// למה משווים תשלום: לאותה תקופה בשנה שעברה, ואם אין, לתשלום שלפניו
export function payCompare(log, i) {
  const x = log[i], near = log.slice(0, i).map((y) => [Math.abs(monthGap(y.d, x.d) - 12), y]).filter(([g]) => g <= 1).sort((a, b) => a[0] - b[0])[0], prev = log[i - 1], y = near ? near[1] : prev; if (!y) return null;
  return { year: !!near, a: y.a, diff: r2(x.a - y.a), pct: y.a ? Math.round(((x.a - y.a) / y.a) * 100) : null };
}
export const payStats = (log, today) => { const last = log.filter((x) => monthGap(x.d, today) < 12); return { year: r2(sum(last, (x) => x.a)), n: last.length, avg: last.length ? Math.round(sum(last, (x) => x.a) / last.length) : 0 }; };

// ---- תשלומים ומשכורות ----
// קנייה בתשלומים: כל תשלום הוא הוצאה בתאריך שלו. העיגול נכנס לראשון
export function installments(t, n) {
  const each = Math.floor((t.amount / n) * 100) / 100; return Array.from({ length: n }, (_, k) => ({ ...t, id: k ? `${t.id}-p${k + 1}` : t.id, amount: k ? each : r2(t.amount - each * (n - 1)), date: addMonths(t.date, k), inst: { g: t.id, i: k + 1, n, total: t.amount } }));
}
// day: היום בחודש שבו ההכנסה נכנסת, '0' כשאין יום קבוע (שואלים בסוף החודש), ריק כשלא רוצים שישאלו
export function payDue(f, today) {
  const m0 = today.slice(0, 8) + '01', out = [];
  for (const m of [addMonths(m0, -1), m0]) for (const x of f.incomes) { if (!x.amount || !x.day) continue; const last = addDays(addMonths(m, 1), -1), d = Number(x.day), at = d && m.slice(0, 8) + String(d).padStart(2, '0') < last ? m.slice(0, 8) + String(d).padStart(2, '0') : last; if (at >= f.start && at <= today && f.paid?.[x.id]?.[m.slice(0, 7)] === undefined) out.push({ x, month: m.slice(0, 7), at }); }
  return out;
}
export const lowest = (f, id, n = 3) => { const l = Object.entries(f.paid?.[id] || {}).sort().slice(-n).map(([, a]) => a); return l.length < n ? null : Math.min(...l); };

// ---- סיכום שבוע וגיבוי ----
export function recap(f, txs, weeks, start, today) {
  const view = (s) => weekView(f, txs, weeks, s, today), w = view(start), prev = addDays(start, -7), by = {}; for (const t of w.txs) if (t.kind === 'out') by[t.to] = (by[t.to] || 0) + t.amount;
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0], over = w.rows.filter((r) => r.left < -0.5); let streak = over.length ? 0 : 1;
  if (streak) for (let s = prev; weeks[s] && streak < 52 && view(s).rows.every((r) => r.left >= -0.5); s = addDays(s, -7)) streak++;
  return { top: top ? { to: top[0], sum: r2(top[1]) } : null, over, streak, diff: weeks[prev] && factor(f, prev) === 1 && factor(f, start) === 1 ? r2(w.spent - view(prev).spent) : null };
}
export function badBackup(b, links = {}) {
  if (b?.app !== 'kofif' || b.v !== 1 || !Array.isArray(b.fam?.people) || !Array.isArray(b.fam.bills) || !Array.isArray(b.txs) || typeof b.weeks !== 'object' || !b.weeks) return 'זה לא קובץ גיבוי של קופיף';
  return Object.values(links).some((id) => id && !b.fam.people.some((p) => p.id === id)) ? 'הגיבוי הזה של משפחה אחרת' : '';
}

// ---- אירועים ותיקונים ----
const monthsTo = (today, due) => Math.max(0, (Number(due.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(due.slice(5, 7)) - Number(today.slice(5, 7)));
export const eventsOf = (f) => (f.events || []).filter((e) => !e.done).sort((a, b) => (a.due < b.due ? -1 : 1));
// כמה להפריש בחודש כדי שיהיה כסף לכל אירוע בזמן. cur: ההפקדה של החודש שכבר בקופה. שינוי ההפרשה מעדכן גם אותה, ולכן גם היא נספרת
export function eventPlan(f, have, today, cur) {
  const now = cur === undefined ? 0 : 1;
  const extra = f.evExtra || 0, dep = f.potM.ev, list = []; for (const e of eventsOf(f)) for (let due = e.due, n = 0; n < (e.yearly ? 2 : 1); n++, due = addMonths(due, 12)) list.push({ e, due, k: monthsTo(today, due) }); list.sort((a, b) => a.k - b.k);
  let cum = 0, need = extra, miss = null; for (const x of list) { cum += x.e.amount; const gap = cum + extra * x.k - have; if (x.k) need = Math.max(need, (cum + extra * x.k - have + (cur || 0)) / (x.k + now)); if (!miss && gap - dep * x.k > 0.5) miss = { e: x.e, k: x.k, sum: r2(gap - dep * x.k) }; }
  return { need: Math.ceil((need - 0.01) / 10) * 10, miss };
}
// כמה באמת יצא מהקופה בחודש, בממוצע, לפי חודשים מלאים בלבד. פחות משלושה חודשים זה עוד לא ממוצע
export function potSpend(f, txs, k, today) {
  const from = f.base?.date || f.start, first = from.slice(8) === '01' ? from : addMonths(from.slice(0, 8) + '01', 1), end = today.slice(0, 8) + '01', n = first < end ? monthsTo(first, end) : 0; if (n < 3) return null;
  return { n, avg: Math.round(sum(txs.filter((t) => t.to === k && t.kind === 'out' && t.cat !== 'קופה' && t.date >= first && t.date < end), (t) => t.amount) / n / 10) * 10 };
}
export const monthsToFull = (have, cap, dep) => (have >= cap - 0.5 ? 0 : dep > 0 ? Math.ceil((cap - have) / dep) : null);

// ---- יעדים ----
// לכל יעד יש כסף משלו (goal:מזהה), והוא נשאר שלו גם כשמשנים את החלוקה. מה שבקופה ועוד לא שויך הוא free
export const fundKey = (who) => (who ? 'fund:' + who : 'fund');
export const goalsOf = (f, who) => f.goals.filter((g) => !g.done && (f.people.some((p) => p.id === g.who) ? g.who : null) === (who || null));
const toInts = (list) => { const t = sum(list, (x) => x) || 1, raw = list.map((x) => (x * 100) / t), out = raw.map(Math.floor); let left = 100 - sum(out, (x) => x); for (const [i] of raw.map((x, k) => [k, x - Math.floor(x)]).sort((a, b) => b[1] - a[1])) if (left-- > 0) out[i]++; return out; };
// כמה צריך בשבוע כדי להגיע בזמן. יעד בלי תאריך הוא לטווח רחוק: שנתיים
export const needOf = (g, have, today) => Math.max(0, g.target - have) / (g.due ? Math.max(1, daysBetween(today, g.due) / 7) : 104);
export function suggest(items, today) { // items: [{ g, have }]
  const need = items.map((x) => needOf(x.g, x.have, today)), t = sum(need, (x) => x); return t ? toInts(need.map((n) => (n > 0 ? Math.max(n, t * 0.05) : 0))) : toInts(items.map(() => 1));
}
// שינוי אחוז אחד: האחרים מתחלקים במה שנשאר, לפי היחס שהיה ביניהם
export function setPct(list, i, v) {
  if (list.length < 2) return [100]; const rest = list.filter((_, k) => k !== i), t = sum(rest, (x) => x), part = toInts(rest.map((x) => (t ? x : 1))).map((x) => (x * (100 - v)) / 100), base = part.map(Math.floor); let left = 100 - v - sum(base, (x) => x);
  for (const [k] of part.map((x, n) => [n, x - Math.floor(x)]).sort((a, b) => b[1] - a[1])) if (left-- > 0) base[k]++; base.splice(i, 0, v); return base;
}
export function goalView(f, b, who, today) {
  const fund = b[fundKey(who)] || 0, live = goalsOf(f, who), raw = live.map((g) => Math.max(0, b['goal:' + g.id] || 0)), t = sum(raw, (x) => x), k = t > fund ? Math.max(0, fund) / t : 1;
  const items = live.map((g, i) => ({ g, have: r2(raw[i] * k) })), manual = live.length > 0 && live.every((g) => typeof g.pct === 'number') && live.some((g) => g.pct > 0), pct = manual ? toInts(live.map((g) => g.pct)) : suggest(items, today);
  const out = items.map((x, i) => ({ ...x, pct: pct[i], full: x.have >= x.g.target - 0.01 })), open = out.filter((x) => !x.full);
  // מי שמקבל הכול כבר התמלא: האחוזים שמוצגים הם של מי שבאמת יקבל עכשיו
  if (open.length && !open.some((x) => x.pct > 0)) { const p = suggest(open, today); open.forEach((x, i) => { x.pct = p[i]; }); }
  return { fund, manual, free: r2(Math.max(0, fund - t)), items: out };
}
// מחלק את הכסף שעוד לא שויך. יעד שהתמלא מפנה את החלק שלו לאחרים
export function allot(f, b, who, today) {
  const v = goalView(f, b, who, today), out = {}, got = (x) => x.have + (out[x.g.id] || 0); let left = v.free;
  for (let n = 0; left > 0.01 && n < 60; n++) {
    const open = v.items.filter((x) => got(x) < x.g.target - 0.01); if (!open.length) break; let p = open.map((x) => x.pct); if (!p.some((x) => x > 0)) p = suggest(open.map((x) => ({ g: x.g, have: got(x) })), today); const t = sum(p, (x) => x), part = left;
    open.forEach((x, i) => { const give = Math.min((part * p[i]) / t, x.g.target - got(x)); out[x.g.id] = (out[x.g.id] || 0) + give; left -= give; });
  }
  return Object.fromEntries(Object.entries(out).map(([k, n]) => [k, Math.floor(n * 100 + 1e-6) / 100]).filter(([, n]) => n > 0));
}

export function average(weeks, n = 8, who = null) {
  const last = Object.entries(weeks).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, n).map((x) => (who ? x[1].own?.[who] || 0 : x[1].net));
  return last.length ? r2(last.reduce((a, b) => a + b, 0) / last.length) : 0;
}

// אותה הוצאה שנרשמה פעמיים: אותו סכום, יומיים לכל היותר, ממקור אחר או מאדם אחר
export function findDuplicate(t, txs) {
  return txs.find((x) => x.kind === 'out' && x.id !== t.id && Math.abs((x.inst?.i === 1 ? x.inst.total : x.amount) - t.amount) < 0.01 && Math.abs(daysBetween(x.date, t.date)) <= 2 && !(x.notDup || []).includes(t.sig || t.id)
    && ((x.src === 'sms') !== (t.src === 'sms') || (t.src === 'sms' && x.sig === t.sig) || (t.src !== 'sms' && x.by !== t.by && x.to === t.to && x.date === t.date))) || null;
}

export function newFamily({ name, people, today }) {
  const b = (group, n, freq = 1) => ({ id: uid(), group, name: n, amount: 0, freq, due: '' });
  return {
    name, start: today, people, incomes: people.filter((p) => p.kind === 'parent').map((p) => ({ id: uid(), who: p.id, name: 'משכורת', amount: 0 })),
    bills: [b('home', 'משכנתא או שכירות'), b('home', 'חשמל', 2), b('home', 'מים', 2), b('home', 'ארנונה', 12), b('home', 'גז', 2), b('media', 'אינטרנט'), b('media', 'טלוויזיה'), b('media', 'נטפליקס'), b('media', 'סלולר'),
      b('kids', 'גן ובית ספר'), b('kids', 'צהרון'), b('kids', 'חוגים'), b('car', 'טיפולים', 12), b('car', 'אגרת טסט', 12), b('car', 'ביטוח חובה', 12), b('car', 'מקיף או צד ג', 12), b('ins', 'ביטוח בריאות'), b('ins', 'ביטוח חיים')],
    saving: 0, potM: { ev: 0, fix: 0 },
    shared: [{ id: 'super', name: 'סופר', amount: 0 }, { id: 'car', name: FUEL, amount: 0 }, { id: 'transit', name: 'תחבורה ציבורית', amount: 0 }],
    goals: [], learn: {}, base: null, cars: []
  };
}
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('');
