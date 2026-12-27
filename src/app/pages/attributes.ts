import { Component, computed, inject, input, signal } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { itemsCount, ltr } from '../format';
import { Attr, AttrKind, PAIRS, Store } from '../store';
import { FieldError, Icon, ColorName, send } from '../ui';

@Component({
  selector: 'app-attr-list',
  imports: [FieldError, FormField, Icon, ColorName],
  templateUrl: './attr-list.html',
  styleUrl: './attr-list.css',
})
export class AttrList {
  readonly kind = input.required<AttrKind>();
  /** Plural title, singular name and the text of the add button. */
  readonly title = input.required<string>();
  readonly one = input.required<string>();
  readonly add = input.required<string>();

  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly ltr = ltr;
  protected readonly itemsCount = itemsCount;
  /** Name being edited, '' for a new one, null when the form is closed. */
  protected readonly editing = signal<string | null>(null);
  private readonly model = signal({ name: '', hex: '#1d5bd6', from: NaN });
  protected readonly f = form(this.model, (p) => {
    validate(p.name, ({ value }) => {
      if (this.kind() === 'sizes') return undefined;
      if (!value().trim()) return { kind: 'required', message: `اكتب ${this.one()}` };
      return this.taken(value()) ? { kind: 'taken', message: 'هذا الاسم موجود بالفعل' } : undefined;
    });
    validate(p.from, ({ value }) => {
      if (this.kind() !== 'sizes') return undefined;
      if (!Number.isInteger(value()) || value() < 1 || value() > 60)
        return { kind: 'range', message: 'اكتب مقاسًا صحيحًا من 1 إلى 60' };
      return this.taken(range(value()))
        ? { kind: 'taken', message: 'هذه المقاسات موجودة بالفعل' }
        : undefined;
    });
  });
  protected readonly preview = computed(() => {
    const from = this.f.from().value();
    return from > 0 ? range(from) : '';
  });
  protected readonly rows = computed(() =>
    this.store.data()[this.kind()].map((a) => ({
      ...a,
      uses: this.store.uses(this.kind(), a.name),
    })),
  );

  private taken(name: string) {
    return this.store.attrExists(this.kind(), name, this.editing() || undefined);
  }

  protected open(attr?: Attr) {
    this.f().reset({
      name: attr?.name ?? '',
      hex: attr?.hex ?? '#1d5bd6',
      from: attr ? parseInt(attr.name) : NaN,
    });
    this.editing.set(attr?.name ?? '');
  }

  protected save(event: Event) {
    send(event, this.f, () => {
      const { name, hex, from } = this.f().value();
      const kind = this.kind();
      const attr: Attr =
        kind === 'sizes'
          ? { name: range(from) }
          : kind === 'colors'
            ? { name: name.trim(), hex }
            : { name: name.trim() };
      if (this.store.saveAttr(kind, attr, this.editing() || undefined)) this.editing.set(null);
    });
  }

  protected remove(name: string) {
    if (this.store.removeAttr(this.kind(), name)) this.editing.set(null);
  }
}

const range = (from: number) => `${from}–${from + PAIRS - 1}`;

@Component({
  selector: 'app-attributes',
  imports: [AttrList],
  template: `
    <div class="page">
      <div>
        <h1>الفئات والخصائص</h1>
        <p class="muted">القوائم التي تختار منها عند إضافة صنف. لا يمكن حذف ما هو مستخدم في صنف.</p>
      </div>
      <div class="halves">
        <div class="page">
          <app-attr-list kind="categories" title="الفئات" one="الفئة" add="إضافة فئة" />
          <app-attr-list kind="sizes" title="المقاسات" one="المقاسات" add="إضافة مقاسات" />
        </div>
        <div class="page">
          <app-attr-list kind="colors" title="الألوان" one="اللون" add="إضافة لون" />
          <app-attr-list kind="brands" title="الماركات" one="الماركة" add="إضافة ماركة" />
        </div>
      </div>
    </div>
  `,
})
export class Attributes {}
