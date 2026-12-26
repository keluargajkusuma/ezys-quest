// Calendar-day helpers, in the phone's local time.

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
}

export function daysBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86_400_000);
}

/** Monday of the week that holds this day. */
export function weekStart(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday = 0
  return shiftDay(day, -dow);
}

/** A day for people: "1 January". */
export function dayName(key: string): string {
  return new Date(`${key}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

/** First day of the month that holds this day. */
export function monthStart(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

/** First day of the next month. */
export function nextMonth(day: string): string {
  const [y, m] = day.split('-').map(Number);
  return dayKey(new Date(y, m, 1));
}
