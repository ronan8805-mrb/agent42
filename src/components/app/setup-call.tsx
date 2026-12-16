import { useEffect, useState } from "react";
import { toast } from "sonner";
import { openTicket } from "@/lib/ansr/support";

const WHEN = ["As soon as possible", "Within the next hour", "Later today", "Tomorrow morning"] as const;
const KEY = (businessId: string) => `ansr.setupCall.${businessId}`;

/**
 * "Book a free 10-minute setup call": the business leaves a number and a time, ANSR staff get it
 * as a support message (with a phone alert) and ring them to set up forwarding and check the AI.
 */
export function SetupCallCard({ businessId, mobile, trial }: { businessId?: string; mobile?: string; trial: boolean }) {
  const [phone, setPhone] = useState(mobile ?? "");
  const [when, setWhen] = useState<(typeof WHEN)[number]>(WHEN[0]);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) return;
    try {
      setAsked(window.localStorage.getItem(KEY(businessId)));
    } catch {
      /* storage blocked */
    }
    if (window.location.hash === "#setup-call") document.getElementById("setup-call")?.scrollIntoView({ block: "start" });
  }, [businessId]);

  if (!businessId) return null;

  async function book() {
    const num = phone.trim();
    if (num.replace(/\D/g, "").length < 7) return toast.error("Enter the number we should ring.");
    setBusy(true);
    try {
      await openTicket(businessId!, "📞 Free setup call request", `Please ring me on ${num}. Best time: ${when}.`);
      const note = `${num} · ${when}`;
      try {
        window.localStorage.setItem(KEY(businessId!), note);
      } catch {
        /* storage blocked */
      }
      setAsked(note);
      toast.success("Booked. We'll ring you.");
    } catch (e) {
      toast.error((e as Error).message || "Couldn't book the call. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="setup-call" className="mx-auto w-full max-w-[1400px] scroll-mt-24 px-5 pt-6 sm:px-7">
      <div className="rounded-3xl border border-[#2A2A2F] bg-[#121214] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">Free · 10 minutes</p>
            <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#FAFAF9] sm:text-2xl">Want a hand setting up? We'll ring you.</h2>
            <p className="mt-1 text-[15px] text-[#A1A1AA]">
              We'll set up call forwarding on your phone with you, check ANSR knows your prices and hours, and ring your number together so you hear it
              answer{trial ? ", all inside your free trial" : ""}.
            </p>
          </div>
        </div>

        {asked ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2F3A12] bg-[#151A08] px-4 py-3">
            <p className="text-[15px] text-[#E6FF85]">Setup call booked: {asked}. We'll ring you then.</p>
            <button type="button" onClick={() => setAsked(null)} className="text-sm font-semibold text-[#A1A1AA] underline-offset-2 hover:underline">
              Change
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#A1A1AA]">
              Number to ring
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="087 123 4567"
                className="min-h-12 rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3.5 text-base text-[#FAFAF9] focus:border-[#D4FF3F] focus:outline-none"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#A1A1AA]">
              When suits you
              <select
                value={when}
                onChange={(e) => setWhen(e.target.value as (typeof WHEN)[number])}
                className="min-h-12 rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-base text-[#FAFAF9] focus:border-[#D4FF3F] focus:outline-none"
              >
                {WHEN.map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => void book()}
              disabled={busy}
              className="min-h-12 rounded-full bg-[#D4FF3F] px-6 text-[15px] font-semibold text-[#0A0A0B] hover:bg-[#E6FF85] disabled:opacity-60"
            >
              {busy ? "Booking…" : "Book my free call"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
