import TRADES_FULL from "./trades.json" with { type: "json" };

/**
 * Turns a saved knowledge base (the raw state of the /app/setup page) into a
 * labelled record: what each field is called and what the business answered.
 * Used for admin downloads, and is the shape the voice agent should read.
 */
type Raw = {
  id: string;
  l: string;
  d: [string, string][];
  c: [string, string[]][];
  q: [string, string][];
  r: [string, string, string[]?][];
};
const TRADES = TRADES_FULL as unknown as Raw[];

const ACT: Record<string, string> = {
  book: "Book it in",
  put: "Urgent alert to dashboard",
  msg: "Message to dashboard",
  quote: "Take details for a quote",
  block: "Politely decline",
  emerg: "Tell them to ring 112",
  order: "Take the order",
};
const BUSINESS_FIELDS: [string, string][] = [
  ["name", "Company name"],
  ["phone", "Business phone number"],
  ["address", "Address & Eircode"],
  ["hours", "Opening hours"],
  ["web", "Website or booking link"],
  ["lang", "Languages staff speak"],
];

export type ReadableKb = {
  trade: string;
  trade_label: string;
  business: Record<string, string>;
  trade_details: Record<string, string>;
  prices_on: boolean;
  prices: { category: string; items: { name: string; price: string }[] }[];
  answers: { question: string; answer: string }[];
  call_rules: { rule: string; on: boolean; action: string }[];
  website: { url: string; read: boolean; weekly_reread: boolean };
  calendar: {
    uses: string;
    staff_calendars: string;
    booking_hours: string;
    gap_between_bookings: string;
    how_far_ahead: string;
  };
  notes: string;
  filled: { prices: string; answers: string };
};

type Saved = Record<string, any>;

export function readableKb(tradeId: string, saved: Saved | null | undefined): ReadableKb {
  const t = TRADES.find((x) => x.id === tradeId) ?? TRADES[0];
  const s: Saved = saved ?? {};
  const biz = s.biz ?? {};
  const tv = s.trade?.[t.id] ?? {};
  const av = s.ans?.[t.id] ?? {};
  const rv = s.rule?.[t.id] ?? {};
  const ro = s.ruleOff?.[t.id] ?? {};
  const extra = s.extra ?? {};
  const cats: { title: string; items: { name: string; price: string }[] }[] =
    s.data?.[t.id] ?? t.c.map(([title, items]) => ({ title, items: items.map((name) => ({ name, price: "" })) }));
  const prices = cats.map((c) => ({
    category: c.title,
    items: c.items.map((i) => ({ name: String(i.name ?? ""), price: String(i.price ?? "").trim() })),
  }));
  const priced = prices.reduce((n, c) => n + c.items.filter((i) => i.price).length, 0);
  const total = prices.reduce((n, c) => n + c.items.length, 0);
  const own: { q?: string; a?: string }[] = s.myq?.[t.id] ?? [];
  const answers = [
    ...t.q.map(([question], i) => ({ question, answer: String(av[i] ?? "").trim() })),
    // The business's own questions, added on top of the trade's standard ones.
    ...own
      .map((m) => ({ question: String(m.q ?? "").trim(), answer: String(m.a ?? "").trim() }))
      .filter((m) => m.question || m.answer),
  ];

  return {
    trade: t.id,
    trade_label: t.l,
    business: Object.fromEntries(BUSINESS_FIELDS.map(([k, label]) => [label, String(biz[k] ?? "").trim()])),
    trade_details: Object.fromEntries(t.d.map(([label], i) => [label, String(tv[i] ?? "").trim()])),
    prices_on: !s.noPrices?.[t.id],
    prices,
    answers,
    call_rules: t.r.map(([rule, def], i) => ({ rule, on: !ro[i], action: ACT[rv[i] ?? def] ?? String(rv[i] ?? def) })),
    website: { url: String(s.web ?? ""), read: !!s.scanned, weekly_reread: s.weekly !== false },
    calendar: {
      uses: s.cal === "google" ? "Google Calendar" : s.cal === "ansr" ? "ANSR calendar" : "Not set up",
      staff_calendars: String(extra.staffCal ?? ""),
      booking_hours: String(extra.bookHours ?? ""),
      gap_between_bookings: String(extra.bookGap ?? ""),
      how_far_ahead: String(extra.bookAhead ?? ""),
    },
    notes: String(extra.notes ?? ""),
    filled: {
      prices: s.noPrices?.[t.id] ? "Prices off" : `${priced} of ${total}`,
      answers: `${answers.filter((a) => a.answer).length} of ${answers.length}`,
    },
  };
}

/** One row per field: section, field, value. */
export function kbToRows(kb: ReadableKb): [string, string, string][] {
  const rows: [string, string, string][] = [["Trade", "Trade", kb.trade_label]];
  for (const [k, v] of Object.entries(kb.business)) rows.push(["Business details", k, v]);
  for (const [k, v] of Object.entries(kb.trade_details)) rows.push(["Trade details", k, v]);
  rows.push(["Prices", "Give prices on calls", kb.prices_on ? "Yes" : "No"]);
  for (const c of kb.prices) for (const i of c.items) rows.push([`Prices · ${c.category}`, i.name, i.price]);
  for (const a of kb.answers) rows.push(["Caller questions", a.question, a.answer]);
  for (const r of kb.call_rules) rows.push(["Call rules", r.rule, r.on ? r.action : "Off"]);
  rows.push(["Website", "Address", kb.website.url]);
  rows.push(["Website", "Re-read weekly", kb.website.weekly_reread ? "Yes" : "No"]);
  for (const [k, v] of Object.entries(kb.calendar)) rows.push(["Calendar", k.replace(/_/g, " "), v]);
  rows.push(["Notes", "Anything else ANSR should know", kb.notes]);
  return rows;
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}

export function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "account";
