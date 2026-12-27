import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { FieldState, FieldTree, submit } from '@angular/forms/signals';
import { Move, Store } from './store';

const ICONS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  item: 'M3 16v-6c2 1.5 4 1.2 5-1l6 4.5c1.5 1 7 .5 7 3.5v1H3zM3 20h18',
  stock: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  print: 'M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z',
  tag: 'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01',
  logout: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  user: 'M8 8a4 4 0 108 0a4 4 0 10-8 0M4 20c1-4 4-6 8-6s7 2 8 6',
  lock: 'M7 11h10a2 2 0 012 2v5a2 2 0 01-2 2H7a2 2 0 01-2-2v-5a2 2 0 012-2zM8 11V8a4 4 0 018 0v3',
  warn: 'M3 12a9 9 0 1018 0a9 9 0 10-18 0M12 7v6M12 16.5h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  arrow: 'M19 12H5M11 6l-6 6 6 6',
  search: 'M4.5 11a6.5 6.5 0 1013 0a6.5 6.5 0 10-13 0M16 16l4 4',
  bell: 'M6 16v-5a6 6 0 1112 0v5l2 2H4zM10 21h4',
  down: 'M7 10l5 5 5-5',
  panel: 'M12 6l6 6-6 6M6 5v14',
  up: 'M4 16l5-5 4 4 7-8M15 7h5v5',
  fall: 'M4 8l5 5 4-4 7 8M15 17h5v-5',
  close: 'M6 6l12 12M18 6L6 18',
};

@Component({
  selector: 'app-icon',
  template: `<svg
    [attr.width]="size()"
    [attr.height]="size()"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path [attr.d]="path()" />
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
    }
    svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icon {
  readonly name = input.required<keyof typeof ICONS>();
  readonly size = input(20);
  protected readonly path = computed(() => ICONS[this.name()]);
}

/** Color dot with its name. */
@Component({
  selector: 'app-color',
  template: `<span
      class="dot"
      aria-hidden="true"
      [style.background]="store.hex().get(name())"
    ></span
    >{{ name() }}`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid #9ca3af;
      box-sizing: border-box;
    }
  `,
})
export class ColorName {
  protected readonly store = inject(Store);
  readonly name = input.required<string>();
}

/** The photo of a color, or a drawn shoe in that color when there is no photo. */
@Component({
  selector: 'app-shoe',
  template: `
    @if (image(); as src) {
      <img [src]="src" alt="" />
    } @else {
      <svg viewBox="0 0 64 40" aria-hidden="true">
        <path
          [attr.fill]="store.hex().get(color())"
          class="upper"
          d="M9 9.5C12 11.5 16.5 11.5 20 8.5L24.5 5C26 4 27.5 4.3 28.6 5.6C32.5 11 37 15 43 17.2C51 19.7 58 20.5 59.5 28V31.5H5.5C4.6 23.5 5.2 14 9 9.5Z"
        />
        <path
          class="shade"
          d="M9 9.5C5.2 14 4.6 23.5 5.5 31.5H17C17.5 24 15.5 16.5 11.5 10.7ZM43.5 31.5C44 26 47 22.5 52.8 20.7C56.6 22.3 58.9 24.7 59.5 28V31.5Z"
        />
        <path class="lace" d="M27 12.5L31.5 8.7M31 16L35.3 12.2M35.5 18.8L39.3 15.2" />
        <path class="sole" d="M4.5 30.5H60.5C61.2 34 59.5 36.5 56 36.5H9C5.5 36.5 4 34 4.5 30.5Z" />
      </svg>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 52px;
      height: 44px;
      box-sizing: border-box;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #f7f7f8;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    svg {
      width: 40px;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .upper,
    .sole {
      stroke: #3f3f46;
      stroke-width: 1.3;
    }
    .shade {
      fill: #18181b;
      opacity: 0.14;
    }
    .lace {
      fill: none;
      stroke: #fff;
      stroke-width: 2.2;
    }
    .sole {
      fill: #fff;
    }
  `,
})
export class Shoe {
  protected readonly store = inject(Store);
  readonly color = input.required<string>();
  readonly image = input<string>();
}

/** First error of a field, once the user has been there. */
@Component({
  selector: 'app-error',
  imports: [Icon],
  template: `@if (message(); as m) {
    <span role="alert"><app-icon name="warn" [size]="16" />{{ m }}</span>
  }`,
  styles: `
    span {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #b42318;
      font-size: 14px;
      font-weight: 500;
    }
  `,
})
export class FieldError {
  readonly field = input.required<() => Pick<FieldState<unknown>, 'touched' | 'errors'>>();
  protected readonly message = computed(() => {
    const state = this.field()();
    return state.touched() ? state.errors()[0]?.message : undefined;
  });
}

/** Runs `action` when the form is valid, otherwise shows the errors and goes to the first one. */
export function send<T>(event: Event, form: FieldTree<T>, action: () => void) {
  event.preventDefault();
  submit(form, {
    action: async () => action(),
    onInvalid: () => form().errorSummary()[0]?.fieldTree().focusBoundControl(),
  });
}

export const KINDS = { out: 'بيع', in: 'وارد', adj: 'تسوية' };

@Component({
  selector: 'app-move-table',
  imports: [ColorName, DatePipe],
  template: `
    <table class="stack three">
      <thead>
        <tr>
          <th scope="col">الصنف</th>
          <th scope="col">اللون</th>
          <th scope="col">الحركة</th>
          <th scope="col">كراتين</th>
          <th scope="col">الرصيد بعدها</th>
          <th scope="col">التاريخ</th>
        </tr>
      </thead>
      <tbody>
        @for (m of moves(); track $index) {
          <tr>
            <th scope="row">
              {{ m.itemName }}
              @if (m.note) {
                <small class="muted">{{ m.note }}</small>
              }
            </th>
            <td data-label="اللون"><app-color [name]="m.color" /></td>
            <td data-label="الحركة">
              <span class="chip" [class]="m.kind">{{ kinds[m.kind] }}</span>
            </td>
            <td data-label="كراتين">
              <b dir="ltr">{{ m.qty > 0 ? '+' : '−' }}{{ abs(m.qty) }}</b>
            </td>
            <td data-label="الرصيد بعدها">{{ m.left }}</td>
            <td data-label="التاريخ" class="muted nowrap">{{ m.at | date: 'd MMMM، HH:mm' }}</td>
          </tr>
        } @empty {
          <tr>
            <td colspan="6" class="muted">لا توجد حركات بعد.</td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class MoveTable {
  readonly moves = input.required<Move[]>();
  protected readonly kinds = KINDS;
  protected readonly abs = Math.abs;
}
