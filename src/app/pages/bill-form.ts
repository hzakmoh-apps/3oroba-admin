import { Component, computed, inject, signal } from '@angular/core';
import { FormField, applyEach, form, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../auth';
import { cartons, money, norm } from '../format';
import { Customer, PAIRS, Store, lineTotal } from '../store';
import { FieldError, Icon, send } from '../ui';

const line = () => ({ stock: '', qty: NaN, discount: 0 });

@Component({
  selector: 'app-bill-form',
  imports: [FieldError, FormField, Icon, RouterLink],
  templateUrl: './bill-form.html',
  styleUrl: './bill-form.css',
})
export class BillForm {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly auth = inject(Auth);
  protected readonly money = money;
  protected readonly cartons = cartons;

  /** Every color that can be sold, by the value of its option. */
  protected readonly stock = computed(
    () =>
      new Map(
        this.store.stock().map((r) => [
          `${r.item.id}|${r.color}`,
          {
            itemId: r.item.id,
            color: r.color,
            name: `${r.item.name} ${r.color}`,
            qty: r.qty,
            price: r.item.pairPrice * PAIRS,
          },
        ]),
      ),
  );
  private readonly model = signal({
    customer: '',
    mobile: '',
    phone: '',
    address: '',
    seller: '',
    previous: 0,
    paid: 0,
    lines: [line()],
  });
  protected readonly known = signal<Customer | undefined>(undefined);
  protected readonly totals = computed(() => {
    const { lines, previous, paid } = this.model();
    const each = lines.map(
      (l) => lineTotal(l.qty, this.stock().get(l.stock)?.price ?? 0, l.discount) || 0,
    );
    const bill = each.reduce((t, n) => t + n, 0);
    const account = bill + (previous || 0);
    return {
      each,
      bill,
      account,
      left: account - (paid || 0),
      qty: lines.reduce((t, l) => t + (l.qty || 0), 0),
    };
  });

  protected readonly f = form(this.model, (p) => {
    const error = (message: string) => ({ kind: 'invalid', message });
    validate(p.customer, ({ value }) => (value().trim() ? undefined : error('اكتب اسم العميل')));
    applyEach(p.lines, (l) => {
      validate(l.stock, ({ value, valueOf }) => {
        if (!this.stock().has(value())) return error('اختر الصنف');
        return valueOf(p.lines).filter((x) => x.stock === value()).length > 1
          ? error('هذا الصنف مكرر، اجمع الكمية في سطر واحد')
          : undefined;
      });
      validate(l.qty, ({ value, valueOf }) => {
        if (!Number.isInteger(value()) || value() < 1) return error('اكتب عددًا صحيحًا');
        const left = this.stock().get(valueOf(l.stock))?.qty;
        return left !== undefined && value() > left ? error(`الرصيد ${left} فقط`) : undefined;
      });
      validate(l.discount, ({ value }) =>
        value() >= 0 && value() <= 100 ? undefined : error('من 0 إلى 100'),
      );
    });
    validate(p.previous, ({ value }) =>
      Number.isInteger(value()) ? undefined : error('اكتب المبلغ بالجنيه بدون كسور'),
    );
    validate(p.paid, ({ value }) => {
      if (!Number.isInteger(value()) || value() < 0) return error('اكتب المبلغ بالجنيه بدون كسور');
      return value() > Math.max(0, this.totals().account)
        ? error('المدفوع أكبر من إجمالي الحساب')
        : undefined;
    });
  });

  /** Fills in what we know, and clears it again when the name becomes someone else's. */
  protected customerChanged() {
    const before = this.known();
    const c = this.store.customers().get(norm(this.model().customer));
    this.known.set(c);
    if (!c && !before) return;
    this.model.update((m) => ({
      ...m,
      mobile: c?.mobile ?? '',
      phone: c?.phone ?? '',
      address: c?.address ?? '',
      previous: c?.balance ?? 0,
    }));
  }

  protected add() {
    this.f.lines().value.update((all) => [...all, line()]);
  }

  protected remove(index: number) {
    this.f.lines().value.update((all) => all.filter((_, n) => n !== index));
  }

  protected save(event: Event) {
    send(event, this.f, () => {
      const { lines, ...rest } = this.f().value();
      const bill = this.store.addBill({
        ...rest,
        cashier: this.auth.user() ?? '',
        lines: lines.map(({ stock, qty, discount }) => {
          const { itemId, color } = this.stock().get(stock)!;
          return { itemId, color, qty, discount };
        }),
      });
      if (bill) this.router.navigate(['/bills', bill.no]);
    });
  }
}
