// Date formatting in Nigerian time (UTC+1, no daylight saving), done by hand so it
// behaves the same on every phone regardless of its Intl support or timezone.
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const local = (iso: string) => new Date(new Date(iso).getTime() + 3600_000);

export function timeOf(iso: string): string {
  const d = local(iso);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function dayOf(iso: string): string {
  const d = local(iso);
  const today = local(new Date().toISOString());
  const diff = Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export const when = (iso: string) => `${dayOf(iso)} · ${timeOf(iso)}`;

// Builds an ISO time from a local day offset and hh:mm (Nigerian time).
export function localSlot(daysAhead: number, hh: number, mm: number): string {
  const today = local(new Date().toISOString());
  return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + daysAhead, hh - 1, mm)).toISOString();
}

export const spotsLeft = (max: number, confirmed: number) => {
  const n = Math.max(0, max - confirmed);
  return n === 0 ? 'Full' : `${n} ${n === 1 ? 'spot' : 'spots'} left`;
};
