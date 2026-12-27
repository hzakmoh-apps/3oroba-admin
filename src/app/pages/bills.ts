import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { matches, money } from '../format';
import { Store, balanceOf } from '../store';
import { Icon } from '../ui';

@Component({
  selector: 'app-bills',
  imports: [DatePipe, Icon, RouterLink],
  templateUrl: './bills.html',
})
export class Bills {
  protected readonly store = inject(Store);
  protected readonly money = money;
  protected readonly balanceOf = balanceOf;
  protected readonly find = signal('');
  protected readonly bills = computed(() =>
    this.store.data().bills.filter((b) => matches(`${b.no} ${b.customer}`, this.find())),
  );
}
