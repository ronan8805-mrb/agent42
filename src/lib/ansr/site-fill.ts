// Fills the empty parts of a knowledge base with what the website reader found.
// Never overwrites anything the business typed.

export type Extracted = {
  business: { phone: string; address: string; hours: string; languages: string };
  trade_details: Record<string, string>;
  answers: Record<string, string>;
  prices: { category: string; name: string; price: string; match: string | null }[];
  faqs: { q: string; a: string }[];
  likely?: { q: string; a: string }[];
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
  siteRead?: { extracted?: { prices?: { name: string; price: string }[] } };
};

export type FillCounts = {
  details: number; answers: number; faqs: number; hours: boolean; address: boolean;
  /** Price list: replaced by the website's items? How many priced from the site, listed without a price, the business's own kept, samples removed. */
  rebuilt: boolean; prices: number; noPrice: number; kept: number; removed: number;
};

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
  const counts: FillCounts = { details: 0, answers: 0, faqs: 0, hours: false, address: false, rebuilt: false, prices: 0, noPrice: 0, kept: 0, removed: 0 };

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

  // Prices: when the site lists what it sells, the price list becomes the website's list.
  // Kept: prices the business typed itself. Dropped: sample items from the trade template that
  // the site doesn't sell. A price that came from an earlier read can be updated by this one.
  const prevSite = new Map<string, string>();
  for (const p of state.siteRead?.extracted?.prices ?? []) prevSite.set(norm(p.name), cleanPrice(p.price));
  const typed = (i: Item) => !blank(i.price) && prevSite.get(norm(i.name)) !== cleanPrice(i.price);
  let list: Cat[] = cats.map((c) => ({ title: c.title, items: c.items.map((i) => ({ ...i })) }));
  const siteItems = x.prices.filter((p) => p.name);
  if (siteItems.some((p) => cleanPrice(p.price)) || siteItems.length >= 3) {
    const existing = new Map<string, Item>();
    for (const c of cats) for (const i of c.items) if (!existing.has(norm(i.name))) existing.set(norm(i.name), i);
    const used = new Set<string>();
    const rebuilt: Cat[] = [];
    const catFor = (title: string) => {
      let c = rebuilt.find((r) => norm(r.title) === norm(title));
      if (!c) { c = { title, items: [] }; rebuilt.push(c); }
      return c;
    };
    for (const p of siteItems.slice(0, 300)) {
      const old = (p.match && existing.get(norm(p.match))) || existing.get(norm(p.name));
      const key = norm(p.name);
      if (used.has(key)) continue;
      used.add(key);
      if (old) used.add(norm(old.name));
      const sitePrice = cleanPrice(p.price);
      const keep = old && typed(old);
      catFor(p.category || "Services").items.push({ name: p.name, price: keep ? old!.price : sitePrice });
      if (keep) counts.kept++;
      else if (sitePrice) counts.prices++;
      else counts.noPrice++;
    }
    // The business's own priced items the website doesn't mention stay, under their own headings.
    for (const c of cats) for (const i of c.items) {
      if (used.has(norm(i.name))) continue;
      if (typed(i)) { catFor(c.title).items.push({ ...i }); used.add(norm(i.name)); counts.kept++; }
      else counts.removed++;
    }
    list = rebuilt.filter((c) => c.items.length);
    counts.rebuilt = true;
  }
  // The website's own FAQs, added as extra questions (skipping ones already there).
  const own = [...(state.myq?.[trade.id] ?? [])];
  const known = new Set([...trade.q.map(([q]) => norm(q)), ...own.map((m) => norm(m.q))]);
  for (const f of [...x.faqs, ...(x.likely ?? [])]) {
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
    data: counts.rebuilt ? { ...(state.data ?? {}), [trade.id]: list } : state.data ?? {},
  };
  // Standard questions the site didn't answer get folded away (decided now, so typing an answer doesn't move them).
  const foldQs = trade.q.map((_, i) => i).filter((i) => blank(av[i]));
  return { patch, counts, foldQs };
}

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** The cards under "What ANSR read", from what was really found. */
export function learnedCards(r: { pages: number; pdfs: number; extracted: Extracted; counts: FillCounts }) {
  const x = r.extracted;
  const priced = x.prices.filter((p) => p.price).length;
  const cards: [string, boolean, string][] = [
    ["Services & prices", r.counts.rebuilt,
      r.counts.rebuilt
        ? `Price list now matches your website: ${plural(r.counts.prices + r.counts.noPrice + r.counts.kept, "item")}${r.counts.kept ? `, ${plural(r.counts.kept, "price")} you typed kept` : ""}${r.counts.removed ? `, ${plural(r.counts.removed, "sample item")} removed` : ""}`
        : priced ? `${plural(priced, "price")} found` : "No prices or services list found on your site, so your list is unchanged"],
    ["Opening hours", !!x.business.hours, x.business.hours ? `${x.business.hours}${r.counts.hours ? " · filled in" : " · you'd already typed your hours, so yours are kept"}` : "Not found on your site"],
    ["Questions callers ask", r.counts.faqs > 0 || r.counts.answers > 0,
      r.counts.faqs || r.counts.answers ? `${plural(r.counts.faqs, "question")} from your website added · ${r.counts.answers} common ${r.counts.answers === 1 ? "question" : "questions"} answered` : "No answers found on your site"],
    ["Staff & team names", x.staff.length > 0, x.staff.length ? `${x.staff.slice(0, 3).join(", ")}${x.staff.length > 3 ? ` and ${x.staff.length - 3} more` : ""} · callers can ask by name` : "No names found"],
    ["Location, parking & directions", x.found.location, x.business.address ? `${x.business.address}${r.counts.address ? " · filled in" : ""}` : x.found.location ? "Found · used for calls" : "Not found on your site"],
    ["Booking, deposit & cancellation policies", x.found.policies, x.found.policies ? "Found · used for calls" : "Not found on your site"],
    ["PDFs on your site", r.pdfs > 0, r.pdfs ? `${plural(r.pdfs, "PDF")} read${priced ? "" : " · no prices in them"}` : "No readable PDFs linked"],
    ["Everything else on your site", r.pages > 0, `${plural(r.pages, "page")} read · kept as backup answers for calls`],
  ];
  return cards.map(([title, ok, where]) => ({ title, where, ok, no: !ok }));
}
