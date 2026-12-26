import { DatePipe } from '@angular/common';
import { Component, computed, input, linkedSignal } from '@angular/core';
import { cartons } from './format';
import { Day } from './sales';

/** Smooth area chart of daily sales. Time runs from right to left, like the text. */
@Component({
  selector: 'app-sales-chart',
  imports: [DatePipe],
  template: `
    <div class="scale" aria-hidden="true">
      @for (t of ticks(); track t) {
        <span [style.bottom.%]="(100 * t) / top()">{{ t }}</span>
      }
    </div>
    <div
      class="plot"
      tabindex="0"
      role="group"
      aria-label="رسم المبيعات اليومية، استخدم السهمين للتنقل بين الأيام"
      (pointermove)="point($event)"
      (pointerdown)="point($event)"
      (pointerleave)="at.set(null)"
      (blur)="at.set(null)"
      (keydown.arrowleft)="step($event, 1)"
      (keydown.arrowright)="step($event, -1)"
    >
      @for (t of ticks(); track t) {
        <i class="grid" [style.bottom.%]="(100 * t) / top()"></i>
      }
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--blue)" stop-opacity="0.2" />
            <stop offset="1" stop-color="var(--blue)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path [attr.d]="line() + 'L0 100L100 100Z'" fill="url(#sales-fill)" />
        <path [attr.d]="line()" class="line" />
      </svg>
      @if (marked(); as m) {
        @if (at() !== null) {
          <i class="cross" [style.left.%]="m.x"></i>
        }
        <i class="dot" [style.left.%]="m.x" [style.top.%]="m.y"></i>
        <div class="tip" aria-live="polite" [class.shown]="at() !== null" [style.--x.%]="m.x">
          @if (at() !== null) {
            <b>{{ m.day.qty ? cartons(m.day.qty) : 'لا مبيعات' }}</b>
            <span>{{ m.day.date | date: 'EEEE d MMMM' }}</span>
          }
        </div>
      }
      <div class="days" aria-hidden="true">
        @for (p of labels(); track p.x) {
          <span [style.left.%]="p.x">{{
            p.last ? 'اليوم' : (p.day.date | date: (days().length > 7 ? 'd MMM' : 'EEEE'))
          }}</span>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      height: 270px;
      padding: 12px 0 28px;
      box-sizing: border-box;
      font-size: 12px;
      color: var(--muted);
    }
    .scale {
      position: relative;
      width: 26px;
      flex-shrink: 0;
    }
    .scale span {
      position: absolute;
      inset-inline-start: 0;
      transform: translateY(50%);
      line-height: 1;
    }
    .plot {
      position: relative;
      flex: 1;
      margin-inline: 22px;
      touch-action: pan-y;
      border-radius: 4px;
    }
    .plot:focus-visible {
      outline-offset: 10px;
    }
    .grid {
      position: absolute;
      inset-inline: -14px;
      border-top: 1px solid var(--line);
    }
    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .line {
      fill: none;
      stroke: var(--blue);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }
    .cross {
      position: absolute;
      inset-block: 0;
      border-left: 1px solid #a1a1aa;
    }
    .dot {
      position: absolute;
      width: 10px;
      height: 10px;
      margin: -7px;
      border: 2px solid #fff;
      border-radius: 50%;
      background: var(--blue);
      box-shadow: 0 1px 4px rgb(9 9 11 / 0.3);
    }
    .tip {
      position: absolute;
      top: -8px;
      left: clamp(58px, var(--x), calc(100% - 58px));
      transform: translateX(-50%);
      width: 116px;
      padding: 7px 10px;
      box-sizing: border-box;
      border-radius: 8px;
      background: var(--ink);
      color: #d4d4d8;
      text-align: center;
      line-height: 1.5;
      pointer-events: none;
      visibility: hidden;
    }
    .tip.shown {
      visibility: visible;
    }
    .tip b {
      display: block;
      color: #fff;
      font-size: 14px;
    }
    .days span {
      position: absolute;
      top: calc(100% + 10px);
      transform: translateX(-50%);
      white-space: nowrap;
      line-height: 1.4;
    }
  `,
})
export class SalesChart {
  readonly days = input.required<Day[]>();
  protected readonly cartons = cartons;
  /** The day under the pointer or picked with the keyboard. */
  protected readonly at = linkedSignal<Day[], number | null>({
    source: this.days,
    computation: () => null,
  });

  private readonly most = computed(() => Math.max(1, ...this.days().map((d) => d.qty)));
  private readonly unit = computed(() => {
    for (let ten = 1; ; ten *= 10)
      for (const n of [1, 2, 5]) if (this.most() <= n * ten * 4) return n * ten;
  });
  protected readonly top = computed(() => Math.ceil(this.most() / this.unit()) * this.unit());
  protected readonly ticks = computed(() =>
    Array.from({ length: this.top() / this.unit() + 1 }, (_, n) => n * this.unit()),
  );

  private readonly points = computed(() => {
    const days = this.days();
    return days.map((day, n) => ({
      day,
      x: 100 - (100 * n) / (days.length - 1),
      y: 100 - (100 * day.qty) / this.top(),
      last: n === days.length - 1,
    }));
  });
  protected readonly marked = computed(() => this.points()[this.at() ?? this.days().length - 1]);
  protected readonly labels = computed(() => {
    const every = this.days().length > 7 ? 7 : 1;
    return this.points().filter((_, n, all) => (all.length - 1 - n) % every === 0);
  });

  /** A curve through every point that never rises above or dips below the real numbers. */
  protected readonly line = computed(() => {
    const p = this.points();
    const slope = p.slice(1).map((b, n) => (b.y - p[n].y) / (b.x - p[n].x));
    const tangent = p.map((_, n) => {
      const [a, b] = [slope[n - 1], slope[n]];
      return a * b > 0 ? (2 * a * b) / (a + b) : 0;
    });
    return p.reduce((d, b, n) => {
      if (!n) return `M${b.x} ${b.y}`;
      const a = p[n - 1];
      const third = (b.x - a.x) / 3;
      return `${d}C${a.x + third} ${a.y + third * tangent[n - 1]} ${b.x - third} ${b.y - third * tangent[n]} ${b.x} ${b.y}`;
    }, '');
  });

  protected point(event: PointerEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.pick(((box.right - event.clientX) / box.width) * (this.days().length - 1));
  }

  protected step(event: Event, by: number) {
    event.preventDefault();
    this.pick((this.at() ?? this.days().length - 1) + (this.at() === null ? 0 : by));
  }

  private pick(n: number) {
    this.at.set(Math.min(this.days().length - 1, Math.max(0, Math.round(n))));
  }
}
