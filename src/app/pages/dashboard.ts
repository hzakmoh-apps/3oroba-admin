import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SalesChart } from '../chart';
import { cartons, money, num } from '../format';
import { salesOf } from '../sales';
import { PAIRS, Store } from '../store';
import { ColorName, Icon, MoveTable, Shoe } from '../ui';

@Component({
  selector: 'app-dashboard',
  imports: [ColorName, DatePipe, Icon, MoveTable, RouterLink, SalesChart, Shoe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  protected readonly store = inject(Store);
  protected readonly today = new Date();
  protected readonly pairs = PAIRS;
  protected readonly money = money;
  protected readonly num = num;
  protected readonly cartons = cartons;
  protected readonly periods = [
    { days: 7, label: '7 أيام' },
    { days: 30, label: '30 يومًا' },
  ];
  protected readonly period = signal(this.periods[0]);
  protected readonly low = computed(() => this.store.low().slice(0, 4));
  protected readonly moves = computed(() => this.store.data().moves.slice(0, 6));

  protected readonly sales = computed(() => {
    const sales = salesOf(this.store.data().moves, this.period().days);
    const { total, previous } = sales;
    return { ...sales, change: previous && Math.round((100 * (total - previous)) / previous) };
  });
  protected readonly best = computed(() => {
    const { byItem } = this.sales();
    return this.store
      .data()
      .items.map((item) => ({ item, sold: byItem.get(item.id) ?? 0 }))
      .filter((r) => r.sold)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 4);
  });

  /** Colors by state, for the bar and its legend. */
  protected readonly states = computed(() => {
    const [stock, low] = [this.store.stock(), this.store.low()];
    const none = low.filter((r) => !r.qty).length;
    return [
      { key: 'ok', label: 'متوفر', count: stock.length - low.length },
      { key: 'low', label: 'ناقص', count: low.length - none },
      { key: 'none', label: 'نفد', count: none },
    ];
  });
  protected readonly categories = computed(() => {
    const total = this.store.total();
    return this.store
      .data()
      .categories.map(({ name }) => {
        const qty = this.store
          .stock()
          .filter((r) => r.item.category === name)
          .reduce((t, r) => t + r.qty, 0);
        return { name, qty, share: total && (100 * qty) / total };
      })
      .sort((a, b) => b.qty - a.qty);
  });
}
