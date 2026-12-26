import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth';
import { Store } from './store';
import { Icon } from './ui';

@Component({
  selector: 'app-shell',
  imports: [Icon, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
  host: { '(document:keydown.escape)': 'menu.set(false)' },
})
export class Shell {
  protected readonly store = inject(Store);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly menu = signal(false);
  protected readonly nav = [
    { path: '/', icon: 'dashboard', label: 'لوحة التحكم' },
    { path: '/items', icon: 'item', label: 'الأصناف' },
    { path: '/attributes', icon: 'tag', label: 'الفئات والخصائص' },
    { path: '/stock', icon: 'stock', label: 'المخزون' },
  ] as const;

  protected logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
