// Bookings are kept in UTC and shown in Irish time, whatever timezone the browser is in
// (an owner on holiday in Spain still sees and enters Irish times).
export const TZ = "Europe/Dublin";

const parts = (d: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
};

/** "YYYY-MM-DD" and "HH:MM" in Irish time. */
export function dublinDate(iso: string | Date) {
  const { y, m, d } = parts(new Date(iso));
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
export function dublinTime(iso: string | Date) {
  const { h, mi } = parts(new Date(iso));
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}

/** Irish date + time → UTC Date (handles summer time). */
export function dublinToUtc(date: string, time: string) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, h, mi);
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const p = parts(new Date(guess));
    const shown = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
    guess += wall - shown;
  }
  return new Date(guess);
}

export const todayDublin = () => dublinDate(new Date());

/** Add days to a "YYYY-MM-DD" date. */
export function addDays(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export function dayHeading(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const label = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  if (date === todayDublin()) return `Today · ${label}`;
  if (date === addDays(todayDublin(), 1)) return `Tomorrow · ${label}`;
  return label;
}
