import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { prettyPhone } from "@/lib/ansr/activity";
import { irishWhen, setupCallSlotTimes } from "@/lib/ansr/support-hours";

/**
 * Master control → Setup calls: free 10-minute setup call requests from the website, dashboards and
 * the demo line. Staff accept with a time (emailed to the person), ring them, mark them done, and link
 * each one to the trial it led to, so we can see which calls turn into trials and paying customers.
 */

export type SetupCall = {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  email: string | null;
  business_name: string | null;
  trade: string | null;
  preferred: string | null;
  source: "website" | "dashboard" | "demo line";
  status: "new" | "accepted" | "done" | "no_answer" | "cancelled";
  seen_at: string | null;
  scheduled_for: string | null;
  reply: string | null;
  accepted_at: string | null;
  done_at: string | null;
  staff_note: string | null;
  business_id: string | null;
};
type Row = Record<string, any>;

const VOICE_API = (import.meta.env.VITE_VOICE_URL as string | undefined) || "https://agent42-production.up.railway.app";
const PAID = new Set(["starter", "pro", "elite"]);
const SOURCE: Record<SetupCall["source"], string> = { website: "Website", dashboard: "Dashboard", "demo line": "Demo line" };
const STATUS: Record<SetupCall["status"], [string, string]> = {
  new: ["New", "bg-[#FFB27A] text-[#0A0A0B]"],
  accepted: ["Booked", "bg-[#D4FF3F] text-[#0A0A0B]"],
  done: ["Done", "bg-[#1F3A24] text-[#8BF5A5]"],
  no_answer: ["No answer", "bg-[#3A1F1F] text-[#FFA3A3]"],
  cancelled: ["Cancelled", "bg-[#27272A] text-[#A1A1AA]"],
};
const btn = "inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-semibold whitespace-nowrap disabled:opacity-50";
const btnLime = `${btn} bg-[#D4FF3F] text-[#0A0A0B] hover:bg-[#E6FF85]`;
const btnLine = `${btn} border border-[#3F3F46] text-[#FAFAF9] hover:border-[#71717A]`;
const field = "min-h-10 w-full min-w-0 rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-sm text-[#FAFAF9] placeholder:text-[#6B6B73]";
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const digits = (x?: string | null) => (x ?? "").replace(/\D/g, "").replace(/^353/, "0").replace(/^00353/, "0");

/** Every setup call, refreshed every 30 seconds while master control is open. */
export function useSetupCalls(enabled: boolean) {
  const [rows, setRows] = useState<SetupCall[] | null>(null);
  const reload = useCallback(async () => {
    const { data } = await supabase.from("setup_calls").select("*").order("created_at", { ascending: false }).limit(500);
    setRows((data ?? []) as SetupCall[]);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void reload();
    const t = setInterval(() => void reload(), 30_000);
    return () => clearInterval(t);
  }, [enabled, reload]);
  const waiting = (rows ?? []).filter((r) => r.status === "new").length;
  const unseen = (rows ?? []).filter((r) => r.status === "new" && !r.seen_at);
  return { rows, reload, waiting, unseen };
}

/** The bell in master control's header: new setup call requests nobody has looked at yet. */
export function SetupCallsBell({ unseen, onOpen }: { unseen: SetupCall[]; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const n = unseen.length;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={n ? `${n} new setup call ${n === 1 ? "request" : "requests"}` : "Notifications"}
        className={`relative grid size-9 place-items-center rounded-full border ${n ? "border-[#D4FF3F] text-[#D4FF3F] shadow-[0_0_16px_rgba(212,255,63,.35)]" : "border-[#3F3F46] text-[#A1A1AA]"}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {n ? <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-[#FF5A5A] px-1 text-[11px] font-bold text-white">{n}</span> : null}
      </button>
      {open ? (
        <div className="fixed inset-x-4 top-16 z-50 rounded-2xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[320px] border border-[#2A2A2F] bg-[#121214] p-3 shadow-2xl">
          <p className="px-1 text-xs font-semibold tracking-[0.08em] text-[#8B8B93] uppercase">Notifications</p>
          {n ? (
            <ul className="mt-2 space-y-1.5">
              {unseen.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpen();
                    }}
                    className="w-full rounded-xl bg-[#1C1C20] px-3 py-2 text-left hover:bg-[#232328]"
                  >
                    <span className="block text-sm font-semibold text-[#FAFAF9]">📞 {r.name} wants a setup call</span>
                    <span className="block text-xs text-[#A1A1AA]">
                      {r.preferred ?? "As soon as possible"} · {SOURCE[r.source]} · {ago(r.created_at)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-1 py-3 text-sm text-[#8B8B93]">Nothing new. New setup call requests show up here.</p>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpen();
            }}
            className="mt-2 w-full rounded-full border border-[#3F3F46] py-2 text-sm font-semibold text-[#FAFAF9]"
          >
            Open setup calls
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function AdminSetupCalls(props: {
  rows: SetupCall[] | null;
  reload: () => Promise<void>;
  businesses: Row[];
  members: Row[];
  profiles: Row[];
}) {
  const { rows, reload } = props;
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");

  // Opening this page counts as seeing every new request (clears the bell).
  useEffect(() => {
    const ids = (rows ?? []).filter((r) => !r.seen_at).map((r) => r.id);
    if (!ids.length) return;
    void supabase
      .from("setup_calls")
      .update({ seen_at: new Date().toISOString() })
      .in("id", ids)
      .then(() => void reload());
  }, [rows, reload]);

  const bizOf = useCallback((id: string | null) => props.businesses.find((b) => b.id === id) ?? null, [props.businesses]);
  const ownerOf = useCallback(
    (bid: string) => {
      const m = props.members.find((x) => x.business_id === bid && x.role === "owner") ?? props.members.find((x) => x.business_id === bid);
      return props.profiles.find((p) => p.id === m?.user_id) ?? null;
    },
    [props.members, props.profiles],
  );

  const all = useMemo(() => rows ?? [], [rows]);
  const stats = useMemo(() => {
    const linked = all.filter((r) => r.business_id);
    return [
      ["Requests", all.length, "all time"],
      ["Waiting", all.filter((r) => r.status === "new").length, "to accept"],
      ["Booked", all.filter((r) => r.status === "accepted").length, "to ring"],
      ["Done", all.filter((r) => r.status === "done").length, "calls made"],
      ["Trials", linked.length, all.length ? `${Math.round((linked.length / all.length) * 100)}% of calls` : "—"],
      ["Paying", linked.filter((r) => PAID.has(bizOf(r.business_id)?.plan)).length, "on a paid plan"],
    ] as const;
  }, [all, bizOf]);

  const shown = all.filter((r) =>
    filter === "all" ? true : filter === "open" ? r.status === "new" || r.status === "accepted" : r.status !== "new" && r.status !== "accepted",
  );

  return (
    <section className="rounded-2xl border border-[#232328] bg-[#121214] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Free setup calls</h2>
        <div className="flex gap-1.5">
          {(
            [
              ["open", "To do"],
              ["closed", "Finished"],
              ["all", "All"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={
                filter === k
                  ? "rounded-full bg-[#D4FF3F] px-3 py-1.5 text-[13px] font-semibold text-[#0A0A0B]"
                  : "rounded-full border border-[#2A2A2F] px-3 py-1.5 text-[13px] text-[#C4C4CC]"
              }
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-6">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="min-w-0 rounded-xl border border-[#232328] bg-[#0A0A0B] p-3">
            <p className="truncate text-[11px] text-[#A1A1AA]">{label}</p>
            <p className="mt-0.5 text-xl font-semibold">{value}</p>
            <p className="truncate text-[11px] text-[#8B8B93]">{sub}</p>
          </div>
        ))}
      </div>

      <ul className="mt-4 space-y-3">
        {rows === null ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">Loading…</li>
        ) : shown.length === 0 ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">
            {filter === "open" ? "No setup calls waiting. New requests appear here and on the bell." : "Nothing here yet."}
          </li>
        ) : (
          shown.map((r) => (
            <SetupCallItem key={r.id} r={r} reload={reload} businesses={props.businesses} bizOf={bizOf} ownerOf={ownerOf} />
          ))
        )}
      </ul>
    </section>
  );
}

function SetupCallItem({
  r,
  reload,
  businesses,
  bizOf,
  ownerOf,
}: {
  r: SetupCall;
  reload: () => Promise<void>;
  businesses: Row[];
  bizOf: (id: string | null) => Row | null;
  ownerOf: (bid: string) => Row | null;
}) {
  const slots = useMemo(() => setupCallSlotTimes(new Date(), 40), []);
  const [slot, setSlot] = useState(() => (slots.find((s) => s.label === r.preferred) ?? slots[0])?.at ?? "");
  const first = r.name.split(/\s+/)[0] || r.name;
  const message = useCallback(
    (at: string) => {
      const label = slots.find((s) => s.at === at)?.label;
      const time = label === "As soon as possible" ? "shortly" : `on ${irishWhen(at)} (Irish time)`;
      return `Thanks for booking a free ANSR setup call. We'll ring you on ${prettyPhone(r.phone)} ${time}.\n\nIt takes about 10 minutes: we'll set up your free trial and call forwarding with you, check ANSR knows your prices and hours, and ring your number together so you hear it answer.\n\nIf that time no longer suits, just reply to this email.`;
    },
    [r.phone, slots],
  );
  const [text, setText] = useState(() => message(slot));
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(r.staff_note ?? "");
  const [rescheduling, setRescheduling] = useState(false);
  const biz = bizOf(r.business_id);

  // Accounts that look like this person (same email or number), listed first when linking.
  const matches = useMemo(() => {
    const em = (r.email ?? "").toLowerCase();
    const ph = digits(r.phone);
    return businesses
      .map((b) => {
        const o = ownerOf(b.id);
        const hit = (em && (o?.email ?? "").toLowerCase() === em) || (ph && (digits(o?.mobile) === ph || digits(b.business_phone) === ph));
        return { b, hit: !!hit };
      })
      .sort((a, z) => Number(z.hit) - Number(a.hit) || String(z.b.created_at).localeCompare(String(a.b.created_at)));
  }, [businesses, ownerOf, r.email, r.phone]);
  const suggested = !r.business_id ? matches.find((m) => m.hit)?.b : null;

  async function update(patch: Partial<SetupCall>, ok: string) {
    setBusy(true);
    const { error } = await supabase.from("setup_calls").update(patch).eq("id", r.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(ok);
    await reload();
  }

  async function accept() {
    if (!text.trim()) return toast.error("Write the message first.");
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch(`${VOICE_API}/support/setup-call-reply`, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, body: text.trim(), scheduled_for: slot }),
      });
      const out = (await res.json().catch(() => ({}))) as { error?: string; emailed?: boolean };
      if (!res.ok) throw new Error(out.error ?? "Couldn't send");
      toast.success(out.emailed ? `Booked and emailed to ${r.email}` : "Booked (no email on file)");
      setRescheduling(false);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function extendTrial(bid: string) {
    setBusy(true);
    const { error } = await supabase.rpc("admin_extend_trial", { p_business: bid, p_hours: 24 });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Trial extended by 24 hours");
  }

  const [label, pill] = STATUS[r.status];
  const showAccept = r.status === "new" || rescheduling;

  return (
    <li className="rounded-2xl border border-[#232328] bg-[#0A0A0B] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold [overflow-wrap:anywhere]">
            {r.name}
            {r.business_name ? <span className="font-normal text-[#A1A1AA]"> · {r.business_name}</span> : null}
            {r.trade ? <span className="font-normal text-[#A1A1AA]"> · {r.trade}</span> : null}
          </p>
          <p className="mt-0.5 text-xs text-[#8B8B93]">
            {SOURCE[r.source]} · asked {ago(r.created_at)} · wants: <span className="text-[#D4D4D8]">{r.preferred ?? "As soon as possible"}</span>
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill}`}>{label}</span>
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <a href={`tel:${r.phone}`} className="font-semibold text-[#D4FF3F] no-underline">
          📞 {prettyPhone(r.phone)}
        </a>
        {r.email ? (
          <a href={`mailto:${r.email}`} className="text-[#D4D4D8] no-underline [overflow-wrap:anywhere]">
            {r.email}
          </a>
        ) : (
          <span className="text-[#8B8B93]">No email</span>
        )}
      </div>

      {r.status === "accepted" && !rescheduling ? (
        <p className="mt-3 rounded-xl bg-[#151A08] px-3 py-2 text-sm text-[#E6FF85]">
          Ring them {irishWhen(r.scheduled_for)} (Irish time){r.accepted_at ? ` · booked ${ago(r.accepted_at)}` : ""}
        </p>
      ) : null}
      {r.status === "done" && r.done_at ? <p className="mt-2 text-xs text-[#8B8B93]">Done {irishWhen(r.done_at)}</p> : null}

      {showAccept ? (
        <div className="mt-3 space-y-2">
          <label className="block text-xs text-[#A1A1AA]">
            When you'll ring (Irish time)
            <select
              value={slot}
              onChange={(e) => {
                setSlot(e.target.value);
                if (!edited) setText(message(e.target.value));
              }}
              className={`${field} mt-1`}
            >
              {slots.map((s) => (
                <option key={s.at} value={s.at}>
                  {s.label}
                  {s.label === r.preferred ? " (their pick)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-[#A1A1AA]">
            {r.email ? `Email to ${first}` : "Note (they left no email, so nothing is sent)"}
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setEdited(true);
              }}
              rows={5}
              className={`${field} mt-1 py-2`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => void accept()} disabled={busy} className={btnLime}>
              {busy ? "Sending…" : r.email ? "Accept and email" : "Accept"}
            </button>
            {rescheduling ? (
              <button onClick={() => setRescheduling(false)} className={btnLine}>
                Keep the old time
              </button>
            ) : (
              <button onClick={() => void update({ status: "cancelled" }, "Cancelled")} disabled={busy} className={btnLine}>
                Decline
              </button>
            )}
          </div>
        </div>
      ) : null}

      {r.status === "accepted" && !rescheduling ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => void update({ status: "done", done_at: new Date().toISOString() }, "Marked as done")} disabled={busy} className={btnLime}>
            Call done
          </button>
          <button onClick={() => void update({ status: "no_answer" }, "Marked: no answer")} disabled={busy} className={btnLine}>
            No answer
          </button>
          <button onClick={() => setRescheduling(true)} className={btnLine}>
            Change time
          </button>
        </div>
      ) : null}
      {r.status === "no_answer" || r.status === "cancelled" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => setRescheduling(true)} className={btnLine}>
            Book again
          </button>
        </div>
      ) : null}

      <div className="mt-3 grid gap-2 border-t border-[#1F1F23] pt-3 sm:grid-cols-2">
        <label className="block min-w-0 text-xs text-[#A1A1AA]">
          Their ANSR account (for the stats)
          <select
            value={r.business_id ?? ""}
            onChange={(e) => void update({ business_id: e.target.value || null }, e.target.value ? "Linked to their account" : "Unlinked")}
            className={`${field} mt-1`}
          >
            <option value="">Not linked yet</option>
            {matches.map(({ b, hit }) => (
              <option key={b.id} value={b.id}>
                {hit ? "★ " : ""}
                {b.name} · {b.plan}
              </option>
            ))}
          </select>
          {suggested ? (
            <button onClick={() => void update({ business_id: suggested.id }, "Linked to their account")} className="mt-1 text-xs font-semibold text-[#D4FF3F]">
              Looks like {suggested.name}: link it
            </button>
          ) : null}
          {biz ? (
            <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
              {PAID.has(biz.plan) ? <span className="font-semibold text-[#8BF5A5]">Paying: {biz.plan}</span> : <span>On {biz.plan}</span>}
              {biz.plan === "trial" ? (
                <button onClick={() => void extendTrial(biz.id)} disabled={busy} className="font-semibold text-[#D4FF3F]">
                  Extend trial 24h
                </button>
              ) : null}
            </span>
          ) : null}
        </label>
        <label className="block min-w-0 text-xs text-[#A1A1AA]">
          Staff note
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => note !== (r.staff_note ?? "") && void update({ staff_note: note || null }, "Note saved")}
            placeholder="e.g. Has a Vodafone landline, rang twice"
            className={`${field} mt-1`}
          />
        </label>
      </div>
    </li>
  );
}
