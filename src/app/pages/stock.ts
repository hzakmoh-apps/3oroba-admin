import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormField, form, validate } from '@angular/forms/signals';
import { cartons, ltr, matches, money } from '../format';
import { MoveKind, PAIRS, Store } from '../store';
import { FieldError, Icon, KINDS, MoveTable, Shoe, Stack, send } from '../ui';

const PAGE = 20;

@Component({
  selector: 'app-stock',
  imports: [FieldError, FormField, Icon, MoveTable, Shoe, Stack],
  templateUrl: './stock.html',
  styleUrl: './stock.css',
})
export class Stock {
  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly ltr = ltr;
  protected readonly cartons = cartons;
  protected readonly money = money;
  protected readonly kinds = Object.entries(KINDS);

  /** Links from other pages can fill in the search, the filter or the form. */
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly find = signal(this.params.get('find') ?? '');
  protected readonly only = signal(this.params.get('only') ?? '');
  protected readonly filters = computed(() => {
    const stock = this.store.stock();
    return [
      { key: '', label: 'الكل', count: stock.length },
      { key: 'low', label: 'ناقص', count: this.store.low().length },
      { key: 'none', label: 'نفد', count: stock.filter((r) => !r.qty).length },
    ];
  });
  protected readonly groups = computed(() =>
    this.store
      .data()
      .items.map((item) => ({
        item,
        qty: item.variants.reduce((t, v) => t + v.qty, 0),
        variants: item.variants.filter(
          (v) =>
            matches(`${item.name} ${v.color}`, this.find()) &&
            (this.only() !== 'low' || v.qty < item.lowAt) &&
            (this.only() !== 'none' || !v.qty),
        ),
      }))
      .filter((g) => g.variants.length),
  );

  private readonly blank = () => {
    const { items } = this.store.data();
    const item = items.find((i) => String(i.id) === this.params.get('item')) ?? items[0];
    const color = item?.variants.find((v) => v.color === this.params.get('color'))?.color;
    return {
      kind: (this.params.get('kind') === 'in' ? 'in' : 'out') as MoveKind,
      item: String(item?.id ?? ''),
      color: color ?? item?.variants[0].color ?? '',
      qty: NaN,
      note: '',
    };
  };
  private readonly model = signal(this.blank());
  protected readonly item = computed(() =>
    this.store.data().items.find((i) => i.id === Number(this.model().item)),
  );
  protected readonly balance = computed(
    () => this.item()?.variants.find((v) => v.color === this.model().color)?.qty ?? 0,
  );
  protected readonly f = form(this.model, (p) => {
    validate(p.qty, ({ value, valueOf }) => {
      const kind = valueOf(p.kind);
      const error = (message: string) => ({ kind: 'qty', message });
      if (!Number.isInteger(value()) || value() < (kind === 'adj' ? 0 : 1))
        return error('اكتب عدد الكراتين كرقم صحيح');
      if (kind === 'out' && value() > this.balance()) return error(`الرصيد ${this.balance()} فقط`);
      if (kind === 'adj' && value() === this.balance()) return error('العدد مطابق للرصيد بالفعل');
      return undefined;
    });
  });

  protected readonly historyItem = signal('');
  protected readonly limit = signal(PAGE);
  protected readonly history = computed(() =>
    this.store
      .data()
      .moves.filter((m) => !this.historyItem() || m.itemId === Number(this.historyItem())),
  );
  protected readonly shownHistory = computed(() => this.history().slice(0, this.limit()));

  constructor() {
    if (this.params.has('item')) afterNextRender(() => this.toForm());
  }

  protected toForm() {
    this.f.qty().focusBoundControl();
  }

  protected clear() {
    this.find.set('');
    this.only.set('');
  }

  protected firstColor() {
    this.f.color().value.set(this.item()?.variants[0].color ?? '');
  }

  protected filterHistory(event: Event) {
    this.historyItem.set((event.target as HTMLSelectElement).value);
    this.limit.set(PAGE);
  }

  protected more() {
    this.limit.update((n) => n + PAGE);
  }

  protected save(event: Event) {
    send(event, this.f, () => {
      const { kind, item, color, qty, note } = this.f().value();
      const delta = kind === 'out' ? -qty : kind === 'in' ? qty : qty - this.balance();
      if (this.store.move(Number(item), color, kind, delta, note.trim()))
        this.f().reset({ kind, item, color, qty: NaN, note: '' });
    });
  }
}
