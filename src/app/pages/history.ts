import { Component, computed, inject, signal } from '@angular/core';
import { ltr } from '../format';
import { Store } from '../store';
import { KINDS, MoveTable } from '../ui';

const PAGE = 20;

@Component({
  selector: 'app-history',
  imports: [MoveTable],
  templateUrl: './history.html',
})
export class History {
  protected readonly store = inject(Store);
  protected readonly ltr = ltr;

  protected readonly item = signal('');
  protected readonly kind = signal('');
  protected readonly limit = signal(PAGE);
  private readonly ofItem = computed(() =>
    this.store.data().moves.filter((m) => !this.item() || m.itemId === Number(this.item())),
  );
  protected readonly filters = computed(() => {
    const moves = this.ofItem();
    return [
      { key: '', label: 'الكل', count: moves.length },
      ...Object.entries(KINDS).map(([key, label]) => ({
        key,
        label,
        count: moves.filter((m) => m.kind === key).length,
      })),
    ];
  });
  protected readonly moves = computed(() =>
    this.ofItem().filter((m) => !this.kind() || m.kind === this.kind()),
  );
  protected readonly shown = computed(() => this.moves().slice(0, this.limit()));

  protected show(kind: string) {
    this.kind.set(kind);
    this.limit.set(PAGE);
  }

  protected pickItem(event: Event) {
    this.item.set((event.target as HTMLSelectElement).value);
    this.limit.set(PAGE);
  }

  protected more() {
    this.limit.update((n) => n + PAGE);
  }
}
