import { Injectable, computed, signal } from '@angular/core';
import { cartons, money, norm } from './format';

export const PAIRS = 5;
const KEY = 'oroba.v1';
const UNDO_MS = 10_000;

export interface Variant {
  color: string;
  qty: number;
  image?: string;
}
export interface Item {
  id: number;
  name: string;
  category: string;
  brand: string;
  sizes: string;
  pairPrice: number;
  lowAt: number;
  variants: Variant[];
}
export type MoveKind = 'out' | 'in' | 'adj';
export interface Move {
  itemId: number;
  itemName: string;
  color: string;
  kind: MoveKind;
  qty: number;
  left: number;
  at: string;
  note: string;
}
export interface Attr {
  name: string;
  hex?: string;
}
export type AttrKind = 'categories' | 'brands' | 'colors' | 'sizes';
export interface Data {
  items: Item[];
  moves: Move[];
  categories: Attr[];
  brands: Attr[];
  colors: Attr[];
  sizes: Attr[];
}
interface Toast {
  title: string;
  info: string;
  undo?: Data;
  /** Set on one-tap sales, so that repeated taps add up to one sale. */
  sale?: string;
}

const FIELD = { categories: 'category', brands: 'brand', sizes: 'sizes' } as const;

@Injectable({ providedIn: 'root' })
export class Store {
  readonly data = signal<Data>(load());
  readonly toast = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly stock = computed(() =>
    this.data().items.flatMap((item) => item.variants.map((v) => ({ item, ...v }))),
  );
  readonly low = computed(() =>
    this.stock()
      .filter((r) => r.qty < r.item.lowAt)
      .sort((a, b) => a.qty - b.qty),
  );
  readonly total = computed(() => this.stock().reduce((t, r) => t + r.qty, 0));
  readonly value = computed(() =>
    this.stock().reduce((t, r) => t + r.qty * r.item.pairPrice * PAIRS, 0),
  );
  readonly hex = computed(() => new Map(this.data().colors.map((c) => [c.name, c.hex ?? '#fff'])));

  constructor() {
    // Another open tab changed the data: take it, so that this tab does not overwrite it.
    addEventListener('storage', (e) => {
      if (e.key !== KEY) return;
      this.data.set(load());
      this.dismiss();
    });
  }

  sell(itemId: number, color: string): boolean {
    return this.move(itemId, color, 'out', -1, '', `${itemId}|${color}`);
  }

  /** Adds `delta` cartons (negative to take out). Refuses to go below zero. */
  move(
    itemId: number,
    color: string,
    kind: MoveKind,
    delta: number,
    note = '',
    sale?: string,
  ): boolean {
    const d = this.data();
    const item = d.items.find((i) => i.id === itemId);
    const variant = item?.variants.find((v) => v.color === color);
    if (!item || !variant || !Number.isInteger(delta) || !delta) return false;
    const left = variant.qty + delta;
    if (left < 0) return false;

    const again = !!sale && this.toast()?.sale === sale;
    const qty = again ? d.moves[0].qty + delta : delta;
    const entry: Move = {
      itemId,
      itemName: item.name,
      color,
      kind,
      qty,
      left,
      at: new Date().toISOString(),
      note,
    };
    const n = Math.abs(qty);
    const verb = kind === 'out' ? 'تم بيع' : kind === 'in' ? 'تمت إضافة' : 'تمت تسوية';
    const price = kind === 'out' ? `${money(n * PAIRS * item.pairPrice)}، ` : '';
    return this.commit(
      {
        ...d,
        items: d.items.map((i) =>
          i === item
            ? { ...i, variants: i.variants.map((v) => (v === variant ? { ...v, qty: left } : v)) }
            : i,
        ),
        moves: [entry, ...(again ? d.moves.slice(1) : d.moves)],
      },
      {
        title: `${verb} ${cartons(n)}: ${item.name} ${color}`,
        info: `${price}الباقي ${left}`,
        undo: again ? this.toast()?.undo : d,
        sale,
      },
    );
  }

  /** Stock counts always come from the store: the form cannot change them. */
  saveItem(input: Item): boolean {
    const d = this.data();
    const old = d.items.find((i) => i.id === input.id);
    const qtyOf = (color: string) => old?.variants.find((v) => v.color === color)?.qty ?? 0;
    const kept = old?.variants.filter(
      (v) => v.qty > 0 && !input.variants.some((x) => x.color === v.color),
    );
    const item: Item = {
      ...input,
      name: input.name.trim(),
      variants: [...input.variants.map((v) => ({ ...v, qty: qtyOf(v.color) })), ...(kept ?? [])],
    };
    return this.commit(
      {
        ...d,
        items: old ? d.items.map((i) => (i === old ? item : i)) : [...d.items, item],
        moves: d.moves.map((m) => (m.itemId === item.id ? { ...m, itemName: item.name } : m)),
      },
      { title: `تم حفظ ${item.name}`, info: '', undo: d },
    );
  }

  removeItem(item: Item): boolean {
    const d = this.data();
    return this.commit(
      { ...d, items: d.items.filter((i) => i.id !== item.id) },
      { title: `تم حذف ${item.name}`, info: 'سجل حركاته ما زال محفوظًا', undo: d },
    );
  }

  /** How many items use this attribute. */
  uses(kind: AttrKind, name: string): number {
    return this.data().items.filter((i) =>
      kind === 'colors' ? i.variants.some((v) => v.color === name) : i[FIELD[kind]] === name,
    ).length;
  }

  attrExists(kind: AttrKind, name: string, except?: string): boolean {
    return this.data()[kind].some((a) => a.name !== except && norm(a.name) === norm(name));
  }

  /** Adds an attribute, or changes `old` everywhere it is used. */
  saveAttr(kind: AttrKind, attr: Attr, old?: string): boolean {
    const d = this.data();
    const list = old ? d[kind].map((a) => (a.name === old ? attr : a)) : [...d[kind], attr];
    const next: Data = { ...d, [kind]: list };
    if (old && old !== attr.name) {
      const swap = (name: string) => (name === old ? attr.name : name);
      next.items = d.items.map((i) =>
        kind === 'colors'
          ? { ...i, variants: i.variants.map((v) => ({ ...v, color: swap(v.color) })) }
          : { ...i, [FIELD[kind]]: swap(i[FIELD[kind]]) },
      );
      if (kind === 'colors') next.moves = d.moves.map((m) => ({ ...m, color: swap(m.color) }));
    }
    return this.commit(next, { title: `تم حفظ ${attr.name}`, info: '', undo: d });
  }

  removeAttr(kind: AttrKind, name: string): boolean {
    if (this.uses(kind, name)) return false;
    const d = this.data();
    return this.commit(
      { ...d, [kind]: d[kind].filter((a) => a.name !== name) },
      { title: `تم حذف ${name}`, info: '', undo: d },
    );
  }

  undo() {
    const prev = this.toast()?.undo;
    if (prev && this.persist(prev)) this.dismiss();
  }

  /** A message without undo, such as an error. */
  notify(title: string, info: string) {
    this.show({ title, info });
  }

  dismiss() {
    clearTimeout(this.timer);
    this.toast.set(null);
  }

  private commit(next: Data, toast: Toast): boolean {
    if (!this.persist(next)) return false;
    this.show(toast);
    return true;
  }

  private persist(next: Data): boolean {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      this.notify(
        'لم يتم الحفظ',
        'مساحة التخزين في المتصفح ممتلئة. احذف بعض الصور ثم حاول مرة أخرى.',
      );
      return false;
    }
    this.data.set(next);
    return true;
  }

  private show(toast: Toast) {
    clearTimeout(this.timer);
    this.toast.set(toast);
    this.timer = setTimeout(() => this.toast.set(null), UNDO_MS);
  }
}

function load(): Data {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // Unreadable data: start from the sample.
  }
  return sample();
}

function sample(): Data {
  const item = (
    id: number,
    name: string,
    category: string,
    brand: string,
    sizes: string,
    pairPrice: number,
    stock: Record<string, number>,
  ): Item => ({
    id,
    name,
    category,
    brand,
    sizes,
    pairPrice,
    lowAt: 10,
    variants: Object.entries(stock).map(([color, qty]) => ({ color, qty })),
  });
  const items = [
    item(1, 'كارجو بناتي', 'بناتي', '', '32–36', 170, { أسود: 24, بيج: 18, وردي: 6 }),
    item(2, 'شراب بناتي', 'بناتي', '', '32–36', 110, { أسود: 30, أبيض: 22 }),
    item(3, 'شراب رجالي', 'رجالي', '', '42–46', 105, { أسود: 35, رمادي: 20, كحلي: 4 }),
    item(4, 'شراب بيبي', 'بيبي', '', '22–26', 90, { وردي: 15, أزرق: 12 }),
    item(5, 'بيبي نور', 'بيبي', 'نور', '22–26', 140, { أبيض: 9, وردي: 3 }),
  ];
  // Newest first: days ago, item, color, kind, cartons. Balances are worked out backwards from today.
  const history: [number, number, string, MoveKind, number][] = [
    [0, 3, 'أسود', 'out', -5],
    [0, 1, 'أسود', 'out', -2],
    [0, 1, 'بيج', 'in', 10],
    [1, 5, 'وردي', 'out', -4],
    [1, 2, 'أبيض', 'adj', -1],
    [2, 1, 'وردي', 'out', -6],
    [2, 4, 'أزرق', 'in', 12],
    [3, 2, 'أسود', 'out', -9],
    [4, 3, 'كحلي', 'out', -3],
    [5, 1, 'أسود', 'out', -8],
    [5, 5, 'أبيض', 'out', -3],
    [6, 4, 'وردي', 'out', -5],
    [7, 3, 'رمادي', 'out', -4],
    [8, 2, 'أبيض', 'out', -5],
    [9, 1, 'أسود', 'out', -4],
    [10, 4, 'أزرق', 'out', -6],
    [10, 1, 'بيج', 'out', -3],
    [11, 3, 'أسود', 'in', 20],
    [12, 5, 'وردي', 'out', -2],
    [12, 2, 'أسود', 'out', -3],
    [13, 1, 'وردي', 'out', -4],
    [14, 3, 'أسود', 'out', -7],
    [15, 2, 'أسود', 'in', 25],
    [16, 4, 'وردي', 'out', -6],
    [17, 1, 'أسود', 'in', 20],
    [18, 3, 'رمادي', 'out', -3],
    [19, 1, 'أسود', 'out', -5],
    [20, 2, 'أبيض', 'out', -7],
    [21, 5, 'أبيض', 'in', 12],
    [22, 4, 'أزرق', 'out', -4],
    [23, 3, 'كحلي', 'out', -5],
    [24, 2, 'أسود', 'out', -6],
    [25, 1, 'بيج', 'out', -9],
    [26, 3, 'أسود', 'out', -4],
    [27, 1, 'وردي', 'in', 15],
    [28, 4, 'وردي', 'out', -8],
    [29, 2, 'أسود', 'out', -5],
  ];
  const left = new Map(items.flatMap((i) => i.variants.map((v) => [i.id + v.color, v.qty])));
  const moves = history.map(([days, itemId, color, kind, qty], n): Move => {
    const key = itemId + color;
    const after = left.get(key)!;
    left.set(key, after - qty);
    return {
      itemId,
      itemName: items[itemId - 1].name,
      color,
      kind,
      qty,
      left: after,
      at: new Date(Date.now() - days * 86_400_000 - n * 60_000).toISOString(),
      note: '',
    };
  });
  return {
    items,
    moves,
    categories: [{ name: 'بناتي' }, { name: 'رجالي' }, { name: 'بيبي' }],
    brands: [{ name: 'نور' }],
    sizes: [{ name: '22–26' }, { name: '32–36' }, { name: '42–46' }],
    colors: [
      { name: 'أسود', hex: '#1f2937' },
      { name: 'بيج', hex: '#d8c3a5' },
      { name: 'وردي', hex: '#efa6b8' },
      { name: 'أبيض', hex: '#ffffff' },
      { name: 'رمادي', hex: '#9ca3af' },
      { name: 'كحلي', hex: '#1e3a6e' },
      { name: 'أزرق', hex: '#5b93db' },
    ],
  };
}
