import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { inWords, num } from '../format';
import { Store, balanceOf } from '../store';
import { Icon } from '../ui';

@Component({
  selector: 'app-bill',
  imports: [DatePipe, Icon, RouterLink],
  templateUrl: './bill.html',
  styleUrl: './bill.css',
})
export class BillPage {
  /** From the address. */
  readonly no = input.required<string>();

  protected readonly store = inject(Store);
  protected readonly num = num;
  protected readonly inWords = inWords;
  protected readonly balanceOf = balanceOf;
  protected readonly bill = computed(() =>
    this.store.data().bills.find((b) => b.no === Number(this.no())),
  );
  protected readonly qty = computed(() => this.bill()?.lines.reduce((t, l) => t + l.qty, 0) ?? 0);

  // shortcut: ids of new items are long times, so the bill shows the last 4 digits; replace when items get their own codes.
  protected code = (itemId: number) => itemId % 10_000;

  protected print() {
    window.print();
  }
}
