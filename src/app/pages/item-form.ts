import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ltr, money } from '../format';
import { Item, PAIRS, Store, Variant } from '../store';
import { ColorName, FieldError, Icon, Stack, send } from '../ui';

@Component({
  selector: 'app-item-form',
  imports: [ColorName, FieldError, FormField, Icon, RouterLink, Stack],
  templateUrl: './item-form.html',
  styleUrl: './item-form.css',
})
export class ItemForm {
  /** From the address; missing for a new item. */
  readonly id = input<string>();

  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  protected readonly pairs = PAIRS;
  protected readonly money = money;
  protected readonly ltr = ltr;

  protected readonly old = computed(() =>
    this.store.data().items.find((i) => i.id === Number(this.id())),
  );
  protected readonly missing = computed(() => !!this.id() && !this.old());

  // The form starts again only for another item, not whenever stock changes in the background.
  private readonly model = linkedSignal({
    source: this.id,
    computation: () => {
      const i = this.old();
      return {
        name: i?.name ?? '',
        category: i?.category ?? '',
        brand: i?.brand ?? '',
        sizes: i?.sizes ?? '',
        pairPrice: i?.pairPrice ?? NaN,
        lowAt: i?.lowAt ?? 10,
        variants: (i?.variants ?? []) as Variant[],
      };
    },
  });
  protected readonly f = form(this.model, (p) => {
    const required = (message: string) => ({ kind: 'required', message });
    validate(p.name, ({ value }) => (value().trim() ? undefined : required('اكتب اسم الصنف')));
    validate(p.category, ({ value }) => (value() ? undefined : required('اختر الفئة')));
    validate(p.sizes, ({ value }) => (value() ? undefined : required('اختر المقاسات')));
    validate(p.pairPrice, ({ value }) =>
      value() > 0 ? undefined : required('اكتب سعرًا أكبر من صفر'),
    );
    validate(p.lowAt, ({ value }) =>
      Number.isInteger(value()) && value() >= 0
        ? undefined
        : required('اكتب رقمًا صحيحًا، صفر أو أكثر'),
    );
    validate(p.variants, ({ value }) =>
      value().length ? undefined : required('اختر لونًا واحدًا على الأقل'),
    );
  });

  protected readonly cartonPrice = computed(() => {
    const price = this.f.pairPrice().value();
    return price > 0 ? money(price * PAIRS) : '—';
  });
  protected readonly sizeList = computed(() => {
    const from = parseInt(this.f.sizes().value());
    return from ? Array.from({ length: PAIRS }, (_, n) => from + n) : [];
  });
  protected readonly colors = computed(() => {
    const chosen = this.f.variants().value();
    return this.store.data().colors.map(({ name }) => ({
      name,
      on: chosen.some((v) => v.color === name),
      qty: this.old()?.variants.find((v) => v.color === name)?.qty ?? 0,
    }));
  });

  protected toggle(color: string) {
    const variants = this.f.variants();
    variants.value.update((list) =>
      list.some((v) => v.color === color)
        ? list.filter((v) => v.color !== color)
        : [...list, { color, qty: 0 }],
    );
    variants.markAsTouched();
  }

  protected async pick(color: string, event: Event) {
    const el = event.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    try {
      this.setImage(color, await shrink(file));
    } catch {
      this.store.notify('تعذر فتح الصورة', 'اختر صورة من نوع JPG أو PNG.');
    }
  }

  protected setImage(color: string, image?: string) {
    this.f
      .variants()
      .value.update((list) => list.map((v) => (v.color === color ? { ...v, image } : v)));
  }

  protected save(event: Event) {
    send(event, this.f, () => {
      const item: Item = { id: this.old()?.id ?? Date.now(), ...this.f().value() };
      if (this.store.saveItem(item)) this.router.navigateByUrl('/items');
    });
  }
}

/** Small enough for browser storage: at most 480px on the long side. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}
