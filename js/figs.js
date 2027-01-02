// דמות לכל אחד: צורה, צבע, אביזר, תנועה, ומה סופרים. לפניה שורה של שבעה: כל אחד הוא התקציב של יום אחד, כמו הבננות של הקופים
import { days, gear } from './apes.js';
const INK = '#17403d', r1 = (n) => Math.round(n * 10) / 10;
const ring = (n, f) => 'M' + Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = f(a, i); return `${r1(64 + r * Math.cos(a))} ${r1(66 + r * Math.sin(a))}`; }).join('L') + 'Z';
// המספרים נשמרים, ולכן מוסיפים רק בסוף. y: כמה להוריד את הפנים בצורות צרות למעלה
const SHAPE = [
  ['ריבוע', 'M46 22 H82 Q106 22 106 46 V90 Q106 113 82 113 H46 Q22 113 22 90 V46 Q22 22 46 22Z', 4], ['עיגול', 'M64 19 A47 47 0 0 1 64 113 A47 47 0 0 1 64 19Z', 4],
  ['טיפה', 'M64 6 Q76 30 95 40 Q114 54 110 80 Q104 113 64 113 Q24 113 18 80 Q14 54 33 40 Q52 30 64 6Z', 12], ['אבן', 'M40 22 Q64 10 88 22 Q116 36 110 72 Q106 113 64 113 Q22 113 18 72 Q12 36 40 22Z', 2],
  ['ענן', 'M36 113 Q10 113 13 88 Q6 62 30 54 Q34 20 64 19 Q94 20 98 54 Q122 62 115 88 Q118 113 92 113Z', 8], ['לב', 'M64 115 Q12 82 12 50 Q14 20 40 18 Q56 18 64 32 Q72 18 88 18 Q114 20 116 50 Q116 82 64 115Z', 4],
  ['כוכב', ring(10, (a, i) => (i % 2 ? 37 : 56)), 10], ['פרח', ring(96, (a) => 45 + 6 * Math.cos(8 * a)), 8],
  ['רוח', 'M20 114 V62 Q20 17 64 17 Q108 17 108 62 V114 L93 103 L78.500 114 L64 103 L49.500 114 L35 103Z', 0], ['חתול', 'M23 12 L46 28 Q64 23 82 28 L105 12 Q114 42 110 72 Q106 113 64 113 Q22 113 18 72 Q14 42 23 12Z', 6],
  ['דובי', 'M30 32 A15 15 0 1 1 52 22 Q64 18 76 22 A15 15 0 1 1 98 32 Q110 48 110 68 Q108 113 64 113 Q20 113 18 68 Q18 48 30 32Z', 8], ['משולש', 'M64 14 Q71 14 77 25 L112 96 Q119 112 103 113 H25 Q9 112 16 96 L51 25 Q57 14 64 14Z', 22]
];
const HOUSE = ['בית', 'M64 14 L108 50 V102 Q108 113 97 113 H31 Q20 113 20 102 V50Z', 16];
export const FSHAPES = SHAPE.map((x) => x[0]);
// אביזרים משותפים עם הקופים. המספר הוא המקום ברשימה שלהם
export const FGEAR = [['בלי', -1], ['כובע', 0], ['פרח', 1], ['משקפיים', 3], ['אוזניות', 4], ['כתר', 5], ['בנדנה', 6], ['כובע מסיבה', 7], ['קשת', 8], ['משקפי שמש', 9]];
const TREAT = [
  ['כוכבים', 'M0 -12 L3.700 -4.200 L12 -3.300 L5.800 2.500 L7.500 11 L0 6.700 L-7.500 11 L-5.800 2.500 L-12 -3.300 L-3.700 -4.200Z', '#ffc93d', '#dd9f16', ''],
  ['לבבות', 'M0 11 Q-12 2 -11 -5 Q-9 -11 -4 -10 Q-1 -9 0 -5 Q1 -9 4 -10 Q9 -11 11 -5 Q12 2 0 11Z', '#ff7f8f', '#d9475c', '<path d="M-7 -5 q1 -2 3 -2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  ['עוגיות', 'M0 -11 A11 11 0 0 1 0 11 A11 11 0 0 1 0 -11Z', '#d99a5b', '#a8683a', '<g fill="#6b4226"><circle cx="-4" cy="-4" r="2"/><circle cx="4" cy="-2" r="2"/><circle cx="-2" cy="4" r="2"/><circle cx="5" cy="5" r="1.600"/></g>'],
  ['בלונים', 'M0 -13 Q9 -13 9 -3 Q9 5 1.500 8 L3.500 11 H-3.500 L-1.500 8 Q-9 5 -9 -3 Q-9 -13 0 -13Z', '#8f9dff', '#5f6ed8', '<path d="M-4 -7 q1 -3 3 -3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  ['פרחים', 'M0 -12 Q5 -12 5 -6 Q11 -8 12 -3 Q12 2 7 3 Q10 8 6 10.500 Q2 12 0 7 Q-2 12 -6 10.500 Q-10 8 -7 3 Q-12 2 -12 -3 Q-11 -8 -5 -6 Q-5 -12 0 -12Z', '#f49ac1', '#d0628f', '<circle r="3.600" fill="#ffd34d"/>'],
  ['תפוחים', 'M0 -6 Q4 -10 8 -8 Q12 -5 11 1 Q9 11 4 11 Q0 9.500 -4 11 Q-9 11 -11 1 Q-12 -5 -8 -8 Q-4 -10 0 -6Z', '#ef6a5b', '#bf4034', '<path d="M0 -6 Q0 -10 2 -13" stroke="#7a5a22" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M2 -10 q5 -4 7 0 q-4 3 -7 0Z" fill="#6cc070"/>']
];
export const TREATS = TREAT.map((x) => x[0]), FMOVES = ['רגוע', 'מנופף', 'קופץ', 'רוקד', 'מהנהן', 'קורץ'];
const at = (l, i) => l[i] ?? l[0], dark = (h, k = 0.72) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
let uid = 0;
function treat(t, x, y, v, id) {
  const [, d, fill, line, more] = at(TREAT, t), full = `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="1.500" stroke-linejoin="round"/>${more}`, none = `<path d="${d}" fill="#fff" fill-opacity=".75" stroke="${line}" stroke-width="1.300" stroke-dasharray="2.500 2.500" stroke-linejoin="round" opacity=".6"/>`;
  return `<g transform="translate(${x} ${y})">${v === 1 ? full : !v ? none : `${none}<clipPath id="${id}"><rect x="-14" y="${r1(12 - 25 * v)}" width="28" height="30"/></clipPath><g clip-path="url(#${id})">${full}</g>`}</g>`;
}
export const treatIcon = (t) => `<svg aria-hidden="true" width="26" height="26" viewBox="-14 -14 28 28">${treat(t, 0, 0, 1, '')}</svg>`;
const row = (t, list) => { const gap = Math.min(23, 156 / Math.max(1, list.length)), x0 = 86 + ((list.length - 1) * gap) / 2, u = ++uid; return list.map((v, i) => treat(t, r1(x0 - i * gap), 146, v, `tr${u}-${i}`)).join(''); };
const norm = (f) => ({ s: 0, g: 0, m: 0, k: 0, ...f });
// חריגה: ענן גשם מעל הראש
const CLOUD = '<g><path d="M36 22 Q24 22 26 11 Q28 1 40 3 Q46 -9 62 -7 Q76 -7 80 3 Q96 0 98 12 Q98 22 88 22Z" fill="#9fb0bd"/><path d="M40 28 l-3 8 M56 28 l-3 8 M72 28 l-3 8 M88 28 l-3 8" stroke="#6fb4ea" stroke-width="3.500" stroke-linecap="round"/></g>';
function body(f, col, over, mood, still) {
  const [, d, dy] = f.s === 'home' ? HOUSE : at(SHAPE, f.s), ln = dark(col), wave = f.m === 1 && !over && !still, house = f.s === 'home', y = 50, mouth = over ? 'M54 72 Q64 62 74 72' : mood === 'fast' ? 'M56 68 H72' : 'M52 64 Q64 79 76 64';
  const arm = (x, up, c) => `<g class="${c}"><path d="${up ? `M${x - 3} 82 q16 -4 17 -22` : `M${x} 80 q${x < 64 ? -11 : 11} 6 ${x < 64 ? -7 : 7} 18`}" stroke="${ln}" stroke-width="7" fill="none" stroke-linecap="round"/></g>`, g = at(FGEAR, f.g)[1];
  return `<g class="mk ${still || over ? '' : 'm' + (f.m || 0)}">${house ? '' : `<path d="M48 110 v8 M80 110 v8" stroke="${ln}" stroke-width="8" stroke-linecap="round"/>${arm(18, false, '')}${arm(110, wave, wave ? 'ar' : '')}`}<g class="hd"><path d="${d}" fill="${col}" stroke="${col}" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linejoin="round" transform="translate(64 66) scale(.9) translate(-64 -66)" stroke-dasharray="46 400" stroke-dashoffset="-6"/>
<g transform="translate(0 ${dy})"><g class="ey l"><circle cx="52" cy="${y}" r="5.200" fill="${INK}"/><circle cx="53.800" cy="${y - 1.800}" r="1.700" fill="#fff"/></g><g class="ey r"><circle cx="76" cy="${y}" r="5.200" fill="${INK}"/><circle cx="77.800" cy="${y - 1.800}" r="1.700" fill="#fff"/></g>${over ? `<path d="M45 43 l9 -3 M83 43 l-9 -3" stroke="${INK}" stroke-width="2.600" stroke-linecap="round"/><path d="M84 57 q6 8 0 10.500 q-6 -2.500 0 -10.500Z" fill="#7cc4ff"/>` : ''}<path d="${mouth}" fill="none" stroke="${INK}" stroke-width="3.400" stroke-linecap="round"/><circle cx="42" cy="61" r="5" fill="#ff7f8f" opacity=".45"/><circle cx="86" cy="61" r="5" fill="#ff7f8f" opacity=".45"/>${g < 0 || house || (over && ![3, 4, 9].includes(g)) ? '' : `<g transform="${[3, 9].includes(g) ? '' : `translate(0 ${Math.min(0, 2 - dy)})`}">${gear[g](dark(col, 0.62), dark(col, 0.45))}</g>`}</g>${over ? CLOUD : ''}</g></g>`;
}
export function fig(f, col, left, budget, mood, span = 7) {
  f = norm(f); const list = span ? days(left, budget, span) : [];
  return `<svg class="apex" aria-hidden="true" viewBox="0 -14 172 ${list.length ? 180 : 142}"><g transform="translate(22)"><ellipse cx="64" cy="121" rx="66" ry="7" fill="${dark(col)}" opacity=".2"/>${body(f, col, left < 0, mood)}</g>${row(f.k, list)}</svg>`;
}
// רק הדמות, לרשימות ולפס
export const figHead = (f, col, left = 1, mood = 'ok') => `<svg class="apehead" aria-hidden="true" viewBox="18 -12 136 136"><g transform="translate(22)">${body(norm(f), col, left < 0, mood, true)}</g></svg>`;
