// Fills the empty parts of a knowledge base with what the website reader found.
// Never overwrites anything the business typed.

export type Extracted = {
  business: { phone: string; address: string; hours: string; languages: string };
  trade_details: Record<string, string>;
  answers: Record<string, string>;
  prices: { category: string; name: string; price: string; match: string | null }[];
  faqs: { q: string; a: string }[];
  staff: string[];
  found: { services_prices: boolean; hours: boolean; faqs: boolean; staff: boolean; location: boolean; policies: boolean; other: boolean };
};

export type ReadResponse = { url: string; pages: number; pdfs: number; extracted: Extracted };

type Item = { name: string; price: string };
type Cat = { title: string; items: Item[] };
type TradeDef = { id: string; d: [string, string][]; q: [string, string][] };
type KbState = {
  biz?: Record<string, string>;
  trade?: Record<string, Record<string, string>>;
  ans?: Record<string, Record<string, string>>;
  myq?: Record<string, { q: string; a: string }[]>;
  data?: Record<string, Cat[]>;
};

export type FillCounts = { details: number; prices: number; pricesAdded: number; answers: number; faqs: number; hours: boolean; address: boolean };

const blank = (v: unknown) => !String(v ?? "").trim();
const norm = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

/** "€18" → "18", "18,50" → "18.50"; anything with words ("from €25") stays as written. */
export function cleanPrice(p: string): string {
  const s = String(p ?? "").trim();
  const m = s.match(/^€?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:eur|euro)?$/i);
  return m ? m[1].replace(",", ".") : s;
}

/**
 * Returns the state patch to apply, and what was filled in.
 * `cats` is the trade's current price list (the page's dataFor()).
 */
export function fillBlanks(state: KbState, trade: TradeDef, cats: Cat[], x: Extracted, url: string) {
  const counts: FillCounts = { details: 0, prices: 0, pricesAdded: 0, answers: 0, faqs: 0, hours: false, address: false };

  // Business details
  const biz = { ...(state.biz ?? {}) };
  const setBiz = (k: string, v: string) => {
    if (v && blank(biz[k])) { biz[k] = v; counts.details++; return true; }
    return false;
  };
  setBiz("phone", x.business.phone);
  counts.address = setBiz("address", x.business.address);
  counts.hours = setBiz("hours", x.business.hours);
  setBiz("lang", x.business.languages);
  if (blank(biz.web) && url) biz.web = url;

  // About the business (trade details) and the standard questions
  const tv = { ...(state.trade?.[trade.id] ?? {}) };
  for (const [k, v] of Object.entries(x.trade_details)) {
    const i = Number(k);
    if (i >= 0 && i < trade.d.length && v && blank(tv[i])) { tv[i] = v; counts.details++; }
  }
  const av = { ...(state.ans?.[trade.id] ?? {}) };
  for (const [k, v] of Object.entries(x.answers)) {
    const i = Number(k);
    if (i >= 0 && i < trade.q.length && v && blank(av[i])) { av[i] = v; counts.answers++; }
  }

  // Prices: fill empty prices on matching items; add new priced items under "From your website".
  const list: Cat[] = cats.map((c) => ({ title: c.title, items: c.items.map((i) => ({ ...i })) }));
  const index = new Map<string, Item>();
  for (const c of list) for (const i of c.items) if (!index.has(norm(i.name))) index.set(norm(i.name), i);
  const extraTitle = "From your website";
  let extra = list.find((c) => c.title === extraTitle);
  for (const p of x.prices) {
    const price = cleanPrice(p.price);
    const hit = (p.match && index.get(norm(p.match))) || index.get(norm(p.name));
    if (hit) {
      if (price && blank(hit.price)) { hit.price = price; counts.prices++; }
      continue;
    }
    if (!price || counts.pricesAdded >= 60) continue;
    if (!extra) { extra = { title: extraTitle, items: [] }; list.push(extra); }
    const item = { name: p.name, price };
    extra.items.push(item);
    index.set(norm(p.name), item);
    counts.pricesAdded++;
  }

  // The website's own FAQs, added as extra questions (skipping ones already there).
  const own = [...(state.myq?.[trade.id] ?? [])];
  const known = new Set([...trade.q.map(([q]) => norm(q)), ...own.map((m) => norm(m.q))]);
  for (const f of x.faqs) {
    if (own.length >= 20) break;
    if (!f.q || !f.a || known.has(norm(f.q))) continue;
    own.push({ q: f.q, a: f.a });
    known.add(norm(f.q));
    counts.faqs++;
  }

  const patch: KbState = {
    biz,
    trade: { ...(state.trade ?? {}), [trade.id]: tv },
    ans: { ...(state.ans ?? {}), [trade.id]: av },
    myq: { ...(state.myq ?? {}), [trade.id]: own },
    data: counts.prices || counts.pricesAdded ? { ...(state.data ?? {}), [trade.id]: list } : state.data ?? {},
  };
  return { patch, counts };
}

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** The cards under "What ANSR read", from what was really found. */
export function learnedCards(r: { pages: number; pdfs: number; extracted: Extracted; counts: FillCounts }) {
  const x = r.extracted;
  const priced = x.prices.filter((p) => p.price).length;
  const cards: [string, boolean, string][] = [
    ["Services & prices", priced > 0,
      priced ? `${plural(priced, "price")} found · ${r.counts.prices} filled in${r.counts.pricesAdded ? `, ${r.counts.pricesAdded} added under "From your website"` : ""}` : "No prices found on your site"],
    ["Opening hours", !!x.business.hours, x.business.hours ? `${x.business.hours}${r.counts.hours ? " · filled in" : " · you'd already typed your hours, so yours are kept"}` : "Not found on your site"],
    ["FAQs", x.faqs.length > 0 || r.counts.answers > 0,
      x.faqs.length || r.counts.answers ? `${r.counts.answers} of your questions answered · ${plural(r.counts.faqs, "extra question")} added` : "No FAQs found"],
    ["Staff & team names", x.staff.length > 0, x.staff.length ? `${x.staff.slice(0, 3).join(", ")}${x.staff.length > 3 ? ` and ${x.staff.length - 3} more` : ""} · callers can ask by name` : "No names found"],
    ["Location, parking & directions", x.found.location, x.business.address ? `${x.business.address}${r.counts.address ? " · filled in" : ""}` : x.found.location ? "Found · used for calls" : "Not found on your site"],
    ["Booking, deposit & cancellation policies", x.found.policies, x.found.policies ? "Found · used for calls" : "Not found on your site"],
    ["Price-list PDFs", r.pdfs > 0, r.pdfs ? `${plural(r.pdfs, "PDF")} read` : "No readable PDFs linked"],
    ["Everything else on your site", r.pages > 0, `${plural(r.pages, "page")} read · kept as backup answers for calls`],
  ];
  return cards.map(([title, ok, where]) => ({ title, where, ok, no: !ok }));
}
