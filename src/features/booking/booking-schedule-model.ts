/** Parse a local pickup time without accepting JavaScript's date rollover. */
export function parsePickupTime(date: string, time: string, now = Date.now()): string | null {
  const day = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date.trim());
  const clock = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!day || !clock) return null;
  const [, d, m, y] = day.map(Number);
  const [, h, minute] = clock.map(Number);
  const value = new Date(y, m - 1, d, h, minute);
  if (value.getFullYear() !== y || value.getMonth() !== m - 1 || value.getDate() !== d ||
    value.getHours() !== h || value.getMinutes() !== minute || value.getTime() <= now) return null;
  return value.toISOString();
}

export function pickupTimeFields(iso: string) {
  const value = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {date: `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()}`,
    time: `${pad(value.getHours())}:${pad(value.getMinutes())}`};
}

export function formatPickupTime(iso: string) {
  const {date, time} = pickupTimeFields(iso);
  return `${time}, ${date}`;
}
