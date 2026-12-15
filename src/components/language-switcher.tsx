// The language picker at the top of the public website ("ENG ▾"), and the piece that
// keeps the page in the chosen language. Header code that can't render React directly
// (the generated homepage) marks a spot with data-lang-slot and the picker appears there.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouterState } from "@tanstack/react-router";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANGS, langByTag } from "@/lib/i18n/languages";
import { LANG_EVENT, chooseLang, currentLang, hydrated, runTranslator } from "@/lib/i18n/translator";

const isPublic = (path: string) => !/^\/(app|admin)(\/|$)/.test(path);

function useLang() {
  const [tag, setTag] = useState("en");
  useEffect(() => {
    setTag(currentLang());
    const on = (e: Event) => setTag(String((e as CustomEvent).detail));
    window.addEventListener(LANG_EVENT, on);
    return () => window.removeEventListener(LANG_EVENT, on);
  }, []);
  return tag;
}

export function LanguageSwitcher() {
  const tag = useLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = langByTag(tag) ?? LANGS[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className="relative" data-no-translate="">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Language: ${cur.english}`}
        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#2A2A2F] px-2 text-[13px] font-semibold text-[#FAFAF9] hover:border-[#3F3F46] sm:min-h-10 sm:px-3 sm:text-[14px]"
      >
        <Globe className="hidden size-3.5 text-[#A1A1AA] sm:block" aria-hidden="true" />
        {cur.code}
        <ChevronDown className={`size-3.5 text-[#A1A1AA] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open ? (
        <ul
          role="listbox"
          aria-label="Choose a language"
          className="absolute left-1/2 z-50 mt-2 max-h-[min(70vh,520px)] w-56 -translate-x-1/2 overflow-y-auto rounded-2xl border border-[#2A2A2F] bg-[#121214] p-1.5 shadow-2xl"
        >
          {LANGS.map((l) => {
            const on = l.tag === cur.tag;
            return (
              <li key={l.tag} role="option" aria-selected={on}>
                <button
                  type="button"
                  lang={l.tag}
                  onClick={() => {
                    chooseLang(l.tag);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[14px] ${on ? "bg-[#1C1C20] text-[#FAFAF9]" : "text-[#C4C4CC] hover:bg-[#1C1C20] hover:text-[#FAFAF9]"}`}
                >
                  <span className="w-9 flex-none font-mono text-[12px] font-semibold text-[#D4FF3F]">{l.code}</span>
                  <span className="flex-1">{l.name}</span>
                  {on ? <Check className="size-4 text-[#D4FF3F]" aria-hidden="true" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Mounted once at the root: keeps public pages in the chosen language and fills data-lang-slot spots. */
export function SiteLanguage() {
  const tag = useLang();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [slots, setSlots] = useState<Element[]>([]);
  const pub = isPublic(path);

  useEffect(() => {
    void runTranslator(tag, pub);
  }, [tag, pub, path]);

  // Find header spots marked for the picker (they appear and disappear with pages).
  useEffect(() => {
    const find = () => {
      const found = Array.from(document.querySelectorAll("[data-lang-slot]"));
      setSlots((old) => (old.length === found.length && old.every((e, i) => e === found[i]) ? old : found));
    };
    // Only after React has attached to the server-rendered page (the spots must stay empty until then).
    const mo = new MutationObserver(find);
    let stopped = false;
    void hydrated().then(() => {
      if (stopped) return;
      find();
      mo.observe(document.body, { childList: true, subtree: true });
    });
    return () => {
      stopped = true;
      mo.disconnect();
    };
  }, []);

  return <>{slots.map((el, i) => createPortal(<LanguageSwitcher />, el, `lang-slot-${i}`))}</>;
}
