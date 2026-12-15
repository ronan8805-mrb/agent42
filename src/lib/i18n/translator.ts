// Shows the public website in the visitor's language. The English text stays in the code;
// this swaps each piece of text on the page for its translation (from site_translations in
// Supabase, filled by the voice server) and swaps it back for English. It watches the page,
// so text that appears later is translated too. Dashboards (/app, /admin) stay in English.
import { supabase } from "@/lib/supabase";
import { LANGS, langByTag } from "./languages";

const KEY = "ansr-lang";
const CACHE = (tag: string) => `ansr-i18n:${tag}`;
const CACHE_HOURS = 12;
export const LANG_EVENT = "ansr:lang";

/** Must match normalise() in scripts/i18n-extract.mjs. */
export const normalise = (s: string) => s.replace(/\s+/g, " ").trim();

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The visitor's language: their choice, else their browser's language if we have it, else English. */
export function currentLang(): string {
  if (typeof window === "undefined") return "en";
  const saved = store()?.getItem(KEY);
  if (saved && langByTag(saved)) return saved;
  for (const l of navigator.languages ?? [navigator.language]) {
    const base = String(l).toLowerCase().split("-")[0];
    const tag = base === "no" || base === "nn" ? "nb" : base;
    if (tag === "en") return "en";
    if (langByTag(tag)) return tag;
  }
  return "en";
}

export function chooseLang(tag: string) {
  if (!langByTag(tag)) return;
  try {
    store()?.setItem(KEY, tag);
  } catch {
    /* not remembered */
  }
  window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: tag }));
}

const dicts = new Map<string, Map<string, string>>();
async function loadDict(tag: string): Promise<Map<string, string>> {
  const have = dicts.get(tag);
  if (have) return have;
  const s = store();
  try {
    const c = JSON.parse(s?.getItem(CACHE(tag)) ?? "null") as { at: number; rows: [string, string][] } | null;
    if (c && Date.now() - c.at < CACHE_HOURS * 3600_000 && c.rows.length) {
      const m = new Map(c.rows);
      dicts.set(tag, m);
      return m;
    }
  } catch {
    /* refetch */
  }
  const rows: [string, string][] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("site_translations").select("src, out").eq("lang", tag).range(from, from + 999);
    if (error) break;
    for (const r of data ?? []) rows.push([normalise(r.src as string), r.out as string]);
    if (!data || data.length < 1000) break;
  }
  const m = new Map(rows);
  dicts.set(tag, m);
  try {
    if (rows.length) s?.setItem(CACHE(tag), JSON.stringify({ at: Date.now(), rows }));
  } catch {
    /* too big for storage: fetched again next visit */
  }
  return m;
}

// What each text node / attribute said in English, and what we last wrote into it.
const textOrig = new WeakMap<Text, string>();
const textSet = new WeakMap<Text, string>();
const attrOrig = new WeakMap<Element, Record<string, { orig: string; set: string }>>();
const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "svg"]);

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.hasAttribute("data-no-translate") || e.getAttribute("translate") === "no" || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function translate(text: string, dict: Map<string, string> | null): string | null {
  if (!dict) return null;
  const key = normalise(text);
  const t = key && dict.get(key);
  if (!t) return null;
  const lead = text.match(/^\s*/)?.[0] ?? "";
  const trail = text.match(/\s*$/)?.[0] ?? "";
  return lead + t + trail;
}

function applyTo(root: Node, dict: Map<string, string> | null) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const now = n.nodeValue ?? "";
    if (!now.trim() || skipped(n.parentElement)) continue;
    // React (or anything else) changed the text since we last touched it: that's the new English.
    if (textSet.get(n) !== now) textOrig.set(n, now);
    const orig = textOrig.get(n) ?? now;
    const next = translate(orig, dict) ?? orig;
    if (next !== now) n.nodeValue = next;
    textSet.set(n, next);
  }
  const els = root instanceof Element ? [root, ...root.querySelectorAll("[placeholder],[title],[aria-label],[alt]")] : [];
  for (const el of els) {
    if (skipped(el)) continue;
    const rec = attrOrig.get(el) ?? {};
    for (const a of ATTRS) {
      const now = el.getAttribute(a);
      if (now == null || !now.trim()) continue;
      if (!rec[a] || rec[a].set !== now) rec[a] = { orig: now, set: now };
      const next = translate(rec[a].orig, dict) ?? rec[a].orig;
      if (next !== now) el.setAttribute(a, next);
      rec[a].set = next;
    }
    attrOrig.set(el, rec);
  }
}

let observer: MutationObserver | null = null;
let active: { tag: string; dict: Map<string, string> | null } = { tag: "en", dict: null };
let queued = false;

function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    applyTo(document.body, active.dict);
  });
}

// React must finish attaching to the server-rendered page before we change any words,
// or it sees different text and rebuilds the page. Wait for load plus a moment, once.
let ready: Promise<void> | null = null;
export const hydrated = () =>
  (ready ??= new Promise<void>((res) => {
    const go = () => setTimeout(res, 400);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }));

/** Translate the page into `tag` (or back to English) and keep it translated as it changes. */
export async function runTranslator(tag: string, enabled: boolean) {
  if (typeof document === "undefined") return;
  await hydrated();
  const lang = enabled ? tag : "en";
  document.documentElement.lang = lang === "en" ? "en-IE" : lang;
  if (lang === "en") {
    active = { tag: "en", dict: null };
    observer?.disconnect();
    observer = null;
    applyTo(document.body, null); // back to English
    return;
  }
  const dict = await loadDict(lang).catch(() => new Map<string, string>());
  active = { tag: lang, dict };
  applyTo(document.body, dict);
  if (!observer) {
    observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
}

export { LANGS };
