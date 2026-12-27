import { TestBed } from '@angular/core/testing';
import { cartons, inWords, matches } from './format';
import { salesOf } from './sales';
import { BillDraft, Move, Store } from './store';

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

  const draft = (over: Partial<BillDraft> = {}): BillDraft => ({
    cashier: 'admin',
    seller: '',
    customer: 'مجدي عمر',
    phone: '',
    mobile: '',
    address: '',
    previous: 1000,
    paid: 0,
    lines: [
      { itemId: 1, color: 'أسود', qty: 2, discount: 0 },
      { itemId: 3, color: 'رمادي', qty: 3, discount: 10 },
    ],
    ...over,
  });

  it('saves a bill, takes it out of stock and undoes both', () => {
    const before = store.data().moves.length;
    const bill = store.addBill(draft())!;
    expect(bill).toMatchObject({ no: 1, code: 1, total: 1700 + 1418 });
    expect([qty(1, 'أسود'), qty(3, 'رمادي')]).toEqual([22, 17]);
    expect(store.data().moves[0]).toMatchObject({ kind: 'out', qty: -3, left: 17 });
    expect(store.data().moves.length).toBe(before + 2);
    store.undo();
    expect([store.total(), store.data().bills.length]).toEqual([198, 0]);
  });

  it('refuses a bill for more than the stock, even split over two lines', () => {
    const half = { itemId: 5, color: 'وردي', qty: 2, discount: 0 };
    expect(store.addBill(draft({ lines: [half, half] }))).toBeUndefined();
    expect(store.addBill(draft({ lines: [] }))).toBeUndefined();
    expect([store.total(), store.data().bills.length]).toEqual([198, 0]);
  });

  it('remembers a customer, what is left and the last payment', () => {
    const lines = [{ itemId: 1, color: 'أسود', qty: 1, discount: 0 }];
    const first = store.addBill(draft({ lines, paid: 500, mobile: '0100' }))!;
    store.addBill(draft({ lines, customer: 'مجدى  عمر', previous: 1350 }));
    store.addBill(draft({ lines, customer: 'سعيد' }));
    expect(store.customers().get('مجدي عمر')).toMatchObject({
      code: 1,
      balance: 2200,
      lastPaid: 500,
      lastPaidAt: first.at,
    });
    expect(store.data().bills.map((b) => [b.no, b.code])).toEqual([
      [3, 2],
      [2, 1],
      [1, 1],
    ]);
  });

  it('opens data saved before bills existed', () => {
    const { bills, phone, ...old } = store.data();
    localStorage.setItem('oroba.v1', JSON.stringify(old));
    TestBed.resetTestingModule();
    store = TestBed.inject(Store);
    expect([store.data().bills, store.data().phone]).toEqual([[], '']);
    expect(store.addBill(draft())?.no).toBe(1);
  });
});

it('writes pounds in words', () => {
  const words: [number, string][] = [
    [0, 'صفر جنيه'],
    [5, 'خمسة جنيهات'],
    [12, 'اثنا عشر جنيهًا'],
    [100, 'مئة جنيه'],
    [850, 'ثمانمئة وخمسون جنيهًا'],
    [2000, 'ألفا جنيه'],
    [3105, 'ثلاثة آلاف ومئة وخمسة جنيهات'],
    [27200, 'سبعة وعشرون ألفًا ومئتا جنيه'],
    [200000, 'مئتا ألف جنيه'],
    [1000021, 'مليون وواحد وعشرون جنيهًا'],
  ];
  for (const [n, text] of words) expect(inWords(n)).toBe(text);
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
