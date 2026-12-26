import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { cartons, ltr, matches } from '../format';
import { MoveKind, PAIRS, Store } from '../store';
import { FieldError, KINDS, MoveTable, Shoe, send } from '../ui';

const PAGE = 20;

@Component({
  selector: 'app-stock',
  imports: [FieldError, FormField, MoveTable, Shoe],
  templateUrl: './stock.html',
  styleUrl: './stock.css',
})
export class Stock {
  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly ltr = ltr;
  protected readonly cartons = cartons;
  protected readonly kinds = Object.entries(KINDS);

  protected readonly find = signal('');
  protected readonly rows = computed(() =>
    this.store.stock().filter((r) => matches(`${r.item.name} ${r.color}`, this.find())),
  );

  private readonly blank = () => {
    const first = this.store.data().items[0];
    return {
      kind: 'out' as MoveKind,
      item: String(first?.id ?? ''),
      color: first?.variants[0].color ?? '',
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
