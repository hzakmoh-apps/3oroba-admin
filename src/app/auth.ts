import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

const KEY = 'oroba.user';

// shortcut: accepts any username and password, replace with a real sign-in when the backend exists.
@Injectable({ providedIn: 'root' })
export class Auth {
  readonly user = signal(localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY));

  login(user: string, remember: boolean) {
    (remember ? localStorage : sessionStorage).setItem(KEY, user);
    this.user.set(user);
  }

  logout() {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    this.user.set(null);
  }
}

export const signedIn: CanActivateFn = () =>
  !!inject(Auth).user() || inject(Router).parseUrl('/login');
