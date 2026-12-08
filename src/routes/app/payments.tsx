import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSessionUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { isElite } from "@/lib/ansr/account";
import { planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";
import { prettyPhone } from "@/lib/ansr/activity";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/app/payments")({
  component: Payments,
  validateSearch: (s: Record<string, unknown>): { setup?: boolean } => (s.setup === 1 || s.setup === "1" ? { setup: true } : {}),
});

type Status = { connected: boolean; chargesEnabled?: boolean; payoutsEnabled?: boolean; detailsSubmitted?: boolean; due?: number };
type Settings = { mode: "off" | "deposit" | "full"; deposit_cents: number };
type Payment = {
  id: string;
  caller_name: string | null;
  caller_phone: string | null;
  description: string;
  kind: string;
  amount_cents: number;
  refunded_cents: number;
  status: string;
  card_brand: string | null;
  card_last4: string | null;
  failure_reason: string | null;
  created_at: string;
  paid_at: string | null;
};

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
        .select("id, caller_name, caller_phone, description, kind, amount_cents, refunded_cents, status, card_brand, card_last4, failure_reason, created_at, paid_at")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (s) {
      setSettings(s as Settings);
      setSaved(s as Settings);
    }
    setRows((list as Payment[]) ?? []);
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

  async function refund(p: Payment) {
    const left = p.amount_cents - p.refunded_cents;
    if (!window.confirm(`Refund ${eur(left)} to ${p.caller_name || "this caller"}?`)) return;
    try {
      await connect("refund", { id: p.id });
      toast.success("Refunded. It reaches their card in 5 to 10 days.");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Refund didn't go through");
    }
  }

  const paidRows = (rows ?? []).filter((r) => r.status === "paid" || r.status === "partly_refunded" || r.status === "refunded");
  const net = (r: Payment) => r.amount_cents - r.refunded_cents;
  const today = new Date().toDateString();
  const month = new Date().getMonth();
  const takenToday = paidRows.filter((r) => r.paid_at && new Date(r.paid_at).toDateString() === today).reduce((n, r) => n + net(r), 0);
  const takenMonth = paidRows.filter((r) => r.paid_at && new Date(r.paid_at).getMonth() === month).reduce((n, r) => n + net(r), 0);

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
            {ready ? "Each payment has the card fee plus 0.25% + 30c taken off. The card fee is usually 1.5% + 25c on Irish and EU cards, a little more on business, premium and non-EU cards." : "Switches on once card payments are set up."}
          </p>
          <button onClick={save} disabled={!dirty || busy} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40">
            {busy ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
        </div>
      </section>

      {/* ---------------- totals + list */}
      <section className="grid grid-cols-2 gap-3">
        <div className={card}>
          <p className="text-xs uppercase tracking-wider text-[#8B8B93]">Taken today</p>
          <p className="mt-1 text-2xl font-semibold">{eur(takenToday)}</p>
        </div>
        <div className={card}>
          <p className="text-xs uppercase tracking-wider text-[#8B8B93]">This month</p>
          <p className="mt-1 text-2xl font-semibold">{eur(takenMonth)}</p>
        </div>
      </section>

      <section className={card}>
        <h2 className="font-semibold">Payments on calls</h2>
        {rows === null ? (
          <p className="mt-3 text-sm text-[#8B8B93]">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-sm text-[#8B8B93]">No payments yet. They show here as soon as a caller pays.</p>
        ) : (
          <ul className="mt-2 divide-y divide-[#232328]">
            {rows.map((r) => {
              const [label, cls] = STATUS[r.status] ?? [r.status, "text-[#A1A1AA] border-[#3F3F46]"];
              const canRefund = (r.status === "paid" || r.status === "partly_refunded") && net(r) > 0;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="block font-medium">
                      {r.caller_name || "Caller"}
                      {r.caller_phone ? (
                        <a href={`tel:${r.caller_phone}`} className="ml-2 text-sm font-normal text-[#D4FF3F]">{prettyPhone(r.caller_phone)}</a>
                      ) : null}
                    </span>
                    <span className="block text-sm text-[#8B8B93]">
                      {r.description} · {r.kind === "deposit" ? "Deposit" : r.kind === "full" ? "Paid in full" : "Payment"} · {when(r.paid_at ?? r.created_at)}
                      {r.card_last4 ? ` · card ending ${r.card_last4}` : ""}
                      {r.status === "failed" && r.failure_reason ? ` · ${r.failure_reason}` : ""}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold">{eur(r.amount_cents)}</span>
                    {r.refunded_cents ? <span className="block text-xs text-[#8B8B93]">{eur(r.refunded_cents)} refunded</span> : null}
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>
                  {canRefund ? (
                    <button onClick={() => refund(r)} className="min-h-[36px] rounded-full border border-[#3F3F46] px-3 text-xs font-semibold">Refund</button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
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
