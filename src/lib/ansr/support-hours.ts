/** ANSR's human support rings back weekdays 9am to 9pm, Irish time. */
export const SUPPORT_HOURS = "weekdays 9am to 9pm";
const OPEN = 9;
const CLOSE = 21;

type Parts = { day: number; date: string; hour: number; minute: number; label: string };
function dublin(at: Date): Parts {
  const f = new Intl.DateTimeFormat("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(at);
  const v = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return {
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(v("weekday")),
    date: `${v("year")}-${v("month")}-${v("day")}`,
    hour: Number(v("hour")) % 24,
    minute: Number(v("minute")),
    label: `${v("weekday")} ${v("day")} ${v("month")}`,
  };
}
const ampm = (h: number) => (h === 12 ? "12pm" : h > 12 ? `${h - 12}pm` : `${h}am`);

/** Hour-long call-back windows a person can pick, starting from now: weekdays 9am–9pm Irish time. */
export function setupCallSlots(now = new Date(), count = 24): string[] {
  const out: string[] = [];
  const today = dublin(now);
  const isWorkday = (d: number) => d >= 1 && d <= 5;
  // Open right now, with at least half an hour left: offer "as soon as possible".
  if (isWorkday(today.day) && today.hour >= OPEN && today.hour * 60 + today.minute < CLOSE * 60 - 30) out.push("As soon as possible");
  const tomorrow = dublin(new Date(now.getTime() + 86400_000)).date;
  // Step hour by hour from the next full hour.
  const start = new Date(now);
  start.setUTCMinutes(0, 0, 0);
  for (let i = 1; out.length < count && i < 24 * 8; i++) {
    const at = new Date(start.getTime() + i * 3600_000);
    const p = dublin(at);
    if (!isWorkday(p.day) || p.hour < OPEN || p.hour >= CLOSE) continue;
    const day = p.date === today.date ? "Today" : p.date === tomorrow ? "Tomorrow" : p.label;
    out.push(`${day}, ${ampm(p.hour)} to ${ampm(p.hour + 1)}`);
  }
  return out;
}
