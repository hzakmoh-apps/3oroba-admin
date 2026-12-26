import { Move } from './store';

export interface Day {
  date: Date;
  qty: number;
}

/** Cartons sold in the last `length` days, today included, and in the same number of days before. */
export function salesOf(moves: Move[], length: number, today = new Date()) {
  const start = (ago: number) =>
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago);
  const [from, before] = [start(length - 1), start(2 * length - 1)];
  const days: Day[] = Array.from({ length }, (_, n) => ({ date: start(length - 1 - n), qty: 0 }));
  const byDay = new Map(days.map((d) => [d.date.toDateString(), d]));
  const byItem = new Map<number, number>();
  let total = 0;
  let previous = 0;
  for (const m of moves) {
    if (m.kind !== 'out') continue;
    const at = new Date(m.at);
    const day = byDay.get(at.toDateString());
    if (day) {
      day.qty -= m.qty;
      total -= m.qty;
      byItem.set(m.itemId, (byItem.get(m.itemId) ?? 0) - m.qty);
    } else if (at >= before && at < from) previous -= m.qty;
  }
  return { days, total, previous, byItem };
}
