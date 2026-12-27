import { Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormField, form, validate } from '@angular/forms/signals';
import { cartons, ltr } from '../format';
import { MoveKind, PAIRS, Store } from '../store';
import { ColorName, FieldError, Icon, send } from '../ui';

@Component({
  selector: 'app-record',
  imports: [ColorName, FieldError, FormField, Icon, RouterLink],
  templateUrl: './record.html',
  styleUrl: './record.css',
})
export class Record {
  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly ltr = ltr;
  protected readonly cartons = cartons;
  protected readonly kinds = [
    { key: 'in', icon: 'plus', label: 'وارد', info: 'بضاعة جديدة دخلت المخزن' },
    { key: 'out', icon: 'arrow', label: 'بيع', info: 'كراتين خرجت من المخزن' },
    { key: 'adj', icon: 'edit', label: 'تسوية', info: 'تصحيح الرصيد بعد العد الفعلي' },
  ] as const;

  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  // Links from other pages choose the kind, the item and the color.
  private readonly model = linkedSignal(() => {
    const params = this.params();
    return {
      kind: (params.get('kind') ?? 'in') as MoveKind,
      item: params.get('item') ?? '',
      color: params.get('color') ?? '',
      qty: NaN,
      note: '',
    };
  });
  protected readonly item = computed(() =>
    this.store.data().items.find((i) => i.id === Number(this.model().item)),
  );
  protected readonly variant = computed(() =>
    this.item()?.variants.find((v) => v.color === this.model().color),
  );
  protected readonly balance = computed(() => this.variant()?.qty ?? 0);
  protected readonly delta = computed(() => {
    const { kind, qty } = this.model();
    return kind === 'out' ? -qty : kind === 'in' ? qty : qty - this.balance();
  });
  protected readonly f = form(this.model, (p) => {
    const error = (message: string) => ({ kind: 'invalid', message });
    validate(p.item, () => (this.item() ? undefined : error('اختر الصنف')));
    validate(p.color, () => (!this.item() || this.variant() ? undefined : error('اختر اللون')));
    validate(p.qty, ({ value, valueOf }) => {
      const kind = valueOf(p.kind);
      if (!Number.isInteger(value()) || value() < (kind === 'adj' ? 0 : 1))
        return error('اكتب عدد الكراتين كرقم صحيح');
      if (!this.variant()) return undefined;
      if (kind === 'out' && value() > this.balance()) return error(`الرصيد ${this.balance()} فقط`);
      if (kind === 'adj' && value() === this.balance()) return error('العدد مطابق للرصيد بالفعل');
      return undefined;
    });
  });

  /** An item with one color needs no choice. */
  protected itemChanged() {
    const variants = this.item()?.variants ?? [];
    this.f.color().reset(variants.length === 1 ? variants[0].color : '');
  }

  protected save(event: Event) {
    send(event, this.f, () => {
      const { kind, item, color, note } = this.f().value();
      if (this.store.move(Number(item), color, kind, this.delta(), note.trim()))
        this.f().reset({ kind, item, color, qty: NaN, note: '' });
    });
  }
}
