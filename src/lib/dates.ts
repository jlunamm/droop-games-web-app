// Small date helpers. Dates are stored as 'yyyy-mm-dd' strings (no time zone surprises).
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WDL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const pad = (n: number) => (n < 10 ? '0' : '') + n;

export function toKey(d: Date): string {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
export function fromKey(k: string): Date {
  return new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
}
export function todayKey(): string { return toKey(new Date()); }
export function addDays(k: string, n: number): string {
  const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d);
}
/** dd/mm/yyyy */
export function fmt(k: string): string { return k.slice(8, 10) + '/' + k.slice(5, 7) + '/' + k.slice(0, 4); }
/** 0 = Monday … 6 = Sunday */
export function weekday(k: string): number { return (fromKey(k).getDay() + 6) % 7; }
export function daysInMonth(y: number, m: number): number { return new Date(y, m + 1, 0).getDate(); }
export function nowIso(): string { return new Date().toISOString(); }
