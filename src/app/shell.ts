import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Auth } from './auth';
import { Store } from './store';
import { Icon } from './ui';

const RAIL = 'oroba.rail';

interface Link {
  path: string;
  label: string;
  only?: string;
}

@Component({
  selector: 'app-shell',
  imports: [Icon, RouterLink, RouterOutlet],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
  host: { '(document:keydown.escape)': 'menu.set(false)', '[class.rail]': 'rail()' },
})
export class Shell {
  protected readonly store = inject(Store);
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  /** The menu drawer on phones. */
  protected readonly menu = signal(false);
  /** The narrow, icons only sidebar on wide screens. */
  protected readonly rail = signal(localStorage.getItem(RAIL) === '1');
  protected readonly closed = signal<string[]>([]);

  protected readonly groups: { label: string; icon: 'stock' | 'item' | 'bill'; links: Link[] }[] = [
    {
      label: 'المخزون',
      icon: 'stock',
      links: [
        { path: '/stock', label: 'الرصيد الحالي' },
        { path: '/stock', only: 'low', label: 'الألوان الناقصة' },
        { path: '/stock/record', label: 'تسجيل كمية' },
        { path: '/stock/history', label: 'سجل الحركات' },
      ],
    },
    {
      label: 'الفواتير',
      icon: 'bill',
      links: [
        { path: '/bills', label: 'كل الفواتير' },
        { path: '/bills/new', label: 'فاتورة جديدة' },
      ],
    },
    {
      label: 'الأصناف',
      icon: 'item',
      links: [
        { path: '/items', label: 'كل الأصناف' },
        { path: '/items/new', label: 'إضافة صنف' },
      ],
    },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  /** The menu entry of the open page. */
  protected readonly here = computed((): Link & { group?: string } => {
    const { root, queryParams } = this.router.parseUrl(this.url());
    const path = '/' + (root.children['primary']?.segments.map((s) => s.path).join('/') ?? '');
    if (path === '/') return { path, label: 'لوحة التحكم' };
    if (path === '/attributes') return { path, label: 'الفئات والخصائص' };
    for (const { label: group, links } of this.groups) {
      const own = links.filter((l) => l.path === path);
      const link = own.find((l) => l.only && l.only === queryParams['only']) ?? own[0];
      if (link) return { ...link, group };
    }
    if (path.startsWith('/bills/')) return { path: '/bills', label: 'فاتورة', group: 'الفواتير' };
    return { path: '/items', label: 'تعديل صنف', group: 'الأصناف' };
  });

  protected isHere(l: Link) {
    const h = this.here();
    return h.path === l.path && h.only === l.only;
  }

  protected toggleRail() {
    this.rail.update((on) => !on);
    try {
      localStorage.setItem(RAIL, this.rail() ? '1' : '');
    } catch {
      // Storage is full: the choice is only lost after a reload.
    }
  }

  /** In the narrow sidebar a group has no room for its links, so open the sidebar first. */
  protected toggleGroup(label: string) {
    if (this.rail() && !this.menu()) {
      this.toggleRail();
      this.closed.update((all) => all.filter((g) => g !== label));
    } else
      this.closed.update((all) =>
        all.includes(label) ? all.filter((g) => g !== label) : [...all, label],
      );
  }

  protected search(event: Event, box: HTMLInputElement) {
    event.preventDefault();
    const find = box.value.trim();
    if (find) this.router.navigate(['/stock'], { queryParams: { find } });
  }

  protected logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
