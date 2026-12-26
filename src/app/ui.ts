import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { FieldState, FieldTree, submit } from '@angular/forms/signals';
import { Move, Store } from './store';

const ICONS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  item: 'M3 16v-6c2 1.5 4 1.2 5-1l6 4.5c1.5 1 7 .5 7 3.5v1H3zM3 20h18',
  stock: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',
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
      <svg width="40" height="26" viewBox="0 0 40 26" stroke="#4B5563" aria-hidden="true">
        <path
          d="M3 5c3 2 7 2 10-2l11 9c3 2 13 1 13 7v1H3z"
          [attr.fill]="store.hex().get(color())"
        />
        <path d="M2 20h36v3H4c-1 0-2-1-2-3z" fill="#fff" />
        <path d="M16 9l3-2M19 11.5l3-2M22 14l3-2" stroke-width="1.2" fill="none" />
      </svg>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 52px;
      height: 44px;
      border-radius: 8px;
      background: #eef1f5;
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
  `,
})
export class Shoe {
  protected readonly store = inject(Store);
  readonly color = input.required<string>();
  readonly image = input<string>();
}

/**
 * Stock drawn as a pile of cartons in their own color, like the login artwork.
 * Taking stock out lifts the top carton off.
 */
@Component({
  selector: 'app-stack',
  template: `
    <svg width="44" [attr.height]="height()" [attr.viewBox]="viewBox()" aria-hidden="true">
      @for (box of boxes(); track box.key) {
        <g [attr.transform]="box.move" animate.leave="lift">
          <path d="M1 12L22 23V29L1 18Z" [attr.fill]="hex()" />
          <path d="M43 12L22 23V29L43 18Z" [attr.fill]="hex()" />
          <path d="M43 12L22 23V29L43 18Z" class="shade" />
          <path d="M22 1L43 12L22 23L1 12Z" [attr.fill]="hex()" />
          <path d="M22 1L43 12L22 23L1 12Z" class="light" />
          <path
            d="M22 1L43 12V18L22 29L1 18V12ZM1 12L22 23L43 12M22 23V29"
            class="edge"
            [class.on-dark]="dark()"
          />
        </g>
      } @empty {
        <path d="M22 7L43 18L22 29L1 18Z" class="none" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
    }
    svg {
      overflow: visible;
    }
    path {
      stroke-linejoin: round;
    }
    .shade {
      fill: #0b1530;
      opacity: 0.22;
    }
    .light {
      fill: #fff;
      opacity: 0.28;
    }
    .edge {
      fill: none;
      stroke: #0b1530;
      stroke-opacity: 0.45;
      stroke-width: 0.9;
    }
    .on-dark {
      stroke: #fff;
      stroke-opacity: 0.4;
    }
    .none {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.4;
      stroke-dasharray: 4 3;
    }
    .lift {
      animation: lift 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes lift {
      to {
        translate: 0 -22px;
        opacity: 0;
      }
    }
  `,
})
export class Stack {
  private readonly store = inject(Store);
  readonly color = input.required<string>();
  readonly qty = input.required<number>();
  /** Cartons per drawn box. */
  readonly unit = input(1);
  /** Most boxes to draw; the number beside the pile tells the rest. */
  readonly max = input(40);

  protected readonly hex = computed(() => this.store.hex().get(this.color()) ?? '#fff');
  /** Dark cartons need light edges, or the pile looks like one block. */
  protected readonly dark = computed(() => {
    const [r, g, b] = [1, 3, 5].map((n) => parseInt(this.hex().slice(n, n + 2), 16));
    return 0.3 * r + 0.6 * g + 0.1 * b < 90;
  });
  private readonly total = computed(() => Math.ceil(this.qty() / this.unit()));
  private readonly count = computed(() => Math.min(this.total(), this.max()));
  // Keys count down from the top, so it is always the top box that leaves.
  protected readonly boxes = computed(() =>
    Array.from({ length: this.count() }, (_, n) => ({
      key: this.total() - this.count() + n,
      move: `translate(0 ${-n * BOX})`,
    })),
  );
  private readonly rise = computed(() => Math.max(0, this.count() - 1) * BOX);
  protected readonly height = computed(() => 30 + this.rise());
  protected readonly viewBox = computed(() => `0 ${-this.rise()} 44 ${this.height()}`);
}
const BOX = 6;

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
