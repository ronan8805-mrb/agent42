// The Statistics page from a business's own calls (trial and paid alike). Times are Irish time.
import type { RealBooking, RealCall } from "@/lib/ansr/activity";

const TZ = "Europe/Dublin";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WIN = new Set(["booked", "order"]);

/** Hour (0–23) and weekday (0 = Mon) in Irish time. */
function local(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(new Date(iso));
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const wd = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  return { hour, day: Math.max(0, DAYS.indexOf(wd)) };
}
/** Outside 8am–6pm Monday to Friday. */
const afterHours = (iso: string) => {
  const { hour, day } = local(iso);
  return day >= 5 || hour < 8 || hour >= 18;
};

// Where callers ring from, by Irish area code. Longest prefix first.
const AREAS: [string, string][] = [
  ["+3538", "Mobile"], ["+3531", "Dublin"], ["+35341", "Louth & Drogheda"], ["+35342", "Dundalk & Monaghan"], ["+35346", "Meath"],
  ["+35344", "Westmeath"], ["+35345", "Kildare"], ["+35349", "Cavan"], ["+35321", "Cork"], ["+35322", "Cork"], ["+35323", "Cork"],
  ["+35324", "Cork"], ["+35325", "Cork"], ["+35326", "Cork"], ["+35327", "Cork"], ["+35328", "Cork"], ["+35329", "Cork"],
  ["+35361", "Limerick & Clare"], ["+35365", "Clare"], ["+35391", "Galway"], ["+35390", "Galway & Roscommon"], ["+35351", "Waterford"],
  ["+35353", "Wexford"], ["+35356", "Kilkenny"], ["+35359", "Carlow"], ["+35357", "Laois & Offaly"], ["+35366", "Kerry"], ["+35364", "Kerry"],
  ["+35371", "Sligo & Leitrim"], ["+35374", "Donegal"], ["+35394", "Mayo"], ["+35398", "Mayo"], ["+35350", "Tipperary"], ["+35352", "Tipperary"],
  ["+35367", "Tipperary"], ["+35340", "Wicklow"], ["+35343", "Longford"], ["+35347", "Monaghan"], ["+35358", "Waterford"],
  ["+44", "UK"],
];
function areaOf(num: string | null) {
  if (!num) return "Withheld";
  const n = num.replace(/\s/g, "");
  const hit = [...AREAS].sort((a, b) => b[0].length - a[0].length).find(([p]) => n.startsWith(p));
  if (hit) return hit[1];
  return n.startsWith("+353") ? "Other Irish" : "Abroad";
}

const pct = (x: number, of: number) => (of ? Math.round((x / of) * 100) : 0);
const barsOf = (rows: [string, number][], height = 140) => {
  const m = Math.max(1, ...rows.map((r) => r[1]));
  return rows.map(([label, n]) => ({ label, n: n || "–", h: Math.max(2, Math.round((n / m) * height)) + "px", color: n && n === m ? "#D4FF3F" : "#3F3F46" }));
};

/** What callers asked for: booked services plus the service/topic details ANSR noted. */
function topics(calls: RealCall[], bookings: RealBooking[]) {
  const count = new Map<string, number>();
  const add = (s: unknown) => {
    const k = String(s ?? "").trim().replace(/\s+/g, " ");
    if (!k || k.length > 60) return;
    const key = k[0].toUpperCase() + k.slice(1);
    count.set(key, (count.get(key) ?? 0) + 1);
  };
  for (const b of bookings) add(b.service);
  for (const c of calls) {
    const d = (c.details ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(d)) {
      if (/^(service|interested in|wants|job|treatment|item|items|order|enquiry|asked)$/i.test(k.trim())) add(v);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

export function realStats(all: RealCall[], bookings: RealBooking[]) {
  const calls = all.filter((c) => c.direction !== "outbound"); // reminder calls aren't callers
  const now = Date.now();
  const week = calls.filter((c) => now - new Date(c.started_at).getTime() < 7 * 864e5);
  const spoke = (c: RealCall) => c.outcome !== "missed";
  const weekSpoke = week.filter(spoke);
  const won = week.filter((c) => WIN.has(c.outcome ?? "")).length;
  const after = week.filter((c) => afterHours(c.started_at));
  const afterWon = after.filter((c) => WIN.has(c.outcome ?? "")).length;
  const hungUp = week.filter((c) => c.outcome === "missed").length;

  // Repeat callers: rang before (within what's loaded) or more than once this week.
  const firstSeen = new Map<string, number>();
  for (const c of [...calls].reverse()) if (c.caller_number && !firstSeen.has(c.caller_number)) firstSeen.set(c.caller_number, new Date(c.started_at).getTime());
  const weekNumbers = [...new Set(week.map((c) => c.caller_number).filter(Boolean))];
  const repeat = weekNumbers.filter((n) => week.filter((c) => c.caller_number === n).length > 1 || (firstSeen.get(n) ?? now) < now - 7 * 864e5).length;
  const repPct = pct(repeat, weekNumbers.length);

  // This week by day (Irish time).
  const byDay = DAYS.map(() => 0);
  for (const c of week) byDay[local(c.started_at).day]++;
  const wmax = Math.max(...byDay);
  // Last 8 weeks.
  const weeks = Array.from({ length: 8 }, (_, i) => calls.filter((c) => {
    const age = now - new Date(c.started_at).getTime();
    return age >= (7 - i) * 7 * 864e5 && age < (8 - i) * 7 * 864e5;
  }).length);
  // Busiest hours, last 8 weeks, 7am to 10pm.
  const hours = Array.from({ length: 16 }, () => 0);
  for (const c of calls) { const h = local(c.started_at).hour; if (h >= 7 && h <= 22) hours[h - 7]++; }
  const hmax = Math.max(...hours);
  const topH = hours.indexOf(hmax) + 7;
  // Outcomes this week.
  const OUT: [string, string, string][] = [
    ["booked", "Booked", "#D4FF3F"], ["order", "Orders taken", "#D4FF3F"], ["quote", "Quotes to send", "#A1A1AA"],
    ["message", "Messages for you", "#A1A1AA"], ["answered", "Answered, nothing needed", "#A1A1AA"], ["urgent", "Urgent alerts", "#FF8A3D"],
    ["declined", "Sales calls declined", "#52525B"], ["missed", "Hung up before talking", "#52525B"],
  ];
  const outcomes = OUT.map(([k, name, color]) => [name, pct(week.filter((c) => (c.outcome ?? "answered") === k).length, week.length), color] as const)
    .filter(([, p]) => p > 0).map(([name, p, color]) => ({ name, pct: p + "%", w: p + "%", color }));
  // Where callers ring from, last 8 weeks.
  const areas = new Map<string, number>();
  for (const c of calls) areas.set(areaOf(c.caller_number), (areas.get(areaOf(c.caller_number)) ?? 0) + 1);
  const areaRows = [...areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const amax = Math.max(1, ...areaRows.map((a) => a[1]));
  // Why some calls didn't turn into work.
  const why = ([
    ["Left a message instead", week.filter((c) => c.outcome === "message").length],
    ["Wanted a quote first", week.filter((c) => c.outcome === "quote").length],
    ["Hung up before talking", hungUp],
    ["Just had a question", week.filter((c) => c.outcome === "answered").length],
  ] as [string, number][]).filter(([, n]) => n > 0);
  const whyMax = Math.max(1, ...why.map((w) => w[1]));
  // Call length.
  const len: [string, number][] = [
    ["Under 1 min", week.filter((c) => (c.duration_sec ?? 0) < 60).length],
    ["1–3 min", week.filter((c) => (c.duration_sec ?? 0) >= 60 && c.duration_sec < 180).length],
    ["3–5 min", week.filter((c) => c.duration_sec >= 180 && c.duration_sec < 300).length],
    ["Over 5 min", week.filter((c) => c.duration_sec >= 300).length],
  ];
  const asked = topics(calls, bookings);
  const amaxT = Math.max(1, ...asked.map((a) => a[1]));
  const minsWeek = Math.round(week.reduce((a, c) => a + (c.duration_sec ?? 0), 0) / 60);

  const tips: { stat: string; idea: string }[] = [];
  if (after.length) tips.push({ stat: `${after.length} call${after.length === 1 ? "" : "s"} came in outside 8am–6pm this week`, idea: "ANSR answered every one. Mention 24/7 booking on your website and Google profile." });
  if (hmax) tips.push({ stat: `Your busiest time is around ${String(topH).padStart(2, "0")}:00`, idea: "Keep that hour clear for jobs that come in by phone." });
  if (asked[0]) tips.push({ stat: `"${asked[0][0]}" is what callers want most`, idea: "Make sure its price and availability are up to date in your knowledge base." });
  if (hungUp >= 2) tips.push({ stat: `${hungUp} callers hung up before talking`, idea: "Often these are people checking you're open. Most ring back; their numbers are in Calls." });
  if (!tips.length) tips.push({ stat: "Your ideas appear after your first calls", idea: "They're worked out from what your own callers ask for and when they ring." });

  const n = week.length;
  return {
    statKpis: [
      { label: "Calls this week", value: String(n), sub: n ? `${weekSpoke.length} spoke with ANSR · ${minsWeek} min` : "none yet", color: "#FAFAF9" },
      { label: "Turned into work", value: pct(won, weekSpoke.length) + "%", sub: `${won} booked or ordered`, color: "#D4FF3F" },
      { label: "Work won after hours", value: String(afterWon), sub: `of ${after.length} calls outside 8am–6pm`, color: "#D4FF3F" },
      { label: "Repeat callers", value: repPct + "%", sub: "have called you before", color: "#FAFAF9" },
    ],
    weekBars: barsOf(DAYS.map((d, i) => [d, byDay[i]] as [string, number])),
    weekNote: n ? `${n} call${n === 1 ? "" : "s"} this week · busiest on ${DAYS[byDay.indexOf(wmax)]}` : "No calls yet this week",
    trendBars: barsOf(weeks.map((x, i) => [i === 7 ? "Now" : "-" + (7 - i) + "w", x] as [string, number])),
    trendNote: weeks.some(Boolean) ? `${weeks.reduce((a, b) => a + b, 0)} calls in the last 8 weeks` : "Builds up week by week",
    xTitle: "How long calls last",
    xSub: "This week",
    xBars: barsOf(len),
    outcomes: outcomes.length ? outcomes : [{ name: "No calls yet", pct: "0%", w: "0%", color: "#3F3F46" }],
    newW: 100 - repPct + "%",
    repW: repPct + "%",
    nrNote: weekNumbers.length ? (repPct >= 50 ? "Most of your callers have rung before. Loyal customers are your base." : "Most of your callers are new to you. ANSR makes the first impression count.") : "Shows once callers start ringing.",
    dist: areaRows.length
      ? areaRows.map(([name, c]) => ({ name, pct: pct(c, calls.length) + "%", w: Math.round((c / amax) * 100) + "%", color: c === amax ? "#D4FF3F" : "#52525B" }))
      : [{ name: "No calls yet", pct: "0%", w: "0%", color: "#52525B" }],
    why: why.map(([name, c]) => ({ name, n: c, w: Math.round((c / whyMax) * 100) + "%" })),
    whyNote: why.length ? `${why.reduce((a, w) => a + w[1], 0)} calls this week that didn't book. Fix the top reason first.` : "Nothing to show yet.",
    growKpis: [
      { label: "Calls caught after hours", value: String(after.length), sub: "would have gone to voicemail", color: "#FAFAF9" },
      { label: "Calls that turned into work", value: pct(won, weekSpoke.length) + "%", sub: "booked or ordered this week", color: "#D4FF3F" },
      { label: "Bookings and orders", value: String(won), sub: "this week", color: "#FAFAF9" },
      { label: "Business you missed", value: String(hungUp), sub: "hung up before talking", color: "#FFB27A" },
    ],
    bars: hours.map((v, i) => ({ label: String(i + 7).padStart(2, "0"), h: Math.max(2, Math.round((v / Math.max(1, hmax)) * 100)) + "px", color: v && v === hmax ? "#D4FF3F" : "#3F3F46" })),
    peakNote: hmax ? `Busiest around ${String(topH).padStart(2, "0")}:00` : "Shows once calls come in",
    demand: asked.length ? asked.map(([name, c]) => ({ name, n: c, w: Math.round((c / amaxT) * 100) + "%" })) : [{ name: "Fills in from your calls", n: 0, w: "0%" }],
    tips,
    teaser: n ? `${pct(won, weekSpoke.length)}% of calls turned into work · ${n} calls this week` : "Your statistics build up as ANSR answers calls",
  };
}
