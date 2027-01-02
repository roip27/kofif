// הבנת משפט כמו "קניתי קפה ב־16 שקל" והודעות חיוב. הכול במכשיר, שום טקסט לא נשלח החוצה.
const WORDS = {
  אחד: 1, אחת: 1, שניים: 2, שתיים: 2, שני: 2, שתי: 2, שנים: 2, שתים: 2, שלוש: 3, שלושה: 3, ארבע: 4, ארבעה: 4, חמש: 5, חמישה: 5, שש: 6, שישה: 6, שבע: 7, שבעה: 7, שמונה: 8, תשע: 9, תשעה: 9, עשר: 10, עשרה: 10,
  עשרים: 20, שלושים: 30, ארבעים: 40, חמישים: 50, שישים: 60, שבעים: 70, שמונים: 80, תשעים: 90, מאה: 100, מאתיים: 200, אלף: 1000, אלפיים: 2000
};
const MONEY = '(?:₪|ש["״\'׳]{0,2}ח|שקלים|שקל|nis|ils)';
const norm = (s) => String(s || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[־–—]/g, '-').replace(/\s+/g, ' ').trim();
const toks = (s) => norm(s).toLowerCase().replace(/[^\p{L}\p{N}"״'׳ ]/gu, ' ').split(' ').filter(Boolean);
// מילה זהה, או זהה אחרי אותיות שימוש: החשמל, בסופר, לקפה
const same = (t, w) => t === w || (t.endsWith(w) && /^[והבלמכש]{1,2}$/.test(t.slice(0, -w.length)));
export const has = (ts, phrase) => { const ws = toks(phrase); return ws.length > 0 && ws.every((w) => ts.some((t) => same(t, w))); };
const any = (ts, list) => list.some((p) => has(ts, p));

function wordsToNumber(text) {
  let total = 0, cur = 0, seen = false;
  for (const raw of toks(text)) {
    const w = raw in WORDS ? raw : /^[ובל]/.test(raw) && raw.slice(1) in WORDS ? raw.slice(1) : null;
    if (raw === 'מאות' && seen) { cur = (cur || 1) * 100; continue; }
    if (w) { if (w === 'אלף' || w === 'אלפיים') { total += WORDS[w]; cur = 0; } else cur += WORDS[w]; seen = true; } else if (seen && /^שקל|^ש"?ח|^₪/.test(raw)) return total + cur;
    else if (seen && !w) { total = 0; cur = 0; seen = false; }
  }
  return seen ? total + cur : 0;
}
const num = (s) => Number(s.replace(/,/g, ''));
const N = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)';
export function amountOf(text, needMoney) {
  const t = norm(text).replace(/\b\d{1,2}[./]\d{1,2}[./]\d{2,4}\b/g, ' ').replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ');
  const m = t.match(new RegExp(N + '\\s*' + MONEY, 'i')) || t.match(new RegExp(MONEY + '\\s*' + N, 'i')) || t.match(new RegExp('(?:בסך|סכום|ע"ס)\\s*:?\\s*' + N));
  if (m) return num(m[1]);
  if (needMoney) return 0;
  const all = [...t.matchAll(new RegExp('(?<![\\d.])' + N, 'g'))];
  return all.length ? num(all[all.length - 1][1]) : wordsToNumber(t);
}

// כל הוצאה יורדת מהתקציב של מי שדיווח, אלא אם נאמר אחרת: סימון, שם, "מהבית", בחירה שנזכרה או חשבון קבוע. hint: לאן זה נראה שייך, להצעה בלבד
export function mineFirst(q, me, text = '') {
  if (q.learned || q.to === 'bills' || q.to.startsWith('person:') || (q.to.startsWith('shared:') && /(?:^|\s)(?:מהבית|של הבית|מתקציב הבית|תקציב הבית|בשביל הבית)(?=\s|$|[,.])/.test(text))) return q;
  return { ...q, hint: q.to, to: 'person:' + me, billId: null, sure: true };
}
// "ב-10 תשלומים": כמה, והמשפט בלי זה, כדי שהמספר לא ייחשב למחיר
export function payments(text) {
  const m = String(text || '').match(/(?:^|\s)ב?-?\s?(\d{1,2}|[א-ת]+(?: עשרה?)?)\s+תשלומים(?=\s|$|[,.])/); if (!m) return { n: 1, text };
  const w = m[1].trim(), n = /^\d/.test(w) ? Number(w) : / עשרה?$/.test(w) ? (WORDS[w.replace(/ עשרה?$/, '').replace(/^ב/, '')] || 0) + 10 : WORDS[w] || WORDS[w.replace(/^ב/, '')] || 0;
  return n > 1 && n <= 60 ? { n, text: text.replace(m[0], ' ').replace(/\s+/g, ' ').trim() } : { n: 1, text };
}
// "3 שעות", "שעתיים", "שעה וחצי": משך זמן ולא מחיר
const HOURS = /(?:^|\s)[לבו]?-?(?:(שעתיים|שעה)|(\d+(?:\.\d+)?|[א-ת]+)(\s+וחצי)?\s+שעות)(\s+וחצי)?(?=$|[\s,.])/;
export function hoursOf(text) {
  const m = norm(text).match(HOURS); if (!m) return 0; const w = (m[2] || '').replace(/^ל(?=.{3,})/, '');
  const n = m[1] ? (m[1] === 'שעה' ? 1 : 2) : Number(w) || WORDS[w] || 0; return n ? n + (m[3] || m[4] ? 0.5 : 0) : 0;
}

const CATS = [
  ['fix', 'תיקון בבית', ['תיקון', 'תיקנו', 'טכנאי', 'אינסטלטור', 'חשמלאי', 'מקרר', 'מזגן', 'מכונת כביסה', 'מדיח', 'תנור', 'דוד', 'שיפוצניק', 'הנדימן', 'מחסני חשמל', 'טמבור']],
  ['ev', 'אירוע ומתנה', ['חתונה', 'מתנה', 'בר מצווה', 'בת מצווה', 'ברית', 'בריתה', 'יום הולדת', 'אירוע', 'חינה']],
  ['shared:super', 'סופר', ['סופר', 'סופרמרקט', 'מכולת', 'ירקות', 'ירקן', 'קצב', 'מאפייה', 'לחם', 'חלב', 'שופרסל', 'רמי לוי', 'יוחננוף', 'ויקטורי', 'טיב טעם', 'אושר עד', 'מגה', 'קרפור', 'חצי חינם', 'am pm']],
  ['shared:car', 'דלק, טעינה וחניה', ['דלק', 'תדלוק', 'טעינה', 'טעינת רכב', 'עמדת טעינה', 'תדלקתי', 'תידלקתי', 'בנזין', 'חניה', 'חנייה', 'פנגו', 'סלופארק', 'כביש 6', 'פז', 'סונול', 'דור אלון', 'מוסך']],
  ['fun', 'בילוי', ['מסעדה', 'מסעדת', 'סרט', 'קולנוע', 'אטרקציה', 'לונה פארק', 'פיצה', 'גלידה', 'המבורגר', 'וולט', 'wolt', 'תן ביס', 'סינמה סיטי', 'יס פלאנט', 'גימבורי', 'גן חיות', 'הצגה']],
  ['me', 'קפה', ['קפה', 'קפוצינו', 'ארומה', 'קופיקס', 'קפה גרג', 'לנדוור', 'מאפה']],
  ['me', 'אוכל', ['ארוחת צהריים', 'צהריים', 'פלאפל', 'שווארמה', 'סנדוויץ', 'כריך', 'חטיף']],
  ['me', 'בגדים', ['בגדים', 'בגד', 'נעליים', 'חולצה', 'מכנסיים', 'שמלה', 'זארה', 'קסטרו', 'פוקס', 'שיין', 'shein']],
  ['me', 'טיפוח', ['מספרה', 'תספורת', 'קוסמטיקה', 'לק', 'בושם']]
];
// קטגוריות משותפות שלא לכל משפחה יש. בלי הקטגוריה, ההוצאה הולכת לחלופה
const EXTRA = [
  ['clean', 'super', 'עוזרת בית', ['עוזרת', 'עוזר בית', 'מנקה', 'ניקיון', 'נקיון']],
  ['transit', 'car', 'תחבורה ציבורית', ['רכבת', 'אוטובוס', 'מונית', 'גט', 'יאנגו', 'רב קו', 'רבקו', 'תחבורה ציבורית', 'חופשי חודשי', 'מטרונית']],
  ['kids', 'super', 'צרכים של הילדים', ['חיתולים', 'מטרנה', 'ציוד לגן', 'ציוד לבית ספר', 'ציוד לבית הספר', 'ילקוט', 'קלמר', 'מחברות']],
  ['health', 'super', 'בריאות', ['תרופה', 'תרופות', 'בית מרקחת', 'סופר פארם', 'רופא', 'רופאה', 'רופא שיניים', 'משקפיים']],
  ['pets', 'super', 'חיות מחמד', ['וטרינר', 'אוכל לכלב', 'אוכל לחתול', 'אוכל לדגים']],
  ['house', 'me', 'דברים לבית', ['איקאה', 'כלי מיטה', 'מגבות', 'סירים']]
];
// איך קוראים לחשבונות הרכב בדיבור ובהודעות חיוב
const CAR = [
  [/צמיג/, ['צמיגים', 'צמיג', 'פנצ׳ר', "פנצ'ר", 'פנצר']], [/טיפול/, ['מוסך', 'טיפול רכב', 'טיפול שנתי', 'טיפול 10000', 'תיקון רכב', 'צמיגים', 'צמיג', 'מצבר']],
  [/טסט|רישוי/, ['טסט', 'אגרת רישוי', 'רישיון רכב', 'משרד הרישוי']], [/חובה/, ['ביטוח חובה']], [/מקיף|צד ג|ביטוח רכב/, ['מקיף', 'צד ג', "צד ג'", 'צד ג׳', 'ביטוח רכב']]
];
const STOP = new Set(['קנה', 'קנתה', 'שילם', 'שילמה', 'הוציא', 'הוציאה', 'מהתקציב', 'תקציב', 'קניתי', 'קנינו', 'שילמתי', 'שילמנו', 'הוצאתי', 'הוצאנו', 'עלה', 'עלתה', 'לי', 'לנו', 'של', 'על', 'ב', 'את', 'עם', 'היום', 'אתמול', 'שקל', 'שקלים', 'ש"ח', 'ש״ח', 'שח', 'בשקל', 'עוד', 'גם', 'רק', 'סכום', 'בסך', 'nis', 'ils']);
export const keyOf = (text) => toks(text).filter((t) => !/\d/.test(t) && !STOP.has(t) && !(t in WORDS)).slice(0, 3).join(' ');

import { billName, carOf } from './core.js';
// "מעיין קנתה קפה": שם שנאמר לבד הוא מי ששילם. "לנגה" או "של נגה" הם רק עבור מי. זיהוי הדיבור כותב לפעמים מעין או נוגה
const soft = (w) => w[0] + w.slice(1).replace(/[וי]/g, ''), sameName = (t, w) => t === w || (soft(w).length > 2 && soft(t) === soft(w));
export function payer(text, fam) {
  const ts = toks(text);
  return fam.people.find((p) => { const ws = toks(p.name), i = ts.findIndex((t) => ws[0] && sameName(t, ws[0])); if (i < 0 || !ws.every((w) => ts.some((t) => sameName(t, w)))) return false;
    const a = ts[i - 1], b = ts[i - 2]; return !['עבור', 'בשביל', 'עם'].includes(a) && !(a === 'של' && p.kind === 'child' && !/תקציב/.test(b || '')); }) || null;
}
// אותו חשבון בכמה רכבים: לפי שם הרכב במשפט. אם הוא לא נאמר, שואלים
const byCar = (fam, ts, list) => { const named = list.filter((b) => { const c = carOf(fam, b); return c && has(ts, c.name); }), b = named[0] || list[0]; return b && { b, sure: list.length < 2 || named.length === 1 }; };
// fam: התקציב. me: מזהה האדם שמדווח
export function understand(text, fam, me, label) {
  const ts = toks(label || text), who = label ? null : payer(text, fam), key = keyOf(label || text), mine = 'person:' + (who ? who.id : me), rest = who ? key.split(' ').filter((t) => !toks(who.name).some((w) => sameName(t, w))).join(' ') : key;
  // שעות בלי סכום: לפי המחיר לשעה של הקטגוריה
  const h = label ? 0 : hoursOf(text), cost = (to) => (h ? amountOf(norm(text).replace(HOURS, ' ')) || Math.round(h * (fam.shared.find((s) => 'shared:' + s.id === to)?.rate || 0)) : amountOf(text, !!label));
  const pick = (to, cat, more) => ({ amount: cost(to), hours: h, to, cat, key, sure: true, ...more });
  const ok = (to) => (to.startsWith('shared:') ? fam.shared.some((s) => 'shared:' + s.id === to) : to.startsWith('person:') ? fam.people.some((p) => 'person:' + p.id === to) : true);
  const L = key && Object.hasOwn(fam.learn || {}, key) ? fam.learn[key] : null;
  if (L) { const to = L.to === 'me' ? mine : L.to; if (ok(to)) return pick(to, L.cat || key, { learned: true, billId: fam.bills.some((b) => b.id === L.billId) ? L.billId : null }); }
  for (const [name, list] of CAR) if (any(ts, list)) { const m = byCar(fam, ts, fam.bills.filter((x) => x.group === 'car' && name.test(x.name))); if (m) return pick('bills', billName(fam, m.b), { billId: m.b.id, sure: m.sure }); }
  // מזונות: לפי השם במשפט, אחרת של מי שמדווח
  if (has(ts, 'מזונות')) { const all = fam.bills.filter((b) => b.name.includes('מזונות')), named = all.filter((b) => b.who && fam.people.some((p) => p.id === b.who && has(ts, p.name))), own = all.filter((b) => b.who === me), b = named[0] || own[0] || all[0]; return pick('bills', b ? b.name : 'מזונות', { billId: b ? b.id : null, sure: !!b && !has(ts, 'קיבלתי') && !has(ts, 'קיבלנו') && (all.length === 1 || named.length === 1 || (!named.length && own.length === 1)) }); }
  // פנסיה או ביטוח לאומי לעוזרת: חשבון שנתי, לא השכר השבועי שלה
  const extra = any(ts, ['עוזרת', 'לעוזרת', 'מנקה']) && ['פנסי', 'לאומי', 'הבראה', 'פיצוי'].find((w) => ts.some((t) => t.includes(w))); if (extra) { const b = fam.bills.find((x) => /עוזרת|מנקה/.test(x.name) && x.name.includes(extra)); return pick('bills', b ? b.name : 'תשלום לעוזרת', { billId: b ? b.id : null, sure: !!b }); }
  const fix = CATS[0]; if (any(ts, fix[2])) return pick('fix', fix[1]);
  // מתנה לילד שלנו היא פינוק של מי שקנה. מתנה לאירוע יורדת מקופת האירועים
  if (has(ts, 'מתנה') && any(ts, ['ילד', 'ילדה', 'ילדים', ...fam.people.filter((p) => p.kind === 'child').map((p) => p.name)])) return pick(mine, 'מתנה לילדים');
  const bill = fam.bills.filter((b) => b.name && (has(ts, b.name) || (b.name.includes(' או ') && b.name.split(' או ').some((n) => has(ts, n))))).sort((a, b) => b.name.length - a.name.length)[0];
  if (bill) { const m = bill.group === 'car' ? byCar(fam, ts, fam.bills.filter((b) => b.group === 'car' && b.name === bill.name)) : { b: bill, sure: true }; return pick('bills', billName(fam, m.b), { billId: m.b.id, sure: m.sure }); }
  const help = !ok('shared:clean') && any(ts, EXTRA[0][3]) && fam.bills.find((b) => /עוזרת|ני?קיון/.test(b.name) && !/פנסי|לאומי|הבראה|פיצוי|ביטוח/.test(b.name)); if (help) return pick('bills', help.name, { billId: help.id });
  // צעצוע הוא מותרות של מי שקנה. גם ביגוד, של מבוגר או של ילד
  if (any(ts, ['צעצוע', 'צעצועים', 'לגו', 'בובה', 'משחק', 'משחקים'])) return pick(mine, 'צעצועים');
  if (any(ts, ['בגדים', 'בגד', 'נעליים', 'נעלי', 'חולצה', 'מכנסיים', 'שמלה', 'מעיל']) && any(ts, ['ילד', 'ילדה', 'ילדים', ...fam.people.filter((p) => p.kind === 'child').map((p) => p.name)])) return pick(mine, 'בגדים לילדים');
  for (const [id, alt, cat, list] of EXTRA) if (any(ts, list)) { const to = ok('shared:' + id) ? 'shared:' + id : alt === 'me' ? mine : ok('shared:' + alt) ? 'shared:' + alt : null; if (to) return pick(to, cat); }
  const line = fam.shared.find((s) => s.name && has(ts, s.name)); if (line) return pick('shared:' + line.id, line.name);
  for (const [to, cat, list] of CATS.slice(1)) if (any(ts, list)) { const real = to === 'me' || (to === 'fun' && !fam.shared.some((s) => s.id === 'fun' && s.amount > 0)) ? mine : to === 'fun' ? 'shared:fun' : ok(to) ? to : fam.shared[0] ? 'shared:' + fam.shared[0].id : mine; return pick(real, cat); }
  return { ...pick(mine, rest || 'הוצאה'), sure: !!who };
}

const hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
// הודעת חיוב מחברת אשראי או מבנק. מחזיר null אם זו לא הודעת חיוב
export function parseSms(raw, today) {
  const t = norm(raw); if (!t || /קוד ה?(?:אימות|חד|כניסה|זיהוי|אישור|סודי)|(?:הקוד|קוד) (?:שלך|הוא)|סיסמ|verification code|otp/i.test(t)) return null;
  const amount = amountOf(t, true); if (!amount) return null;
  const refund = /זיכוי|זוכה|החזר כספי/.test(t);
  let shop = '';
  for (const re of [/(?:בבית (?:ה)?עסק|בית (?:ה)?עסק|אצל|לטובת)\s*:?\s*([^,.;\n]{2,40})/, new RegExp(MONEY + '\\s*(?:,)?\\s*ב-?\\s*["״]?([^\\d,.;"״][^,.;"״]{1,40})', 'i'), /\bב-\s?([^\d\s,.;][^,.;]{1,40})/, /\bat\s+([^,.;]{2,40})/i]) {
    const m = t.match(re); if (m) { shop = m[1]; break; }
  }
  shop = shop.replace(/\s+(?:בתאריך|ביום|בשעה|בסך|בכרטיס|בוצע|אושר|על סך|ע"ס|לפרטים|http|on \d|ב-?\d).*$/, '').replace(/\s*[-:]\s*$/, '').trim().replace(/^["״'](.*?)["״']?$/, '$1');
  let date = today; const d = [...t.matchAll(/\b(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\b(?!\s*(?:₪|ש))/g)].find((x) => +x[1] >= 1 && +x[1] <= 31 && +x[2] >= 1 && +x[2] <= 12);
  if (d) {
    let y = d[3] ? +d[3] + (d[3].length === 2 ? 2000 : 0) : +today.slice(0, 4);
    const mk = () => `${y}-${String(d[2]).padStart(2, '0')}-${String(d[1]).padStart(2, '0')}`;
    if (!d[3] && mk() > today) y--; if (mk() <= today) date = mk();
  }
  return { amount, shop: shop || 'חיוב', date, refund, sig: hash(t), bare: !shop };
}
// לרישום לבד צריך להיות בטוחים: קנייה שאושרה, בשקלים. לא סירוב, לא חיוב חודשי, לא יתרה ולא הפקדה
export const isCharge = (raw) => { const t = norm(raw); return new RegExp(MONEY, 'i').test(t) && /עסק|רכיש|קני|חויב|חיוב|שילמת|שולם|בכרטיס|purchase|transaction|charged|paid/i.test(t) && !/נדח|סורב|לא אושר|לא בוצע|בוטל|חיוב ה?חודשי|חיוב ה?קרוב|חיוב ה?הבא|יחויב|סך ה?חיובים|סה["״׳']?כ|יתרה|יתרת|הופקד|משכורת|הלוואה|מסגרת|מבצע|הטבה|הנחה|declined|refused|balance|cancel/i.test(t); };
export const splitMessages = (s) => { const byGap = s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean); if (byGap.length > 1) return byGap; const lines = s.split('\n').map((x) => x.trim()).filter(Boolean); return lines.length > 1 && lines.every((l) => amountOf(l, true)) ? lines : byGap; };
