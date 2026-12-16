// "Need help?" on every public page (home, sign-up, log in...): a small form for anyone who
// can't sign up or log in, or just has a question. It lands in master control → Enquiries and
// in the ANSR inbox (the alert's reply-to is their address), and staff can answer by email.
import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, X } from "lucide-react";
import { supabase } from "@/lib/supabase";

const TOPICS = ["Can't sign up", "Can't log in", "No email from ANSR", "Pricing & plans", "Something else"];
const field =
  "w-full rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-[15px] text-[#FAFAF9] placeholder:text-[#6B6B73] outline-none focus:border-[#D4FF3F]";

export function HelpWidget() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    panel.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus();
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  // Signed-in dashboards have their own Support tab; the contact page has the full form.
  if (/^\/(app|admin)(\/|$)/.test(path) || path === "/contact") return null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const { error: err } = await supabase.rpc("submit_contact_message", {
      p_name: String(fd.get("name") ?? ""),
      p_email: String(fd.get("email") ?? ""),
      p_company: String(fd.get("company") ?? ""),
      p_plan: topic,
      p_message: String(fd.get("message") ?? ""),
    });
    setBusy(false);
    if (err) setError(err.message.replace(/^.*?:\s*/, ""));
    else setDone(true);
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6" data-help-widget="">
      {open ? (
        <div
          ref={panel}
          role="dialog"
          aria-label="Contact ANSR"
          className="mb-3 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-[#2A2A2F] bg-[#121214] text-[#FAFAF9] shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#1F1F23] bg-[radial-gradient(120%_140%_at_0%_0%,#2A3510_0%,#121214_60%)] px-4 py-3.5">
            <div>
              <p className="text-[16px] font-semibold">Need a hand?</p>
              <p className="text-[13px] text-[#A1A1AA]">A real person at ANSR will email you back, usually within a few hours.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-8 flex-none place-items-center rounded-full text-[#A1A1AA] hover:text-[#FAFAF9]">
              <X className="size-4" />
            </button>
          </div>
          {done ? (
            <div className="space-y-2 px-4 py-6 text-center">
              <p className="text-[28px]" aria-hidden="true">✅</p>
              <p className="text-[15px] font-semibold">Got it, thanks!</p>
              <p className="text-[13px] text-[#A1A1AA]">We'll email you back soon. Keep an eye on your inbox (and spam, just in case).</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-2.5 px-4 py-4">
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="What's it about?">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={topic === t}
                    onClick={() => setTopic(t)}
                    className={`rounded-full border px-2.5 py-1 text-[12px] ${topic === t ? "border-[#D4FF3F] bg-[#D4FF3F] font-semibold text-[#0A0A0B]" : "border-[#2A2A2F] text-[#C4C4CC]"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <input name="name" required autoComplete="name" placeholder="Your name" className={`${field} min-h-[44px]`} aria-label="Your name" />
              <input name="email" type="email" required autoComplete="email" placeholder="Your email" className={`${field} min-h-[44px]`} aria-label="Your email" />
              <input name="company" autoComplete="organization" placeholder="Business name (optional)" className={`${field} min-h-[44px]`} aria-label="Business name" />
              <textarea name="message" required rows={3} placeholder="What's happening? e.g. the sign-up page won't accept my email" className={`${field} resize-y py-2.5`} aria-label="Message" />
              {error ? <p className="text-[13px] text-[#FF8A80]">{error}</p> : null}
              <button type="submit" disabled={busy} className="min-h-[44px] w-full rounded-full bg-[#D4FF3F] text-[15px] font-semibold text-[#0A0A0B] disabled:opacity-50">
                {busy ? "Sending…" : "Send message"}
              </button>
              <p className="text-center text-[12px] text-[#6B6B73]">
                Or email <a href="mailto:ronanansr@gmail.com" className="text-[#D4FF3F]">ronanansr@gmail.com</a>
              </p>
            </form>
          )}
        </div>
      ) : null}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setDone(false);
          }}
          aria-expanded={open}
          aria-label={open ? "Close help" : "Help"}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#D4FF3F] px-3.5 text-[13px] font-semibold text-[#0A0A0B] shadow-[0_6px_20px_rgba(212,255,63,.2)] hover:bg-[#E6FF85]"
        >
          {open ? <X className="size-3.5" /> : <MessageCircle className="size-3.5" />}
          {open ? "Close" : "Help"}
        </button>
      </div>
    </div>
  );
}
