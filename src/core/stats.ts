export interface Stats {
  total: number;
  /** key = local date 'YYYY-MM-DD' */
  byDay: Record<string, number>;
}

const KEEP_DAYS = 400;

export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function daysBefore(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12);
}

export function addTaps(s: Stats, n: number, d: Date): Stats {
  if (n <= 0) return s;
  const key = dayKey(d);
  const cutoff = dayKey(daysBefore(d, KEEP_DAYS));
  const byDay: Record<string, number> = {};
  for (const [k, v] of Object.entries(s.byDay)) if (k > cutoff) byDay[k] = v;
  byDay[key] = (byDay[key] ?? 0) + n;
  return { total: s.total + n, byDay };
}

export function todayCount(s: Stats, d: Date): number {
  return s.byDay[dayKey(d)] ?? 0;
}

export function weekCount(s: Stats, d: Date): number {
  let sum = 0;
  for (let i = 0; i < 7; i++) sum += s.byDay[dayKey(daysBefore(d, i))] ?? 0;
  return sum;
}

export function streak(s: Stats, d: Date): number {
  const has = (i: number) => (s.byDay[dayKey(daysBefore(d, i))] ?? 0) > 0;
  let i = has(0) ? 0 : 1;
  let n = 0;
  while (has(i)) {
    n++;
    i++;
  }
  return n;
}
