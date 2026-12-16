import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { SUPPORT_HOURS, setupCallSlots } from "@/lib/ansr/support-hours";

const KEY = (id: string) => `ansr.setupCall.${id}`;

/**
 * "Book a free 10-minute setup call": name, number, email and an hour-long window (weekdays
 * 9am–9pm Irish time). It reaches ANSR staff as an enquiry with a phone alert, and a real person
 * rings them to set up call forwarding and check the AI.
 * In the app the details are filled in from the account; on the public website they type them.
 */
export function SetupCallCard(props: {
  variant: "app" | "public";
  businessId?: string;
  business?: string;
  name?: string;
  email?: string;
  mobile?: string;
  trial?: boolean;
}) {
  const { variant } = props;
  const [name, setName] = useState(props.name ?? "");
  const [email, setEmail] = useState(props.email ?? "");
  const [phone, setPhone] = useState(props.mobile ?? "");
  const [company, setCompany] = useState(props.business ?? "");
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  const storeKey = useMemo(() => KEY(props.businessId ?? "site"), [props.businessId]);

  useEffect(() => {
    // Worked out in the browser (it depends on the time now), never on the server.
    const s = setupCallSlots();
    setSlots(s);
    setSlot(s[0] ?? "");
    try {
      setAsked(window.localStorage.getItem(storeKey));
    } catch {
      /* storage blocked */
    }
    if (window.location.hash === "#setup-call") document.getElementById("setup-call")?.scrollIntoView({ block: "start" });
  }, [storeKey]);

  async function book() {
    const num = phone.trim();
    if (!name.trim()) return toast.error("Add your name.");
    if (num.replace(/\D/g, "").length < 7) return toast.error("Enter the number we should ring.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return toast.error("Check your email address.");
    if (!slot) return toast.error("Pick a time.");
    setBusy(true);
    const { error } = await supabase.rpc("request_setup_call", {
      p_name: name.trim(),
      p_phone: num,
      p_email: email.trim(),
      p_business: company.trim(),
      p_preferred: slot,
      p_source: variant === "app" ? "dashboard" : "website",
    });
    setBusy(false);
    if (error) return toast.error(error.message || "Couldn't book the call. Try again.");
    const note = `${num} · ${slot}`;
    try {
      window.localStorage.setItem(storeKey, note);
    } catch {
      /* storage blocked */
    }
    setAsked(note);
    toast.success("Booked. A real person from ANSR will ring you.");
  }

  const input =
    "min-h-12 w-full min-w-0 rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3.5 text-base text-[#FAFAF9] focus:border-[#D4FF3F] focus:outline-none";
  const label = "flex min-w-0 flex-col gap-1.5 text-sm text-[#A1A1AA]";

  const card = (
    <div className="rounded-3xl border border-[#2A2A2F] bg-[#121214] p-5 sm:p-6">
      <p className="text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">Free · 10 minutes · a real person</p>
      <h2 className="mt-1 text-xl font-semibold tracking-[-0.02em] text-[#FAFAF9] sm:text-2xl">
        {variant === "app" ? "Want a hand setting up? We'll ring you." : "Book a free 10-minute setup call"}
      </h2>
      <p className="mt-1 max-w-2xl text-[15px] text-[#A1A1AA]">
        Someone from ANSR (a human, not the AI) rings you, sets up call forwarding on your phone with you, checks ANSR knows your prices and hours,
        and rings your number with you so you hear it answer{props.trial ? ", all inside your free trial" : ""}.
        {variant === "public" ? " Book it before you start your trial: we'll start the trial with you on the call, so none of your free 24 hours is wasted." : ""} We ring{" "}
        {SUPPORT_HOURS}, Irish time.
      </p>

      {asked ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2F3A12] bg-[#151A08] px-4 py-3">
          <p className="min-w-0 text-[15px] text-[#E6FF85] [overflow-wrap:anywhere]">Setup call booked: {asked}. We'll ring you then.</p>
          <button type="button" onClick={() => setAsked(null)} className="text-sm font-semibold text-[#A1A1AA] underline-offset-2 hover:underline">
            Change
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className={label}>
            Your name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} />
          </label>
          <label className={label}>
            Number to ring
            <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="087 123 4567" className={input} />
          </label>
          <label className={label}>
            Email
            <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          {variant === "public" ? (
            <label className={label}>
              Business name (optional)
              <input value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" className={input} />
            </label>
          ) : null}
          <label className={`${label} ${variant === "public" ? "sm:col-span-2" : ""}`}>
            When should we ring?
            <select value={slot} onChange={(e) => setSlot(e.target.value)} className={`${input} px-3`}>
              {slots.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={() => void book()}
              disabled={busy || !slots.length}
              className="min-h-12 w-full rounded-full bg-[#D4FF3F] px-6 text-[15px] font-semibold text-[#0A0A0B] hover:bg-[#E6FF85] disabled:opacity-60 sm:w-auto"
            >
              {busy ? "Booking…" : "Book my free call"}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return variant === "app" ? (
    <section id="setup-call" className="mx-auto w-full max-w-[1400px] scroll-mt-24 px-5 pt-6 sm:px-7">
      {card}
    </section>
  ) : (
    <section id="setup-call" className="mt-12 scroll-mt-24">
      {card}
    </section>
  );
}
