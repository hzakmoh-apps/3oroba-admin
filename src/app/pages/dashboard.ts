import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cartons, colorsCount, itemsCount, money, num } from '../format';
import { PAIRS, Store } from '../store';
import { Icon, MoveTable, Shoe, Stack } from '../ui';

const TALLEST = 36;

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, Icon, MoveTable, RouterLink, Shoe, Stack],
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
  protected readonly colorsCount = colorsCount;
  protected readonly itemsCount = itemsCount;
  protected readonly low = computed(() => this.store.low().slice(0, 5));
  protected readonly moves = computed(() => this.store.data().moves.slice(0, 6));

  /** Items on the shelf, one bay for each category. */
  protected readonly shelf = computed(() => {
    const { categories, items } = this.store.data();
    return categories
      .map(({ name }) => {
        const own = items.filter((i) => i.category === name);
        return {
          name,
          items: own,
          qty: own.flatMap((i) => i.variants).reduce((t, v) => t + v.qty, 0),
        };
      })
      .filter((bay) => bay.items.length);
  });
  /** Cartons per drawn box: 1, 2, 5, 10, 20… so that the tallest pile still fits. */
  protected readonly unit = computed(() => {
    const most = Math.max(0, ...this.store.stock().map((r) => r.qty));
    for (let ten = 1; ; ten *= 10)
      for (const step of [1, 2, 5]) if (most <= step * ten * TALLEST) return step * ten;
  });

  protected readonly week = computed(() => {
    const sold = new Map<string, number>();
    for (const m of this.store.data().moves)
      if (m.kind === 'out') {
        const day = new Date(m.at).toDateString();
        sold.set(day, (sold.get(day) ?? 0) - m.qty);
      }
    const days = Array.from({ length: 7 }, (_, n) => {
      const date = new Date(this.today);
      date.setDate(date.getDate() - 6 + n);
      return { date, today: n === 6, qty: sold.get(date.toDateString()) ?? 0 };
    });
    return {
      days,
      most: Math.max(1, ...days.map((d) => d.qty)),
      total: days.reduce((t, d) => t + d.qty, 0),
    };
  });
}
