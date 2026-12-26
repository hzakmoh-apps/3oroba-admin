import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cartons, colorsCount, money } from '../format';
import { PAIRS, Store } from '../store';
import { Icon, MoveTable, Shoe } from '../ui';

@Component({
  selector: 'app-dashboard',
  imports: [DatePipe, Icon, MoveTable, RouterLink, Shoe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  protected readonly store = inject(Store);
  protected readonly today = new Date();
  protected readonly pairs = PAIRS;
  protected readonly money = money;
  protected readonly cartons = cartons;
  protected readonly colorsCount = colorsCount;
  protected readonly low = computed(() => this.store.low().slice(0, 4));
  protected readonly moves = computed(() => this.store.data().moves.slice(0, 6));
  protected readonly bars = computed(() =>
    this.store.data().categories.map(({ name }) => {
      const qty = this.store
        .stock()
        .filter((r) => r.item.category === name)
        .reduce((t, r) => t + r.qty, 0);
      return { name, qty, width: (100 * qty) / (this.store.total() || 1) };
    }),
  );
}
