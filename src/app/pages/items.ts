import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { itemsCount, ltr, matches, money } from '../format';
import { Item, PAIRS, Store } from '../store';
import { ColorName, Icon, Shoe } from '../ui';

const NONE = { q: '', category: '', brand: '', color: '', sizes: '' };

@Component({
  selector: 'app-items',
  imports: [ColorName, FormField, Icon, RouterLink, Shoe],
  templateUrl: './items.html',
  styleUrl: './items.css',
})
export class Items {
  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly money = money;
  protected readonly ltr = ltr;
  protected readonly itemsCount = itemsCount;
  protected readonly showFilters = signal(false);
  private readonly query = signal(NONE);
  protected readonly f = form(this.query);
  protected readonly active = computed(() => {
    const { q, ...filters } = this.query();
    return Object.values(filters).filter(Boolean).length;
  });
  protected readonly rows = computed(() => {
    const { q, category, brand, color, sizes } = this.query();
    return this.store
      .data()
      .items.filter(
        (i) =>
          matches(i.name, q) &&
          (!category || i.category === category) &&
          (!brand || i.brand === brand) &&
          (!sizes || i.sizes === sizes) &&
          (!color || i.variants.some((v) => v.color === color)),
      )
      .map((item) => ({
        item,
        qty: item.variants.reduce((t, v) => t + v.qty, 0),
        low: item.variants.some((v) => v.qty < item.lowAt),
      }));
  });

  protected clear() {
    this.query.set(NONE);
  }

  protected remove(item: Item) {
    this.store.removeItem(item);
  }
}
