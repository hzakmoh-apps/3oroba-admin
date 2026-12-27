import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { cartons, matches, money } from '../format';
import { PAIRS, Store } from '../store';
import { ColorName, Icon, Shoe } from '../ui';

@Component({
  selector: 'app-stock',
  imports: [ColorName, Icon, RouterLink, Shoe],
  templateUrl: './stock.html',
  styleUrl: './stock.css',
})
export class Stock {
  protected readonly store = inject(Store);
  protected readonly pairs = PAIRS;
  protected readonly cartons = cartons;
  protected readonly money = money;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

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

  constructor() {
    // Links from the menu and other pages set the search or the filter.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.find.set(params.get('find') ?? '');
      this.only.set(params.get('only') ?? '');
    });
  }

  /** The filter lives in the address, so that the menu shows the same choice. */
  protected show(only: string, find = this.find()) {
    this.router.navigate([], { queryParams: { only: only || null, find: find || null } });
  }
}
