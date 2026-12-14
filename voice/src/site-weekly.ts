// Weekly re-read of websites (Pro, Elite, trial): refreshes the agent's backup fact sheet.
// It never changes what the business typed into its knowledge base.
import type { Deps } from "./session.ts";
import { readSite } from "./site.ts";

const SIX_HOURS = 6 * 3600_000;

export function itemNamesFrom(kb: Record<string, unknown> | null, trade: string): string[] {
  const data = (kb?.data as Record<string, { items?: { name?: string }[] }[]> | undefined)?.[trade] ?? [];
  return data.flatMap((c) => (c.items ?? []).map((i) => String(i.name ?? ""))).filter(Boolean).slice(0, 400);
}

export async function rereadDueWebsites(deps: Deps) {
  const { store, config, log } = deps;
  const due = await store.websitesDue(3);
  for (const w of due) {
    try {
      const r = await (deps.readSite ?? ((t, u, i) => readSite(config, t, u, i)))(w.trade, w.url, itemNamesFrom(w.kb, w.trade));
      await store.saveWebsite({
        business_id: w.business_id, url: r.url, status: "ok", error: null, facts: r.extracted.facts,
        extracted: r.extracted, pages: r.pageList, pages_read: r.pages, pdfs_read: r.pdfs, read_at: new Date().toISOString(),
      });
      log("weekly site read", w.business_id, r.url);
    } catch (e) {
      // Keep the old facts; try again next week.
      await store.saveWebsite({ business_id: w.business_id, url: w.url, status: "failed", error: String((e as Error).message).slice(0, 300), read_at: new Date().toISOString() }).catch(() => null);
      log("weekly site read failed", w.business_id, (e as Error).message);
    }
  }
}

export function startWeeklySiteLoop(deps: Deps) {
  const run = () => rereadDueWebsites(deps).catch((e) => deps.log("weekly site loop", e));
  setTimeout(run, 60_000).unref();
  setInterval(run, SIX_HOURS).unref();
}
