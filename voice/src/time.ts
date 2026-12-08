// Irish time helpers. Callers talk in local time (Europe/Dublin); the database stores UTC.

const TZ = "Europe/Dublin";

function parts(d: Date, tz = TZ) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(d)) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, min: +o.minute, s: +o.second };
}

/** Minutes Dublin is ahead of UTC at that moment (0 in winter, 60 in summer). */
function offsetMinutes(d: Date, tz = TZ) {
  const p = parts(d, tz);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - d.getTime()) / 60000);
}

/** "2026-12-10T14:30" (Irish local time, no zone) → UTC Date. A value with a zone is taken as is. */
export function localToUtc(local: string, tz = TZ): Date {
  if (/[zZ]|[+-]\d\d:?\d\d$/.test(local)) return new Date(local);
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/);
  if (!m) throw new Error(`Not a date and time: ${local}`);
  const guess = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)));
  const first = new Date(guess.getTime() - offsetMinutes(guess, tz) * 60000);
  // Second pass settles the hour either side of a clock change.
  return new Date(guess.getTime() - offsetMinutes(first, tz) * 60000);
}

/** UTC → "2026-12-10T14:30" in Irish time. */
export function utcToLocal(d: Date | string, tz = TZ): string {
  const p = parts(new Date(d), tz);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${z(p.m)}-${z(p.d)}T${z(p.h)}:${z(p.min)}`;
}

/** "Thursday 10 December at 2:30pm" for the agent to say. */
export function spoken(d: Date | string, tz = TZ): string {
  const x = new Date(d);
  const day = new Intl.DateTimeFormat("en-IE", { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(x);
  const time = new Intl.DateTimeFormat("en-IE", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true })
    .format(x).replace(/\s/g, "").replace(":00", "").toLowerCase();
  return `${day} at ${time}`;
}

/** Start and end of a local day, in UTC. */
export function localDay(date: string, tz = TZ) {
  const day = date.slice(0, 10);
  const from = localToUtc(`${day}T00:00`, tz);
  const next = new Date(from.getTime() + 36 * 3600_000); // well into the next day, then snap
  const to = localToUtc(`${utcToLocal(next, tz).slice(0, 10)}T00:00`, tz);
  return { from, to };
}

export function nowLocal(tz = TZ) {
  const d = new Date();
  return {
    iso: utcToLocal(d, tz),
    words: new Intl.DateTimeFormat("en-IE", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }).format(d),
    hour: parts(d, tz).h,
  };
}

/** Irish numbers to E.164: "087 123 4567" → "+353871234567". Others left in + form. */
export function toE164(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let s = raw.replace(/[^\d+]/g, "");
  if (!s) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("+")) return s.length >= 8 ? s : null;
  if (s.startsWith("353")) return "+" + s;
  if (s.startsWith("0")) return "+353" + s.slice(1);
  return s.length >= 7 ? "+353" + s : null;
}
