import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useSessionUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { isElite } from "@/lib/ansr/account";
import { planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/app/reminders")({ component: Reminders });

type Settings = { enabled: boolean; hours_before: number; call_from: string; call_until: string };
type ReminderRow = {
  id: string;
  due_at: string;
  status: string;
  outcome_note: string | null;
  bookings: { customer_name: string; service: string | null; starts_at: string } | null;
};

const DEFAULTS: Settings = { enabled: true, hours_before: 24, call_from: "09:00", call_until: "19:00" };
const WHEN: [number, string][] = [
  [48, "Two days before"],
  [24, "The day before"],
  [4, "4 hours before"],
  [2, "2 hours before"],
];
const HOURS = Array.from({ length: 15 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`); // 07:00 to 21:00
const STATUS: Record<string, [string, string]> = {
  queued: ["Will ring", "text-[#A1A1AA] border-[#3F3F46]"],
  calling: ["Ringing now", "text-[#D4FF3F] border-[#D4FF3F]"],
  confirmed: ["Confirmed", "text-[#0A0A0B] bg-[#D4FF3F] border-[#D4FF3F]"],
  cancelled: ["Cancelled by customer", "text-[#FF8A3D] border-[#FF8A3D]"],
  rescheduled: ["Moved", "text-[#FAFAF9] border-[#FAFAF9]"],
  no_answer: ["No answer", "text-[#A1A1AA] border-[#3F3F46]"],
  failed: ["Couldn't ring", "text-[#FF8A3D] border-[#FF8A3D]"],
  skipped: ["Skipped", "text-[#8B8B93] border-[#2A2A2F]"],
};

const card = "rounded-2xl border border-[#232328] bg-[#121214] p-5";
const select = "min-h-[44px] rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-sm text-[#FAFAF9]";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Reminders() {
  const user = useSessionUser();
  if (!user) return null;
  const real = user.source === "supabase" && !!user.businessId;
  const elite = isElite(user);

  return (
    <div className="ansr-site mx-auto max-w-3xl space-y-5 text-[#FAFAF9]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Reminder calls</h1>
          <span className="rounded-full border-2 border-[#D4FF3F] px-2.5 py-0.5 text-xs font-semibold text-[#D4FF3F]">Elite</span>
        </div>
        <p className="mt-1 text-sm text-[#8B8B93]">
          ANSR rings your customers before their booking. They confirm, cancel or move it on the call, and your calendar updates straight away.
        </p>
      </div>
      {elite && real ? <EliteReminders businessId={user.businessId!} /> : <Locked user={user} real={real} elite={elite} />}
    </div>
  );
}

function Locked({ user, real, elite }: { user: User; real: boolean; elite: boolean }) {
  // A paid plan switches in Stripe's portal (no second subscription); a trial pays through the Elite link.
  const href = real ? (user.plan === "trial" ? planCheckoutUrl("elite", user) : portalUrl(user)) : null;
  return (
    <div className={`${card} space-y-5`}>
      {elite ? (
        <p className="text-sm text-[#A1A1AA]">Reminder calls switch on for real ANSR accounts. This demo account can only look.</p>
      ) : (
        <>
          <div>
            <p className="text-lg font-semibold">Stop no-shows with Elite</p>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Reminder calls and card payments on calls are part of the Elite plan, €249 a month incl. VAT. It includes 400 answering minutes and 100 minutes of reminder
              calls a month (then 15c and 23c a minute from prepaid credit), plus the same dashboard, recordings and calendar as Pro.
            </p>
          </div>
          <ol className="space-y-2 text-sm text-[#D4D4D8]">
            <li><span className="font-semibold text-[#D4FF3F]">1.</span> A customer books through ANSR or your calendar.</li>
            <li><span className="font-semibold text-[#D4FF3F]">2.</span> Before the booking, ANSR rings them to remind them.</li>
            <li><span className="font-semibold text-[#D4FF3F]">3.</span> They confirm, cancel or move it, and you see the answer here.</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            {href ? (
              <a href={href} className="inline-flex min-h-[44px] items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">
                Upgrade to Elite €249
              </a>
            ) : (
              <Link to="/pricing" className="inline-flex min-h-[44px] items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">
                See Elite
              </Link>
            )}
            {real && user.plan !== "trial" ? (
              <p className="self-center text-xs text-[#8B8B93]">Pick Elite on the next page. The extra for the rest of this month goes on your next bill.</p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function EliteReminders({ businessId }: { businessId: string }) {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [saved, setSaved] = useState<Settings>(DEFAULTS);
  const [rows, setRows] = useState<ReminderRow[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data: st }, { data: list }] = await Promise.all([
      supabase.from("reminder_settings").select("enabled, hours_before, call_from, call_until").eq("business_id", businessId).maybeSingle(),
      supabase
        .from("reminder_calls")
        .select("id, due_at, status, outcome_note, bookings(customer_name, service, starts_at)")
        .eq("business_id", businessId)
        .order("due_at", { ascending: false })
        .limit(50),
    ]);
    if (st) {
      const v = { ...st, call_from: st.call_from.slice(0, 5), call_until: st.call_until.slice(0, 5) } as Settings;
      setS(v);
      setSaved(v);
    }
    setRows((list as unknown as ReminderRow[]) ?? []);
  }, [businessId]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  const dirty = JSON.stringify(s) !== JSON.stringify(saved);

  async function save() {
    if (s.call_from >= s.call_until) return toast.error("Calling hours must start before they finish.");
    setBusy(true);
    const { error } = await supabase.rpc("save_reminder_settings", {
      p_business: businessId,
      p_enabled: s.enabled,
      p_hours_before: s.hours_before,
      p_call_from: s.call_from,
      p_call_until: s.call_until,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setSaved(s);
    toast.success("Reminder settings saved.");
  }

  const upcoming = (rows ?? []).filter((r) => r.status === "queued" || r.status === "calling");
  const done = (rows ?? []).filter((r) => r.status !== "queued" && r.status !== "calling");

  return (
    <>
      <section className={`${card} space-y-4`}>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold">Ring customers before their booking</span>
            <span className="block text-sm text-[#8B8B93]">Only bookings with a phone number get a call.</span>
          </span>
          <input
            type="checkbox"
            checked={s.enabled}
            onChange={(e) => setS({ ...s, enabled: e.target.checked })}
            className="h-6 w-6 accent-[#D4FF3F]"
            aria-label="Reminder calls on"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">When to ring</span>
            <select className={`${select} w-full`} value={s.hours_before} onChange={(e) => setS({ ...s, hours_before: Number(e.target.value) })}>
              {WHEN.map(([h, label]) => (
                <option key={h} value={h}>{label}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">Not before</span>
            <select className={`${select} w-full`} value={s.call_from} onChange={(e) => setS({ ...s, call_from: e.target.value })}>
              {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">Not after</span>
            <select className={`${select} w-full`} value={s.call_until} onChange={(e) => setS({ ...s, call_until: e.target.value })}>
              {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#232328] pt-4">
          <p className="text-xs text-[#8B8B93]">ANSR tells customers when they book that they'll get a reminder call.</p>
          <button
            onClick={save}
            disabled={!dirty || busy}
            className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40"
          >
            {busy ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Coming up</h2>
        <List rows={rows === null ? null : upcoming} empty="No reminder calls waiting. They appear here as bookings come up." />
      </section>

      <section className={card}>
        <h2 className="font-semibold">Recent answers</h2>
        <List rows={rows === null ? null : done} empty="No reminder calls made yet." />
      </section>
    </>
  );
}

function List({ rows, empty }: { rows: ReminderRow[] | null; empty: string }) {
  if (rows === null) return <p className="mt-3 text-sm text-[#8B8B93]">Loading…</p>;
  if (!rows.length) return <p className="mt-3 text-sm text-[#8B8B93]">{empty}</p>;
  return (
    <ul className="mt-2 divide-y divide-[#232328]">
      {rows.map((r) => {
        const [label, cls] = STATUS[r.status] ?? [r.status, "text-[#A1A1AA] border-[#3F3F46]"];
        return (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
            <span className="min-w-0 flex-1 basis-48">
              <span className="block font-medium">{r.bookings?.customer_name ?? "Customer"}</span>
              <span className="block text-sm text-[#8B8B93]">
                {r.bookings ? `${r.bookings.service ? r.bookings.service + " · " : ""}${when(r.bookings.starts_at)}` : ""}
                {r.outcome_note ? ` · ${r.outcome_note}` : ""}
              </span>
            </span>
            <span className="text-xs text-[#8B8B93]">{r.status === "queued" ? `Rings ${when(r.due_at)}` : ""}</span>
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
          </li>
        );
      })}
    </ul>
  );
}
