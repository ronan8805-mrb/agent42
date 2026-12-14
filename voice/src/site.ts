// The website reader: reads a business's site, pulls out what a receptionist needs, and keeps
// a fact sheet the phone agent uses as backup answers. The knowledge base always wins.
import type { Config } from "./config.ts";
import TRADES from "./shared/trades.json" with { type: "json" };
import { htmlToPage, normaliseUrl, pdfToText, safeGet, type Page } from "./site-fetch.ts";

type Trade = { id: string; l: string; d: [string, string][]; q: [string, string][]; c: [string, string[]][] };

const MAX_PAGES = 15;
const MAX_PDFS = 3;
const PAGE_CHARS = 7_000;
const TOTAL_CHARS = 50_000;

const SKIP = /\.(jpe?g|png|gif|webp|svg|ico|css|js|json|xml|zip|mp4|mp3|mov|avi|woff2?|ttf|eot|docx?|xlsx?)($|\?)/i;
const GOOD = /(price|pricing|rates|fees|cost|menu|service|treatment|book|appoint|contact|find-us|location|direction|hour|opening|about|team|staff|people|faq|question|help|terms|policy|polic|cancel|deposit|delivery|collection|areas|offer|package)/i;
const LOW = /(blog|news|article|post|tag|category|author|page\/\d|wp-|login|account|cart|checkout|basket|privacy|cookie|gdpr|sitemap|feed)/i;

const host = (u: string) => new URL(u).hostname.replace(/^www\./, "").toLowerCase();

function score(u: string): number {
  const p = new URL(u).pathname.toLowerCase();
  let s = 0;
  if (GOOD.test(p)) s += 10;
  if (LOW.test(p)) s -= 8;
  s -= p.split("/").filter(Boolean).length; // shallow pages first
  if (new URL(u).search) s -= 3;
  return s;
}

export type Crawl = { start: string; pages: Page[]; pdfTexts: { url: string; text: string }[]; failed: string[] };

/** Reads the home page, then the most useful pages it links to, then any price-list PDFs. */
export async function crawl(rawUrl: string): Promise<Crawl> {
  const start = normaliseUrl(rawUrl);
  if (!start) throw new Error("That doesn't look like a website address");
  const first = await safeGet(start).catch((e: Error) => {
    // Some sites only answer on http or without www.
    throw new Error(`Couldn't open ${start.hostname}: ${e.message}`);
  });
  if (first.status >= 400) throw new Error(`${start.hostname} answered with an error (${first.status})`);
  if (!first.type.includes("html")) throw new Error("That address isn't a web page");
  const home = htmlToPage(first.body.toString("utf8"), first.url);
  const site = host(first.url);

  const seen = new Set<string>([first.url.replace(/\/$/, ""), start.href.replace(/\/$/, "")]);
  const pages: Page[] = [home];
  const failed: string[] = [];
  const pdfs = new Set<string>(home.pdfs);
  let queue = home.links.filter((l) => host(l) === site && !SKIP.test(l));

  // Two rounds: the home page's links, then links from those pages, best first.
  for (let round = 0; round < 2 && pages.length < MAX_PAGES; round++) {
    const next = [...new Set(queue.map((l) => l.replace(/\/$/, "")))]
      .filter((l) => !seen.has(l)).sort((a, b) => score(b) - score(a))
      .filter((l) => round === 0 || score(l) > 0)
      .slice(0, MAX_PAGES - pages.length);
    next.forEach((l) => seen.add(l));
    const found: string[] = [];
    for (let i = 0; i < next.length; i += 4) {
      const batch = await Promise.all(next.slice(i, i + 4).map(async (l) => {
        const u = normaliseUrl(l);
        if (!u) return null;
        try {
          const r = await safeGet(u);
          if (r.status >= 400) { failed.push(l); return null; }
          if (r.type.includes("pdf")) { pdfs.add(r.url); return null; }
          if (!r.type.includes("html")) return null;
          return htmlToPage(r.body.toString("utf8"), r.url);
        } catch {
          failed.push(l);
          return null;
        }
      }));
      for (const p of batch) if (p) { pages.push(p); p.pdfs.forEach((x) => pdfs.add(x)); found.push(...p.links); }
    }
    queue = found.filter((l) => host(l) === site && !SKIP.test(l));
  }

  const pdfList = [...pdfs].sort((a, b) => Number(/(price|menu|list|rate|fee)/i.test(b)) - Number(/(price|menu|list|rate|fee)/i.test(a))).slice(0, MAX_PDFS);
  const pdfTexts: { url: string; text: string }[] = [];
  for (const p of pdfList) {
    const u = normaliseUrl(p);
    if (!u) continue;
    try {
      const r = await safeGet(u);
      if (r.status < 400 && (r.type.includes("pdf") || /\.pdf/i.test(p))) {
        const text = await pdfToText(r.body);
        if (text) pdfTexts.push({ url: r.url, text });
      }
    } catch { failed.push(p); }
  }
  return { start: first.url, pages, pdfTexts, failed };
}

/** The pages as one block of text for the model, home page first, within a size budget. */
export function siteText(c: Crawl): string {
  const parts: string[] = [];
  let used = 0;
  const add = (label: string, text: string) => {
    if (used >= TOTAL_CHARS) return;
    const t = text.slice(0, Math.min(PAGE_CHARS, TOTAL_CHARS - used));
    parts.push(`=== ${label} ===\n${t}`);
    used += t.length;
  };
  const [home, ...rest] = c.pages;
  if (home) add(`PAGE ${home.url}${home.title ? ` (${home.title})` : ""}`, home.text);
  for (const p of c.pdfTexts) add(`PDF ${p.url}`, p.text);
  for (const p of rest) add(`PAGE ${p.url}${p.title ? ` (${p.title})` : ""}`, p.text);
  return parts.join("\n\n");
}

export type Extracted = {
  business: { phone: string; address: string; hours: string; languages: string };
  trade_details: Record<string, string>;
  answers: Record<string, string>;
  prices: { category: string; name: string; price: string; match: string | null }[];
  faqs: { q: string; a: string }[];
  /** Questions callers are likely to ask this business, answered only from its site. */
  likely: { q: string; a: string }[];
  staff: string[];
  facts: string;
  found: { services_prices: boolean; hours: boolean; faqs: boolean; staff: boolean; location: boolean; policies: boolean; other: boolean };
};

const str = (v: unknown, max = 600) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Makes whatever the model returned safe to use: right types, sensible sizes, nothing invented about shape. */
export function cleanExtracted(raw: unknown, trade: Trade): Extracted {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const b = (r.business && typeof r.business === "object" ? r.business : {}) as Record<string, unknown>;
  const idx = (o: unknown, n: number) => {
    const out: Record<string, string> = {};
    if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) {
      const i = Number(k);
      if (Number.isInteger(i) && i >= 0 && i < n && str(v)) out[String(i)] = str(v);
    }
    return out;
  };
  const prices = (Array.isArray(r.prices) ? r.prices : []).slice(0, 300).map((p: any) => ({
    category: str(p?.category, 60) || "Services",
    name: str(p?.name, 100),
    price: str(p?.price, 40),
    match: str(p?.match, 120) || null,
  })).filter((p: { name: string }) => p.name);
  const faqs = (Array.isArray(r.faqs) ? r.faqs : []).slice(0, 25)
    .map((f: any) => ({ q: str(f?.q, 200), a: str(f?.a, 800) })).filter((f: { q: string; a: string }) => f.q && f.a);
  const likely = (Array.isArray(r.likely_questions) ? r.likely_questions : []).slice(0, 12)
    .map((f: any) => ({ q: str(f?.q, 200), a: str(f?.a, 600) })).filter((f: { q: string; a: string }) => f.q && f.a);
  const f = (r.found && typeof r.found === "object" ? r.found : {}) as Record<string, unknown>;
  const facts = typeof r.facts === "string" ? r.facts.trim().slice(0, 8000) : "";
  const business = { phone: str(b.phone, 60), address: str(b.address, 200), hours: str(b.hours, 300), languages: str(b.languages, 120) };
  return {
    business,
    trade_details: idx(r.trade_details, trade.d.length),
    answers: idx(r.answers, trade.q.length),
    prices,
    faqs,
    likely,
    staff: (Array.isArray(r.staff) ? r.staff : []).map((s: unknown) => str(s, 80)).filter(Boolean).slice(0, 40),
    facts,
    found: {
      services_prices: prices.length > 0 || !!f.services_prices,
      hours: !!business.hours || !!f.hours,
      faqs: faqs.length > 0 || !!f.faqs,
      staff: !!f.staff,
      location: !!business.address || !!f.location,
      policies: !!f.policies,
      other: !!f.other || facts.length > 200,
    },
  };
}

export function extractionPrompt(trade: Trade, itemNames: string[]): string {
  return [
    `You read a ${trade.l.toLowerCase()} business's website and pull out what a phone receptionist needs. Reply with JSON only, in this shape:`,
    `{"business": {"phone": "", "address": "address with Eircode if shown", "hours": "opening hours, one line, e.g. Mon–Fri 9–6, Sat 10–2, Sun closed", "languages": ""},`,
    ` "trade_details": {"<number>": "answer"}, "answers": {"<number>": "answer"},`,
    ` "prices": [{"category": "", "name": "service or product", "price": "as written, e.g. 18 or from 25", "match": "exact name from EXISTING ITEMS if it is the same thing, else null"}],`,
    ` "faqs": [{"q": "", "a": ""}], "likely_questions": [{"q": "", "a": ""}], "staff": ["names, with role if shown"],`,
    ` "found": {"services_prices": bool, "hours": bool, "faqs": bool, "staff": bool, "location": bool, "policies": bool, "other": bool}}`,
    "",
    "RULES",
    "- Use ONLY what the website says. Never guess, never fill gaps from general knowledge. Leave a field \"\" (or leave a number out) when the site doesn't say.",
    "- prices: EVERY product or service the site offers for sale, grouped under the site's own headings (category). This list will replace their price list, so be complete and don't add anything the site doesn't sell. List the services even when the site gives no prices at all (price \"\"). Price in euro without the € sign when it's a plain amount (\"18\", \"25.50\"); keep words like \"from\" or \"per hour\"; \"\" when the site lists the item but gives no price.",
    "- trade_details and answers: the keys are the numbers in the lists below. Only include a number when the site clearly answers it. Keep each answer short and phone-friendly.",
    "- faqs: questions and answers the site gives (FAQ pages, policies, delivery, parking) that are NOT already one of the numbered questions.",
    "- likely_questions: up to 10 questions a caller would realistically ask THIS business about what it actually sells or does (e.g. \"Do you clean curtains?\", \"Do you collect from Laytown?\", \"Can I get it back the same day?\"), each answered in one or two phone-friendly sentences using ONLY facts on the site. Skip any you can't answer from the site, and skip ones already covered by the numbered questions or faqs.",
    "",
    "TRADE DETAILS (key: label — hint)",
    ...trade.d.map(([l, h], i) => `${i}: ${l} — ${h}`),
    "",
    "NUMBERED QUESTIONS",
    ...trade.q.map(([l], i) => `${i}: ${l}`),
    "",
    "EXISTING ITEMS (on their price list already)",
    itemNames.length ? itemNames.slice(0, 400).join(" | ") : "(none)",
  ].join("\n");
}

export const FACTS_PROMPT = [
  "You read a business's website and write a fact sheet for its phone receptionist. Reply with JSON only: {\"facts\": \"...\"}.",
  "Up to 5000 characters of plain sentences: what they do, areas served, opening hours, parking and directions, booking, deposit and cancellation policies, collection or delivery, offers, guarantees, payment methods, staff, anything else a caller might ask.",
  "Use ONLY what the website says. No marketing fluff, no guessing, no prices that aren't on the site.",
].join("\n");

async function askJson(config: Config, system: string, text: string, fetcher: typeof fetch): Promise<Record<string, unknown>> {
  const res = await fetcher("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.xaiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.xaiSiteModel,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: system }, { role: "user", content: `WEBSITE\n\n${text}` }],
    }),
    signal: AbortSignal.timeout(240_000),
  });
  if (!res.ok) throw new Error(`reading service error ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = j.choices?.[0]?.message?.content ?? "{}";
  try { return JSON.parse(content); } catch { return JSON.parse(content.replace(/^[^{]*/, "").replace(/[^}]*$/, "")); }
}

/** Two requests side by side (details and prices; the fact sheet), so a big site reads in about half the time. */
export async function extract(config: Config, trade: Trade, itemNames: string[], text: string, fetcher: typeof fetch = fetch): Promise<Extracted> {
  const [main, facts] = await Promise.all([
    askJson(config, extractionPrompt(trade, itemNames), text, fetcher),
    askJson(config, FACTS_PROMPT, text, fetcher).catch(() => ({ facts: "" })),
  ]);
  return cleanExtracted({ ...main, facts: facts.facts ?? "" }, trade);
}

export const tradeById = (id: string): Trade => ((TRADES as unknown as Trade[]).find((t) => t.id === id) ?? (TRADES as unknown as Trade[])[0]);

export type ReadResult = {
  url: string;
  pages: number;
  pdfs: number;
  extracted: Extracted;
  pageList: { url: string; title: string }[];
};

/** Crawl + extract. Throws a plain-English error the page can show. */
export async function readSite(config: Config, tradeId: string, rawUrl: string, itemNames: string[]): Promise<ReadResult> {
  const c = await crawl(rawUrl);
  const text = siteText(c);
  if (text.replace(/=== .* ===/g, "").trim().length < 200) {
    throw new Error("We opened your site but found almost no text on it. It may load everything with scripts. Fill in the details below instead.");
  }
  const trade = tradeById(tradeId);
  const extracted = await extract(config, trade, itemNames, text);
  return {
    url: c.start,
    pages: c.pages.length,
    pdfs: c.pdfTexts.length,
    extracted,
    pageList: c.pages.map((p) => ({ url: p.url, title: p.title })),
  };
}
