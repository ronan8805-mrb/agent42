// Translates the public website into 24 languages. The website lists its English text at
// /i18n/source.json (made at every website build); this loop fetches it, translates any
// string a language doesn't have yet with Grok, and saves it in Supabase (site_translations).
// The browser reads that table and swaps the words on the page.
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Config } from "./config.ts";

/** Keep in step with src/lib/i18n/languages.ts on the website (English is the source). */
export const SITE_LANGS: { tag: string; english: string }[] = [
  { tag: "ga", english: "Irish (Gaeilge)" },
  { tag: "es", english: "Spanish (Spain)" },
  { tag: "fr", english: "French" },
  { tag: "de", english: "German" },
  { tag: "it", english: "Italian" },
  { tag: "pt", english: "Portuguese (Portugal)" },
  { tag: "nl", english: "Dutch" },
  { tag: "pl", english: "Polish" },
  { tag: "sv", english: "Swedish" },
  { tag: "da", english: "Danish" },
  { tag: "nb", english: "Norwegian (Bokmål)" },
  { tag: "fi", english: "Finnish" },
  { tag: "cs", english: "Czech" },
  { tag: "sk", english: "Slovak" },
  { tag: "hu", english: "Hungarian" },
  { tag: "ro", english: "Romanian" },
  { tag: "bg", english: "Bulgarian" },
  { tag: "hr", english: "Croatian" },
  { tag: "lt", english: "Lithuanian" },
  { tag: "lv", english: "Latvian" },
  { tag: "et", english: "Estonian" },
  { tag: "el", english: "Greek" },
  { tag: "uk", english: "Ukrainian" },
  { tag: "tr", english: "Turkish" },
];

export const md5 = (s: string) => createHash("md5").update(s).digest("hex");

export const translatePrompt = (language: string) =>
  [
    `You translate the text of ANSR's website from English into ${language}.`,
    "ANSR is an AI phone receptionist for small businesses in Ireland: it answers their calls, takes bookings and messages.",
    'Reply with JSON only: {"t": [...]} with exactly one translation per input string, in the same order.',
    "Rules:",
    "- Natural, friendly, professional wording a local business owner would use. Keep it short like the original.",
    "- Keep ANSR, brand names (Stripe, Google, Twilio, WhatsApp, iPhone, Android, Safari, Chrome, Gmail), email addresses, web addresses, phone numbers, prices (€99, 15c), numbers, codes and symbols (✓ · → ←) exactly as they are.",
    "- Many strings are fragments of a sentence (they start or end mid-sentence). Translate them as fragments; keep leading or trailing punctuation.",
    "- Keep Irish place names and Irish terms (Eircode, CRO, Data Protection Commission) recognisable.",
    "- Never add explanations, quotes or notes.",
  ].join("\n");

type Fetcher = typeof fetch;

export async function translateBatch(config: Config, language: string, strings: string[], fetcher: Fetcher = fetch): Promise<string[]> {
  const res = await fetcher("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.xaiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.xaiSiteModel,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: translatePrompt(language) },
        { role: "user", content: JSON.stringify({ strings }) },
      ],
    }),
    signal: AbortSignal.timeout(180_000),
  });
  if (!res.ok) throw new Error(`translation error ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = j.choices?.[0]?.message?.content ?? "{}";
  let parsed: { t?: unknown };
  try {
    parsed = JSON.parse(content);
  } catch {
    parsed = JSON.parse(content.replace(/^[^{]*/, "").replace(/[^}]*$/, ""));
  }
  const t = Array.isArray(parsed.t) ? parsed.t.map((x) => (typeof x === "string" ? x : "")) : [];
  if (t.length !== strings.length) throw new Error(`translation returned ${t.length} of ${strings.length}`);
  return t;
}

type Deps = { config: Config; log: (...a: unknown[]) => void };

/** One pass: fetch the site's strings, fill every language's gaps. */
export async function fillTranslations({ config, log }: Deps, fetcher: Fetcher = fetch) {
  const site = (process.env.SITE_URL ?? "https://ansrmycall.com").replace(/\/$/, "");
  const r = await fetcher(`${site}/i18n/source.json`, { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`source.json ${r.status}`);
  const { strings } = (await r.json()) as { strings: string[] };
  const db = createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } });
  let added = 0;
  // Three languages at a time (each sends three requests at a time).
  const queue = [...SITE_LANGS];
  const worker = async () => {
    for (let lang = queue.shift(); lang; lang = queue.shift()) await fillLang(lang);
  };
  const fillLang = async (lang: { tag: string; english: string }) => {
    const have = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from("site_translations").select("src_hash").eq("lang", lang.tag).range(from, from + 999);
      if (error) throw new Error(`site_translations: ${error.message}`);
      for (const row of data ?? []) have.add(row.src_hash as string);
      if (!data || data.length < 1000) break;
    }
    const missing = strings.filter((s) => !have.has(md5(s)));
    if (!missing.length) return;
    const batches: string[][] = [];
    for (let i = 0; i < missing.length; i += 40) batches.push(missing.slice(i, i + 40));
    // Three requests at a time per language.
    for (let i = 0; i < batches.length; i += 3) {
      await Promise.all(
        batches.slice(i, i + 3).map(async (batch) => {
          let out: string[];
          try {
            out = await translateBatch(config, lang.english, batch, fetcher);
          } catch (e) {
            log(`i18n ${lang.tag}: batch failed (${(e as Error).message}); will retry next pass`);
            return;
          }
          const rows = batch.map((src, k) => ({ lang: lang.tag, src, out: out[k] })).filter((x) => x.out.trim());
          const { error } = await db.from("site_translations").upsert(rows, { onConflict: "lang,src_hash" });
          if (error) log(`i18n ${lang.tag}: save failed: ${error.message}`);
          else added += rows.length;
        }),
      );
    }
    log(`i18n ${lang.tag}: ${missing.length} new string(s) translated`);
  };
  await Promise.all([worker(), worker(), worker()]);
  return added;
}

/** Runs shortly after start, then every 6 hours (new site text gets translated by itself). */
export function startTranslationLoop(deps: Deps) {
  let busy = false;
  const run = async () => {
    if (busy) return;
    busy = true;
    try {
      const n = await fillTranslations(deps);
      if (n) deps.log(`i18n: ${n} translation(s) added`);
    } catch (e) {
      deps.log(`i18n: ${(e as Error).message}`);
    } finally {
      busy = false;
    }
  };
  const first = setTimeout(run, 20_000);
  const every = setInterval(run, 6 * 60 * 60_000);
  return { stop: () => (clearTimeout(first), clearInterval(every)), run };
}
