import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { FormField, form, validate } from '@angular/forms/signals';
import { cartons, ltr, matches, money } from '../format';
import { MoveKind, PAIRS, Store } from '../store';
import { ColorName, FieldError, Icon, KINDS, MoveTable, Shoe, send } from '../ui';

const PAGE = 20;

@Component({
  selector: 'app-stock',
  imports: [ColorName, FieldError, FormField, Icon, MoveTable, Shoe],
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

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  protected readonly find = signal('');
  protected readonly only = signal('');
  protected readonly filters = computed(() => {
    const stock = this.store.stock();
    return [
      { key: '', label: 'الكل', count: stock.length },
      { key: 'low', label: 'ناقص', count: this.store.low().length },
      { key: 'none', label: 'نفد', count: stock.filter((r) => !r.qty).length },
    ];
  });
  protected readonly rows = computed(() =>
    this.store
      .stock()
      .filter(
        (r) =>
          matches(`${r.item.name} ${r.color}`, this.find()) &&
          (this.only() !== 'low' || r.qty < r.item.lowAt) &&
          (this.only() !== 'none' || !r.qty),
      ),
  );

  private blank(params: ParamMap) {
    const { items } = this.store.data();
    const item = items.find((i) => String(i.id) === params.get('item')) ?? items[0];
    const color = item?.variants.find((v) => v.color === params.get('color'))?.color;
    return {
      kind: (params.get('kind') === 'in' ? 'in' : 'out') as MoveKind,
      item: String(item?.id ?? ''),
      color: color ?? item?.variants[0].color ?? '',
      qty: NaN,
      note: '',
    };
  }
  private readonly model = signal(this.blank(this.route.snapshot.queryParamMap));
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
    // Links from the menu and other pages set the search, the filter or the form.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.find.set(params.get('find') ?? '');
      this.only.set(params.get('only') ?? '');
      if (!params.has('item')) return;
      this.model.set(this.blank(params));
      afterNextRender(() => this.toForm(), { injector: this.injector });
    });
  }

  protected toForm() {
    this.f.qty().focusBoundControl();
  }

  /** The filter lives in the address, so that the menu shows the same choice. */
  protected show(only: string, find = this.find()) {
    this.router.navigate([], { queryParams: { only: only || null, find: find || null } });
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
