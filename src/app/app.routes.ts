import { Routes } from '@angular/router';
import { signedIn } from './auth';
import { Shell } from './shell';

export const routes: Routes = [
  {
    path: 'login',
    title: 'تسجيل الدخول | العروبة',
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    canActivate: [signedIn],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'لوحة التحكم | العروبة',
        loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'items',
        title: 'الأصناف | العروبة',
        loadComponent: () => import('./pages/items').then((m) => m.Items),
      },
      {
        path: 'items/new',
        title: 'إضافة صنف | العروبة',
        loadComponent: () => import('./pages/item-form').then((m) => m.ItemForm),
      },
      {
        path: 'items/:id',
        title: 'تعديل صنف | العروبة',
        loadComponent: () => import('./pages/item-form').then((m) => m.ItemForm),
      },
      {
        path: 'attributes',
        title: 'الفئات والخصائص | العروبة',
        loadComponent: () => import('./pages/attributes').then((m) => m.Attributes),
      },
      {
        path: 'stock',
        title: 'الرصيد الحالي | العروبة',
        loadComponent: () => import('./pages/stock').then((m) => m.Stock),
      },
      {
        path: 'stock/record',
        title: 'تسجيل كمية | العروبة',
        loadComponent: () => import('./pages/record').then((m) => m.Record),
      },
      {
        path: 'stock/history',
        title: 'سجل الحركات | العروبة',
        loadComponent: () => import('./pages/history').then((m) => m.History),
      },
      {
        path: 'bills',
        title: 'الفواتير | العروبة',
        loadComponent: () => import('./pages/bills').then((m) => m.Bills),
      },
      {
        path: 'bills/new',
        title: 'فاتورة جديدة | العروبة',
        loadComponent: () => import('./pages/bill-form').then((m) => m.BillForm),
      },
      {
        path: 'bills/:no',
        // The browser offers the title as the name of the PDF file.
        title: (route) => `فاتورة ${route.params['no']} | العروبة`,
        loadComponent: () => import('./pages/bill').then((m) => m.BillPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
