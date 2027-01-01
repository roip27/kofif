// עץ הבננות: לכל אחד ענף עם בננה לכל יום בשבוע. הבננות שנשארו הן הימים שהכסף עוד מספיק להם
import { daysBetween } from './core.js';
const DAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'], NAMES = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
// מחזיר לכל יום: כמה מהבננה נשאר (0 עד 1), ואיזה סוג: need ליום שעוד לא עבר, saved ליום שעבר ולא נאכל, off לפני שהתחלנו
export function bananas(r, w, start, today) {
  const now = Math.max(0, Math.min(6, daysBetween(w.start, today))), first = start > w.start ? daysBetween(w.start, start) : 0, span = 7 - first, one = r.budget > 0 ? r.budget / span : 0; let b = one ? Math.max(0, r.left / one) : 0; const total = b, out = DAYS.map((d, i) => ({ d, i, v: 0, k: i < first ? 'off' : i < now ? 'past' : 'need', now: i === now }));
  for (let i = now; i < 7 && b > 0.02; i++) { out[i].v = Math.min(1, b); b -= out[i].v; } for (let i = now - 1; i >= first && b > 0.02; i--) { out[i].v = Math.min(1, b); out[i].k = 'saved'; b -= out[i].v; }
  const left = 7 - now, extra = total - left, last = Math.min(6, now + Math.ceil(total - 0.08) - 1);
  const say = r.left < 0 ? ['over', 'נגמר, ויש חריגה'] : !one ? ['none', 'עוד אין תקציב'] : total < 0.08 ? ['over', 'נגמר להשבוע'] : total >= left - 0.02 ? (extra >= 0.75 ? ['good', Math.round(extra) <= 1 ? 'מספיק, ונחסך יום' : Math.round(extra) === 2 ? 'מספיק, ונחסכו יומיים' : `מספיק, ונחסכו ${Math.round(extra)} ימים`] : ['good', 'מספיק עד סוף השבוע']) : ['fast', `מספיק עד ${NAMES[last]}${last === now ? ', היום' : ''}`];
  return { list: out, one, total, state: say[0], say: say[1] };
}
const B = 'M0 0 Q-15 23 6 52 Q11 57 15 51 Q4 28 9 1Z';
const banana = (x, y, { v, k, now }, id) => { if (k === 'off') return ''; const empty = `<path d="${B}" fill="#0a4a41" stroke="${k === 'need' ? '#ff9b85' : '#3f8f7e'}" stroke-width="2" stroke-dasharray="3.5 4"/>`, full = `<path d="${B}" fill="${k === 'saved' ? '#9be08c' : '#ffd34d'}"/><path d="M1 4 Q-8 26 9 51" stroke="${k === 'saved' ? '#5fb653' : '#e8a91b'}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`; return `<g transform="translate(${x} ${y})">${v < 0.98 ? (v > 0.02 ? `<clipPath id="${id}e"><rect x="-20" y="${2 + 54 * v}" width="50" height="70"/></clipPath><g clip-path="url(#${id}e)">${empty}</g>` : empty) : ''}${v > 0.02 ? (v < 0.98 ? `<clipPath id="${id}"><rect x="-16" y="-2" width="40" height="${4 + 54 * v}"/></clipPath><g clip-path="url(#${id})">${full}</g>` : full) : ''}<path d="M0 1 L1 -7 H8 L9 1Z" fill="#7a5a22"/></g>`; };
// הענף עצמו, בננות ואותיות הימים מתחת
export function branch(t, id) {
  return `<svg class="branch" aria-hidden="true" viewBox="0 0 330 104"><path d="M334 22 Q280 2 180 9 T8 7" stroke="#8a5f3e" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M330 19 Q280 0 180 6.500 T10 5" stroke="#b07f57" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 4 Q8 -10 -4 -6 Q4 8 20 4Z" fill="#4fc09a"/>${t.list.map((x, i) => { const cx = 296 - i * 43; return banana(cx, 15, x, `${id}-${i}`) + (x.k === 'off' ? '' : (x.now ? `<circle cx="${cx + 5}" cy="89" r="12.500" fill="#fff"/>` : '') + `<text x="${cx + 5}" y="94.500" text-anchor="middle" font-size="15" font-weight="600" fill="${x.now ? '#0e5a4f' : x.k === 'need' ? '#fff' : '#8fc4b7'}">${x.d}</text>`); }).join('')}</svg>`;
}
const leaf = (x, y, a, k, c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0 Q50 -34 118 -4 Q60 26 0 0Z" fill="${c}"/><path d="M6 0 Q60 -6 108 -4" stroke="#2f9a78" stroke-width="2.500" fill="none"/></g>`;
export const crown = `<svg class="crown" aria-hidden="true" viewBox="0 0 190 170">${leaf(176, 96, 205, 1.15, '#3aa984')}${leaf(176, 96, 176, 1.3, '#4fc09a')}${leaf(176, 96, 150, 1.05, '#3aa984')}${leaf(176, 96, 236, 0.95, '#4fc09a')}</svg>`;
