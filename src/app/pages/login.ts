import { Component, inject, signal } from '@angular/core';
import { FormField, form, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Auth } from '../auth';
import { FieldError, Icon, send } from '../ui';

@Component({
  selector: 'app-login',
  imports: [FieldError, FormField, Icon],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly shown = signal(false);
  protected readonly f = form(signal({ user: '', pass: '', remember: false }), (p) => {
    validate(p.user, ({ value }) =>
      value().trim() ? undefined : { kind: 'required', message: 'اكتب اسم المستخدم' },
    );
    validate(p.pass, ({ value }) =>
      value() ? undefined : { kind: 'required', message: 'اكتب كلمة المرور' },
    );
  });

  protected login(event: Event) {
    send(event, this.f, () => {
      const { user, remember } = this.f().value();
      this.auth.login(user.trim(), remember);
      this.router.navigateByUrl('/');
    });
  }
}
