import { TestBed } from '@angular/core/testing';
import { cartons, matches } from './format';
import { salesOf } from './sales';
import { Move, Store } from './store';

describe('Store', () => {
  let store: Store;
  const qty = (id: number, color: string) =>
    store.stock().find((r) => r.item.id === id && r.color === color)?.qty;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    store = TestBed.inject(Store);
  });
  afterEach(() => vi.useRealTimers());

  it('starts with the sample totals', () => {
    expect([store.total(), store.value(), store.low().length]).toEqual([198, 120925, 4]);
  });

  it('has a sample history whose balances add up', () => {
    const { items, moves } = store.data();
    for (const { id, variants } of items)
      for (const { color, qty: now } of variants) {
        const own = moves.filter((m) => m.itemId === id && m.color === color);
        own.forEach((m, n) => expect(m.left).toBe(n ? own[n - 1].left - own[n - 1].qty : now));
        own.forEach((m) => expect(m.left - m.qty).toBeGreaterThanOrEqual(0));
      }
  });

  it('adds repeated taps into one sale and undoes them together', () => {
    const before = store.data().moves.length;
    store.sell(1, 'أسود');
    store.sell(1, 'أسود');
    expect(qty(1, 'أسود')).toBe(22);
    expect(store.data().moves.length).toBe(before + 1);
    expect(store.data().moves[0]).toMatchObject({ qty: -2, left: 22 });
    store.undo();
    expect(qty(1, 'أسود')).toBe(24);
    expect(store.data().moves.length).toBe(before);
    store.undo();
    expect(store.total()).toBe(198);
  });

  it('starts a new sale for another color or once undo has gone', () => {
    const before = store.data().moves.length;
    store.sell(1, 'أسود');
    store.sell(1, 'بيج');
    vi.advanceTimersByTime(10_000);
    expect(store.toast()).toBeNull();
    store.sell(1, 'بيج');
    expect(store.data().moves.length).toBe(before + 3);
  });

  it('never goes below zero', () => {
    for (let i = 0; i < 3; i++) expect(store.sell(5, 'وردي')).toBe(true);
    expect(store.sell(5, 'وردي')).toBe(false);
    expect(store.move(5, 'أبيض', 'out', -10)).toBe(false);
    expect([qty(5, 'وردي'), qty(5, 'أبيض')]).toEqual([0, 9]);
  });

  it('keeps data after a reload', () => {
    store.sell(1, 'أسود');
    TestBed.resetTestingModule();
    store = TestBed.inject(Store);
    expect(qty(1, 'أسود')).toBe(23);
  });

  it('saving an item cannot change or drop stock', () => {
    const item = store.data().items[0];
    const moves = store.data().moves.filter((m) => m.itemId === 1).length;
    store.saveItem({
      ...item,
      name: ' كارجو جديد ',
      variants: [
        { color: 'أسود', qty: 999 },
        { color: 'أزرق', qty: 5 },
      ],
    });
    expect(store.data().items[0].variants.map((v) => [v.color, v.qty])).toEqual([
      ['أسود', 24],
      ['أزرق', 0],
      ['بيج', 18],
      ['وردي', 6],
    ]);
    expect(store.data().moves.filter((m) => m.itemName === 'كارجو جديد').length).toBe(moves);
  });

  it('renames attributes everywhere and keeps the ones in use', () => {
    store.saveAttr('colors', { name: 'زهري', hex: '#f00' }, 'وردي');
    expect(qty(5, 'زهري')).toBe(3);
    expect(store.data().moves.some((m) => m.color === 'وردي')).toBe(false);
    store.saveAttr('categories', { name: 'بنات' }, 'بناتي');
    expect(store.uses('categories', 'بنات')).toBe(2);
    expect(store.removeAttr('categories', 'بنات')).toBe(false);
    expect(store.attrExists('colors', 'اسود')).toBe(true);
  });

  it('changes nothing when the browser cannot save', () => {
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(store.sell(1, 'أسود')).toBe(false);
    full.mockRestore();
    expect(qty(1, 'أسود')).toBe(24);
    expect(store.toast()?.undo).toBeUndefined();
  });
});

it('formats and searches Arabic', () => {
  expect([1, 2, 3, 11, 103].map(cartons)).toEqual([
    'كرتونة',
    'كرتونتين',
    '3 كراتين',
    '11 كرتونة',
    '103 كراتين',
  ]);
  expect(matches('شراب رجالي أسود', 'اسود رجالى')).toBe(true);
  expect(matches('شراب رجالي أسود', 'أبيض')).toBe(false);
});

it('adds up sales by day, by item and against the days before', () => {
  const move = (ago: number, itemId: number, kind: 'out' | 'in', qty: number) =>
    ({ itemId, kind, qty, at: new Date(2026, 2, 10 - ago, 23, 30).toISOString() }) as Move;
  const moves = [
    move(0, 1, 'out', -2),
    move(0, 1, 'in', 50),
    move(6, 2, 'out', -3),
    move(7, 1, 'out', -4),
    move(13, 1, 'out', -1),
    move(14, 1, 'out', -9),
  ];
  const { days, total, previous, byItem } = salesOf(moves, 7, new Date(2026, 2, 10, 9));
  expect(days.map((d) => d.qty)).toEqual([3, 0, 0, 0, 0, 0, 2]);
  expect([total, previous, [...byItem]]).toEqual([
    5,
    5,
    [
      [1, 2],
      [2, 3],
    ],
  ]);
});
