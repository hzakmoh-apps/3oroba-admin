export const num = (n: number) => n.toLocaleString('en-US');

/** Arabic plural: one, two, 3 to 10, everything else. */
function plural(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return `${num(n)} ${rest >= 3 && rest <= 10 ? few : many}`;
}
export const cartons = (n: number) => plural(n, 'كرتونة', 'كرتونتين', 'كراتين', 'كرتونة');
export const itemsCount = (n: number) => plural(n, 'صنف واحد', 'صنفان', 'أصناف', 'صنفًا');
export const colorsCount = (n: number) => plural(n, 'لون واحد', 'لونان', 'ألوان', 'لونًا');

export const money = (n: number) => `${num(n)} ج`;

/** Keeps a size range such as 32–36 in reading order inside plain Arabic text. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

/** Makes search forgiving: أسود and اسود match, and so do ة/ه and ى/ي. */
export const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');

/** True when every word of `query` is somewhere in `text`. */
export const matches = (text: string, query: string) =>
  norm(query)
    .split(' ')
    .every((word) => norm(text).includes(word));

const ONES =
  'واحد اثنان ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة عشرة أحد_عشر اثنا_عشر ثلاثة_عشر أربعة_عشر خمسة_عشر ستة_عشر سبعة_عشر ثمانية_عشر تسعة_عشر'
    .split(' ')
    .map((w) => w.replace('_', ' '));
const TENS = 'عشرون ثلاثون أربعون خمسون ستون سبعون ثمانون تسعون'.split(' ');
const HUNDREDS = 'مئة مئتان ثلاثمئة أربعمئة خمسمئة ستمئة سبعمئة ثمانمئة تسعمئة'.split(' ');
/** One, two, 3 to 10, 11 to 99, and after a round hundred. */
const SCALES = [
  ['مليار', 'ملياران', 'مليارات', 'مليارًا'],
  ['مليون', 'مليونان', 'ملايين', 'مليونًا'],
  ['ألف', 'ألفان', 'آلاف', 'ألفًا'],
];

function below1000(n: number): string[] {
  const rest = n % 100;
  const parts = n >= 100 ? [HUNDREDS[Math.floor(n / 100) - 1]] : [];
  if (rest && rest < 20) parts.push(ONES[rest - 1]);
  else if (rest) {
    if (rest % 10) parts.push(ONES[(rest % 10) - 1]);
    parts.push(TENS[Math.floor(rest / 10) - 2]);
  }
  return parts;
}

/** Joins a number to the noun it counts: مئتان + ألف = مئتا ألف. */
function counted(parts: string[], rest: number, [one, , few, many]: string[]): string {
  const noun = rest >= 3 && rest <= 10 ? few : rest > 10 ? many : one;
  const number = parts.join(' و');
  return `${rest ? number : number.replace(/ان$/, 'ا')} ${noun}`;
}

/** Whole pounds in Arabic words, as written on a bill. */
export function inWords(n: number): string {
  if (n === 0) return 'صفر جنيه';
  if (n === 1) return 'جنيه واحد';
  if (n === 2) return 'جنيهان';
  const parts = SCALES.flatMap((scale, i) => {
    const count = Math.floor(n / 1000 ** (3 - i)) % 1000;
    if (count <= 2) return count ? [scale[count - 1]] : [];
    return [counted(below1000(count), count % 100, scale)];
  });
  parts.push(...below1000(n % 1000));
  return counted(parts, n % 100, ['جنيه', '', 'جنيهات', 'جنيهًا']);
}
