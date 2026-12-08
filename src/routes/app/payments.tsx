import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSessionUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { isElite } from "@/lib/ansr/account";
import { planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";
import { prettyPhone } from "@/lib/ansr/activity";
import type { User } from "@/lib/types";
import {
  LEDGER_COLUMNS, actorLabel, ansrFee, businessStatementCsv, eventLine, eventsCsv, isPaid, keeps, lastMonths, monthRange,
  saveCsv, stamp, thisMonth, type LedgerEvent, type LedgerPayment,
} from "@/lib/ansr/payment-ledger";

export const Route = createFileRoute("/app/payments")({
  component: Payments,
  validateSearch: (s: Record<string, unknown>): { setup?: boolean } => (s.setup === 1 || s.setup === "1" ? { setup: true } : {}),
});

type Status = { connected: boolean; chargesEnabled?: boolean; payoutsEnabled?: boolean; detailsSubmitted?: boolean; due?: number };
type Settings = { mode: "off" | "deposit" | "full"; deposit_cents: number };
type Payment = LedgerPayment;

const card = "rounded-2xl border border-[#232328] bg-[#121214] p-5";
const eur = (c: number) => "€" + (c / 100).toLocaleString("en-IE", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const when = (iso: string) => new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const STATUS: Record<string, [string, string]> = {
  paid: ["Paid", "text-[#0A0A0B] bg-[#D4FF3F] border-[#D4FF3F]"],
  pending: ["Waiting", "text-[#A1A1AA] border-[#3F3F46]"],
  failed: ["Didn't go through", "text-[#FF8A3D] border-[#FF8A3D]"],
  cancelled: ["Cancelled", "text-[#8B8B93] border-[#2A2A2F]"],
  refunded: ["Refunded", "text-[#FAFAF9] border-[#FAFAF9]"],
  partly_refunded: ["Part refunded", "text-[#FAFAF9] border-[#FAFAF9]"],
};

async function connect(action: string, extra: Record<string, unknown> = {}) {
  const { data, error } = await supabase.functions.invoke("stripe-connect", { body: { action, ...extra } });
  if (error) {
    let msg = error.message;
    try {
      const b = await (error as { context?: Response }).context?.json();
      if (b?.error) msg = b.error;
    } catch { /* keep message */ }
    throw new Error(msg);
  }
  return data;
}

function Payments() {
  const user = useSessionUser();
  const { setup } = Route.useSearch();
  if (!user) return null;
  const real = user.source === "supabase" && !!user.businessId;
  const elite = isElite(user);
  return (
    <div className="ansr-site mx-auto max-w-3xl space-y-5 text-[#FAFAF9]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Payments</h1>
          <span className="rounded-full border-2 border-[#D4FF3F] px-2.5 py-0.5 text-xs font-semibold text-[#D4FF3F]">Elite</span>
        </div>
        <p className="mt-1 text-sm text-[#8B8B93]">
          ANSR takes deposits or full payments on the call. Callers type their card on the keypad, so ANSR never hears the number, and the money goes
          straight into your own account.
        </p>
      </div>
      {elite && real ? <ElitePayments businessId={user.businessId!} setup={!!setup} /> : <Locked user={user} real={real} elite={elite} />}
    </div>
  );
}

function Locked({ user, real, elite }: { user: User; real: boolean; elite: boolean }) {
  const href = real ? (user.plan === "trial" ? planCheckoutUrl("elite", user) : portalUrl(user)) : null;
  if (elite) return <div className={card}><p className="text-sm text-[#A1A1AA]">Card payments switch on for real ANSR accounts. This demo account can only look.</p></div>;
  return (
    <div className={`${card} space-y-5`}>
      <div>
        <p className="text-lg font-semibold">Take deposits on every booking with Elite</p>
        <p className="mt-1 text-sm text-[#A1A1AA]">Card payments on calls and reminder calls are part of the Elite plan, €249 a month incl. VAT.</p>
      </div>
      <ol className="space-y-2 text-sm text-[#D4D4D8]">
        <li><span className="font-semibold text-[#D4FF3F]">1.</span> A caller books in with ANSR.</li>
        <li><span className="font-semibold text-[#D4FF3F]">2.</span> ANSR asks them to type their card on the keypad for the deposit.</li>
        <li><span className="font-semibold text-[#D4FF3F]">3.</span> The money lands in your bank and the booking shows as paid.</li>
      </ol>
      {href ? (
        <a href={href} className="inline-flex min-h-[44px] items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">Upgrade to Elite €249</a>
      ) : (
        <Link to="/pricing" className="inline-flex min-h-[44px] items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">See Elite</Link>
      )}
    </div>
  );
}

function ElitePayments({ businessId, setup }: { businessId: string; setup: boolean }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [statusErr, setStatusErr] = useState("");
  const [open, setOpen] = useState(setup);
  const [settings, setSettings] = useState<Settings>({ mode: "off", deposit_cents: 2000 });
  const [saved, setSaved] = useState<Settings>({ mode: "off", deposit_cents: 2000 });
  const [rows, setRows] = useState<Payment[] | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await connect("status"));
      setStatusErr("");
    } catch (e) {
      setStatusErr(e instanceof Error ? e.message : "Couldn't check card payments");
      setStatus({ connected: false });
    }
  }, []);

  const load = useCallback(async () => {
    const [{ data: s }, { data: list }] = await Promise.all([
      supabase.from("payment_settings").select("mode, deposit_cents").eq("business_id", businessId).maybeSingle(),
      supabase
        .from("call_payments")
        .select(LEDGER_COLUMNS)
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (s) {
      setSettings(s as Settings);
      setSaved(s as Settings);
    }
    setRows((list as unknown as Payment[]) ?? []);
  }, [businessId]);

  useEffect(() => {
    void loadStatus();
    void load();
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load, loadStatus]);

  const ready = !!status?.chargesEnabled;
  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  async function save() {
    setBusy(true);
    const { error } = await supabase.rpc("save_payment_settings", { p_business: businessId, p_mode: settings.mode, p_deposit_cents: settings.deposit_cents });
    setBusy(false);
    if (error) return toast.error(error.message);
    setSaved(settings);
    toast.success("Payment settings saved.");
  }

  async function openStripe() {
    try {
      const { url } = await connect("dashboard");
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't open Stripe");
    }
  }

  const [refunding, setRefunding] = useState<Payment | null>(null);

  const paidRows = (rows ?? []).filter(isPaid);
  const net = (r: Payment) => r.amount_cents - r.refunded_cents;
  const today = new Date().toDateString();
  const mStart = monthRange(thisMonth()).from;
  const monthRows = paidRows.filter((r) => r.paid_at && r.paid_at >= mStart);
  const takenToday = paidRows.filter((r) => r.paid_at && new Date(r.paid_at).toDateString() === today).reduce((n, r) => n + net(r), 0);
  const takenMonth = monthRows.reduce((n, r) => n + net(r), 0);
  const feesMonth = monthRows.reduce((n, r) => n + r.fee_cents, 0);
  const keepMonth = monthRows.reduce((n, r) => n + keeps(r), 0);

  return (
    <>
      {/* ---------------- connect */}
      <section className={`${card} space-y-4`}>
        {status === null ? (
          <p className="text-sm text-[#8B8B93]">Checking card payments…</p>
        ) : ready ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <span className="block font-semibold"><span className="text-[#D4FF3F]">●</span> Ready to take card payments</span>
              <span className="block text-sm text-[#8B8B93]">
                {status.payoutsEnabled ? "Money is paid out to your bank automatically." : "Payouts start once Stripe has checked your bank details."}
              </span>
            </span>
            <button onClick={openStripe} className="min-h-[44px] rounded-full border border-[#3F3F46] px-4 text-sm font-semibold">See payouts</button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="font-semibold">{status.detailsSubmitted ? "Stripe is checking your details" : "Set up card payments"}</p>
              <p className="text-sm text-[#8B8B93]">
                {status.detailsSubmitted
                  ? `Usually a few minutes.${status.due ? " Stripe needs a little more information below." : ""}`
                  : "About 5 minutes. You'll need your business details, bank account (IBAN) and photo ID. Stripe keeps them safe and checks them."}
              </p>
              {statusErr ? <p className="mt-1 text-sm text-[#FF8A3D]">{statusErr}</p> : null}
            </div>
            {!open ? (
              <button onClick={() => setOpen(true)} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">
                {status.connected ? "Continue setting up" : "Set up card payments"}
              </button>
            ) : null}
          </div>
        )}
        {open && !ready ? (
          <Onboarding
            onExit={() => {
              setOpen(false);
              void loadStatus();
            }}
          />
        ) : null}
        {setup && !ready ? (
          <p className="text-xs text-[#8B8B93]">
            In a hurry? <Link to="/app" className="text-[#D4FF3F]">Finish later</Link>. It's waiting for you here under Payments.
          </p>
        ) : null}
      </section>

      {/* ---------------- what to collect */}
      <section className={`${card} space-y-4`}>
        <h2 className="font-semibold">What ANSR takes on the call</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {([
            ["off", "Nothing", "Callers pay you on the day"],
            ["deposit", "A deposit", "Secures the booking"],
            ["full", "The full price", "Paid when they book"],
          ] as const).map(([k, label, sub]) => (
            <button
              key={k}
              onClick={() => setSettings({ ...settings, mode: k })}
              className={`rounded-xl border p-3 text-left ${settings.mode === k ? "border-[#D4FF3F] bg-[#D4FF3F]/10" : "border-[#2A2A2F]"}`}
            >
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-[#8B8B93]">{sub}</span>
            </button>
          ))}
        </div>
        {settings.mode === "deposit" ? (
          <label className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-[#A1A1AA]">Deposit</span>
            <span className="flex items-center rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3">
              €
              <input
                type="number"
                min={1}
                max={1000}
                step={1}
                value={settings.deposit_cents / 100}
                onChange={(e) => setSettings({ ...settings, deposit_cents: Math.round(Number(e.target.value || 0) * 100) })}
                className="min-h-[44px] w-24 bg-transparent px-2 outline-none"
                aria-label="Deposit in euro"
              />
            </span>
          </label>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#232328] pt-4">
          <p className="text-xs text-[#8B8B93]">
            {ready ? "Each payment has the card fee plus 0.25% + 35c taken off. The card fee is usually 1.5% + 25c on Irish and EU cards, a little more on business, premium and non-EU cards." : "Switches on once card payments are set up."}
          </p>
          <button onClick={save} disabled={!dirty || busy} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40">
            {busy ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
        </div>
      </section>

      {/* ---------------- totals */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ["Taken today", takenToday],
          ["Taken this month", takenMonth],
          ["Fees this month", feesMonth],
          ["You receive this month", keepMonth],
        ] as const).map(([k, v]) => (
          <div key={k} className={card}>
            <p className="text-xs uppercase tracking-wider text-[#8B8B93]">{k}</p>
            <p className="mt-1 text-2xl font-semibold">{eur(v)}</p>
          </div>
        ))}
      </section>

      <Statement businessId={businessId} />
      {refunding ? (
        <RefundDialog
          p={refunding}
          onClose={() => setRefunding(null)}
          onDone={() => {
            setRefunding(null);
            void load();
          }}
        />
      ) : null}

      {/* ---------------- list */}
      <section className={card}>
        <h2 className="font-semibold">Payments on calls</h2>
        <p className="mt-1 text-xs text-[#8B8B93]">Tap a payment to see every step, the fees and the Stripe reference.</p>
        {rows === null ? (
          <p className="mt-3 text-sm text-[#8B8B93]">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-[#8B8B93]">No payments yet. They show here as soon as a caller pays.</p>
        ) : (
          <ul className="mt-2 divide-y divide-[#232328]">
            {rows.map((r) => (
              <PaymentRow key={r.id} r={r} onRefund={() => setRefunding(r)} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function PaymentRow({ r, onRefund }: { r: Payment; onRefund: () => void }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<LedgerEvent[] | null>(null);
  const [label, cls] = STATUS[r.status] ?? [r.status, "text-[#A1A1AA] border-[#3F3F46]"];
  const left = r.amount_cents - r.refunded_cents;
  const canRefund = (r.status === "paid" || r.status === "partly_refunded") && left > 0 && !r.dispute_status;
  const paid = isPaid(r);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      const { data } = await supabase
        .from("payment_events")
        .select("id, payment_id, reference, event, amount_cents, stripe_object, actor, detail, created_at")
        .eq("payment_id", r.id)
        .order("id", { ascending: true });
      setEvents((data as LedgerEvent[]) ?? []);
    }
  }

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button onClick={toggle} aria-expanded={open} className="min-w-0 flex-1 basis-56 text-left">
          <span className="block font-medium">
            {r.caller_name || "Caller"}
            <span className="ml-2 text-xs font-normal text-[#8B8B93]">{r.reference}</span>
          </span>
          <span className="block text-sm text-[#8B8B93]">
            {r.description} · {r.kind === "deposit" ? "Deposit" : r.kind === "full" ? "Paid in full" : "Payment"} · {when(r.paid_at ?? r.created_at)}
            {r.card_last4 ? ` · card ending ${r.card_last4}` : ""}
            {r.status === "failed" && r.failure_reason ? ` · ${r.failure_reason}` : ""}
          </span>
        </button>
        <span className="text-right">
          <span className="block font-semibold">{eur(r.amount_cents)}</span>
          {paid ? <span className="block text-xs text-[#8B8B93]">you receive {eur(keeps(r))}</span> : null}
        </span>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
        {r.dispute_status ? (
          <span className="rounded-full border border-[#FF8A3D] px-2.5 py-0.5 text-xs font-semibold text-[#FF8A3D]">Disputed</span>
        ) : null}
        {r.caller_phone ? (
          <a href={`tel:${r.caller_phone}`} className="text-sm text-[#D4FF3F]">{prettyPhone(r.caller_phone)}</a>
        ) : null}
        {canRefund ? (
          <button onClick={onRefund} className="min-h-[36px] rounded-full border border-[#3F3F46] px-3 text-xs font-semibold">Refund</button>
        ) : null}
      </div>

      {open ? (
        <div className="mt-3 grid gap-4 rounded-xl border border-[#232328] bg-[#0A0A0B] p-4 sm:grid-cols-2">
          <div className="space-y-1.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B8B93]">Money</p>
            <Line k="Amount paid by caller" v={eur(r.amount_cents)} />
            {paid ? (
              <>
                <Line k={r.card_fee_exact === false ? "Card fee (estimate)" : "Card fee"} v={r.card_fee_cents == null ? "—" : `−${eur(r.card_fee_cents)}`} />
                <Line k="ANSR fee" v={ansrFee(r) == null ? "—" : `−${eur(ansrFee(r) ?? 0)}`} />
                {r.refunded_cents ? <Line k="Refunded to caller" v={`−${eur(r.refunded_cents)}`} /> : null}
                <Line k="You receive" v={eur(keeps(r))} strong />
              </>
            ) : null}
            <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-[#8B8B93]">References</p>
            <Line k="ANSR reference" v={r.reference ?? "—"} />
            {r.stripe_payment_intent ? <Line k="Stripe payment" v={r.stripe_payment_intent} mono /> : null}
            {r.card_last4 ? <Line k="Card" v={`${(r.card_brand ?? "card").toUpperCase()} ending ${r.card_last4}`} /> : null}
            {paid ? <Receipt r={r} /> : null}
          </div>
          <div className="text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8B8B93]">What happened</p>
            {events === null ? (
              <p className="mt-2 text-[#8B8B93]">Loading…</p>
            ) : (
              <ol className="mt-2 space-y-2">
                {events.map((e) => {
                  const line = eventLine(e);
                  if (!line) return null;
                  return (
                    <li key={e.id} className="border-l-2 border-[#2A2A2F] pl-3">
                      <span className="block">{line}</span>
                      <span className="block text-xs text-[#8B8B93]">{stamp(e.created_at)} · {actorLabel(e.actor)}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** Refund: whole or part, and the account password has to be typed again. */
function RefundDialog({ p, onClose, onDone }: { p: Payment; onClose: () => void; onDone: () => void }) {
  const left = p.amount_cents - p.refunded_cents;
  const [amount, setAmount] = useState((left / 100).toFixed(2));
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cents = Math.round(Number(amount.replace(",", ".")) * 100);
  const valid = Number.isFinite(cents) && cents >= 1 && cents <= left && password.length > 0;

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setErr("");
    try {
      await connect("refund", { id: p.id, amountCents: cents, password });
      toast.success(`${eur(cents)} refunded. It reaches their card in 5 to 10 days.`);
      onDone();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Refund didn't go through");
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Refund">
      <form onSubmit={go} className="w-full max-w-md space-y-4 rounded-2xl border border-[#2A2A2F] bg-[#121214] p-5 text-[#FAFAF9]">
        <div>
          <p className="text-lg font-semibold">Refund {p.caller_name || "caller"}</p>
          <p className="text-sm text-[#8B8B93]">
            {p.reference} · paid {eur(p.amount_cents)}
            {p.refunded_cents ? ` · ${eur(p.refunded_cents)} already refunded` : ""}
          </p>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="text-[#A1A1AA]">How much to give back (up to {eur(left)})</span>
          <span className="flex items-center rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3">
            €
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[44px] w-full bg-transparent px-2 outline-none"
              aria-label="Refund amount in euro"
            />
          </span>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-[#A1A1AA]">Your ANSR password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 outline-none"
          />
        </label>
        <p className="text-xs text-[#8B8B93]">
          The caller gets this back on the card they paid with. The fees on the payment aren't returned, so the refund comes out of your balance.
          Every refund is recorded with your name and the time.
        </p>
        {err ? <p className="text-sm text-[#FF8A3D]">{err}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-full border border-[#3F3F46] px-4 text-sm font-semibold">Cancel</button>
          <button type="submit" disabled={!valid || busy} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40">
            {busy ? "Refunding…" : Number.isFinite(cents) && cents > 0 ? `Refund ${eur(cents)}` : "Refund"}
          </button>
        </div>
      </form>
    </div>
  );
}

/** The caller's receipt: emailed by Stripe when they paid, viewable and re-sendable here. */
function Receipt({ r }: { r: Payment }) {
  const [email, setEmail] = useState(r.caller_email ?? "");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(r.receipt_sent_at ? r.caller_email : null);
  const [url, setUrl] = useState(r.receipt_url);

  async function send() {
    setBusy(true);
    try {
      const res = (await connect("send_receipt", { id: r.id, email })) as { sent: boolean; url: string | null; message?: string };
      if (res.url) setUrl(res.url);
      if (res.sent) {
        setSentTo(email.trim().toLowerCase());
        toast.success(`Receipt emailed to ${email.trim()}.`);
      } else if (res.url) {
        await navigator.clipboard?.writeText(res.url).catch(() => {});
        toast(res.message ?? "Already sent. Receipt link copied.");
      } else toast(res.message ?? "Already sent to that address.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't send the receipt");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 pt-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#8B8B93]">Caller's receipt</p>
      <p className="text-sm text-[#A1A1AA]">
        {sentTo ? `Emailed to ${sentTo}.` : "No receipt emailed yet."}
        {url ? (
          <>
            {" "}
            <a href={url} target="_blank" rel="noreferrer" className="text-[#D4FF3F]">View receipt</a>
            {" · "}
            <button
              type="button"
              className="text-[#D4FF3F]"
              onClick={() => navigator.clipboard?.writeText(url).then(() => toast.success("Receipt link copied."), () => toast.error("Couldn't copy"))}
            >
              Copy link
            </button>
          </>
        ) : null}
      </p>
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="caller@email.com"
          aria-label="Email the receipt to"
          className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-[#2A2A2F] bg-[#121214] px-3 text-sm outline-none"
        />
        <button
          type="button"
          onClick={send}
          disabled={busy || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim())}
          className="min-h-[40px] rounded-full border border-[#3F3F46] px-3 text-xs font-semibold disabled:opacity-40"
        >
          {busy ? "Sending…" : "Email receipt"}
        </button>
      </div>
    </div>
  );
}

function Line({ k, v, strong, mono }: { k: string; v: string; strong?: boolean; mono?: boolean }) {
  return (
    <p className={`flex justify-between gap-3 ${strong ? "border-t border-[#232328] pt-1.5 font-semibold" : ""}`}>
      <span className="text-[#8B8B93]">{k}</span>
      <span className={`text-right break-all ${mono ? "font-mono text-xs" : ""}`}>{v}</span>
    </p>
  );
}

/** Monthly statement: every payment with its fees and references, plus the full history. */
function Statement({ businessId }: { businessId: string }) {
  const months = lastMonths(13);
  const [ym, setYm] = useState(thisMonth());
  const [busy, setBusy] = useState(false);

  async function get(kind: "statement" | "history") {
    setBusy(true);
    try {
      const { from, to } = monthRange(ym);
      const { data: list, error } = await supabase
        .from("call_payments")
        .select(LEDGER_COLUMNS)
        .eq("business_id", businessId)
        .gte("created_at", from)
        .lt("created_at", to)
        .order("created_at", { ascending: true });
      if (error) throw error;
      const rows = (list as unknown as Payment[]) ?? [];
      if (kind === "statement") {
        if (!rows.length) return void toast("No payments that month.");
        saveCsv(`ANSR-payments-${ym}.csv`, businessStatementCsv(rows));
      } else {
        const { data: ev, error: e2 } = await supabase
          .from("payment_events")
          .select("id, payment_id, reference, event, amount_cents, stripe_object, actor, detail, created_at")
          .eq("business_id", businessId)
          .gte("created_at", from)
          .lt("created_at", to)
          .order("id", { ascending: true });
        if (e2) throw e2;
        if (!ev?.length) return void toast("Nothing happened that month.");
        saveCsv(`ANSR-payment-history-${ym}.csv`, eventsCsv(ev as LedgerEvent[], false));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't make the file");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${card} space-y-3`}>
      <div>
        <h2 className="font-semibold">Statements</h2>
        <p className="text-sm text-[#8B8B93]">
          Every payment with its fees, refunds and Stripe reference, ready for your accountant. The history file lists every step with the
          time and who did it.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={ym}
          onChange={(e) => setYm(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-sm"
          aria-label="Month"
        >
          {months.map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
        <button disabled={busy} onClick={() => get("statement")} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-4 text-sm font-semibold text-[#0A0A0B] disabled:opacity-50">
          Download statement
        </button>
        <button disabled={busy} onClick={() => get("history")} className="min-h-[44px] rounded-full border border-[#3F3F46] px-4 text-sm font-semibold disabled:opacity-50">
          Download full history
        </button>
      </div>
    </section>
  );
}

/** Stripe's own sign-up form, shown inside ANSR (embedded onboarding). */
function Onboarding({ onExit }: { onExit: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let gone = false;
    let el: HTMLElement | null = null;
    (async () => {
      try {
        const first = await connect("session");
        const { loadConnectAndInitialize } = await import("@stripe/connect-js");
        let used = false;
        const instance = loadConnectAndInitialize({
          publishableKey: first.publishableKey,
          // The first session is used straight away; later refreshes ask for a new one.
          fetchClientSecret: async () => {
            if (!used) {
              used = true;
              return first.clientSecret as string;
            }
            return ((await connect("session")) as { clientSecret: string }).clientSecret;
          },
          appearance: {
            variables: {
              colorPrimary: "#D4FF3F",
              colorBackground: "#121214",
              colorText: "#FAFAF9",
              colorSecondaryText: "#A1A1AA",
              colorBorder: "#2A2A2F",
              buttonPrimaryColorText: "#0A0A0B",
              fontFamily: "Inter, system-ui, sans-serif",
              borderRadius: "12px",
            },
          },
        });
        if (gone || !box.current) return;
        const onboarding = instance.create("account-onboarding");
        onboarding.setOnExit(onExit);
        el = onboarding;
        box.current.appendChild(onboarding);
      } catch (e) {
        if (!gone) setErr(e instanceof Error ? e.message : "Couldn't open the form");
      }
    })();
    return () => {
      gone = true;
      el?.remove();
    };
  }, [onExit]);
  return (
    <div className="rounded-xl border border-[#232328] bg-[#0A0A0B] p-3">
      {err ? <p className="text-sm text-[#FF8A3D]">{err}</p> : null}
      <div ref={box} />
    </div>
  );
}
