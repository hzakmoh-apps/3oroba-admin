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
