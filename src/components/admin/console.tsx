import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PhoneAlerts } from "@/components/phone-alerts";
import { AdminSetupCalls, useSetupCalls } from "@/components/admin/setup-calls";
import { AdminBell, tabForKind, useAdminNotes } from "@/components/admin/admin-bell";
import { AdminDemoLine, useDemoLine } from "@/components/admin/demo-line";
import { AdminTradeVideos } from "@/components/admin/trade-videos";
import { supabase } from "@/lib/supabase";
import { setStaffView } from "@/lib/ansr/supabase-account";
import { TRADES } from "@/lib/ansr/trade-list";
import { listTickets, seenSince, unreadForStaff, watchSupport, type SupportTicket } from "@/lib/ansr/support";
import { StatusPill, SupportThread } from "@/components/support/thread";
import { prettyPhone } from "@/lib/ansr/activity";
import { isOnline, lastSeen, usePresence } from "@/lib/ansr/presence";
import { download, kbToRows, readableKb, slug, toCsv } from "@/lib/ansr/kb-export";
import {
  LEDGER_COLUMNS, actorLabel, adminLedgerCsv, eventLine, eventsCsv, isPaid, keeps, lastMonths, monthRange, saveCsv, stamp, thisMonth,
  type LedgerEvent, type LedgerPayment,
} from "@/lib/ansr/payment-ledger";

/**
 * ANSR master control, on live Supabase data. Staff only: every query here is
 * also checked by row-level security and the admin_* database functions.
 */

type Row = Record<string, any>;
type Data = {
  businesses: Row[];
  profiles: Row[];
  members: Row[];
  numbers: Row[];
  credit: Row[];
  tx: Row[];
  invoices: Row[];
  kbs: Row[];
  requests: Row[];
  overview: Row[];
  actions: Row[];
  settings: Row | null;
};
const EMPTY: Data = {
  businesses: [], profiles: [], members: [], numbers: [], credit: [], tx: [], invoices: [],
  kbs: [], requests: [], overview: [], actions: [], settings: null,
};

const PLAN_PRICE: Record<string, number> = { starter: 99, pro: 149, elite: 249 };
const tradeLabel = (id: string) => TRADES.find((t) => t.id === id)?.label ?? id;
const eur = (cents: number) => "€" + (cents / 100).toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const fmtNum = (e164: string) => prettyPhone(e164);

const TABS = [
  ["accounts", "Accounts"],
  ["setup", "Setup calls"],
  ["demo", "Ring our AI"],
  ["videos", "Trade videos"],
  ["support", "Support"],
  ["enquiries", "Enquiries"],
  ["numbers", "Numbers"],
  ["transactions", "Transactions"],
  ["payments", "Elite payments"],
  ["kb", "Knowledge bases"],
  ["training", "Training data"],
  ["activity", "Activity"],
] as const;
type Tab = (typeof TABS)[number][0];

const btn = "inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-semibold whitespace-nowrap disabled:opacity-50";
const btnLime = `${btn} bg-[#D4FF3F] text-[#0A0A0B] hover:bg-[#E6FF85]`;
const btnLine = `${btn} border border-[#3F3F46] text-[#FAFAF9] hover:border-[#71717A]`;
const input = "min-h-10 rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-sm text-[#FAFAF9] placeholder:text-[#6B6B73]";
const card = "rounded-2xl border border-[#232328] bg-[#121214]";

export function AdminConsole({ onLogout }: { onLogout?: () => void }) {
  const [data, setData] = useState<Data>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [isStaff, setIsStaff] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("accounts");
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [planF, setPlanF] = useState("all");
  const [busy, setBusy] = useState(false);
  // Who's online: refreshed every 30 seconds, separately from the rest of the data.
  const [presence, setPresence] = useState<Record<string, { at: string | null; page: string | null }>>({});
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) {
      setIsStaff(false);
      setLoading(false);
      return;
    }
    const { data: me } = await supabase.from("profiles").select("role").eq("id", sess.session.user.id).maybeSingle();
    if (me?.role !== "admin") {
      setIsStaff(false);
      setLoading(false);
      return;
    }
    setIsStaff(true);
    const pick = async (p: PromiseLike<{ data: any; error: any }>) => {
      const r = await p;
      return r.data ?? [];
    };
    const [businesses, profiles, members, numbers, credit, tx, invoices, kbs, requests, overview, actions, settings] = await Promise.all([
      pick(supabase.from("businesses").select("*").eq("internal", false).order("created_at", { ascending: false })),
      pick(supabase.from("profiles").select("*")),
      pick(supabase.from("business_members").select("*")),
      pick(supabase.from("phone_numbers").select("*").order("created_at", { ascending: false })),
      pick(supabase.from("credit_accounts").select("*")),
      pick(supabase.from("credit_transactions").select("*").order("created_at", { ascending: false }).limit(1000)),
      pick(supabase.from("invoices").select("*").order("created_at", { ascending: false }).limit(1000)),
      pick(supabase.from("knowledge_bases").select("*")),
      pick(supabase.from("number_requests").select("*").order("created_at", { ascending: false })),
      pick(supabase.from("business_overview").select("business_id, minutes_used, included_minutes_left, open_urgent")),
      pick(supabase.from("admin_actions").select("*").order("created_at", { ascending: false }).limit(200)),
      pick(supabase.from("admin_settings").select("*").limit(1)),
    ]);
    setData({ businesses, profiles, members, numbers, credit, tx, invoices, kbs, requests, overview, actions, settings: settings[0] ?? null });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  usePresence(isStaff === true);
  const setupCalls = useSetupCalls(isStaff === true);
  const demoLine = useDemoLine(isStaff === true);
  const adminNotes = useAdminNotes(isStaff === true);
  useEffect(() => {
    if (!isStaff) return;
    const poll = () => {
      void supabase
        .from("profiles")
        .select("id, last_seen_at, last_seen_page")
        .then(({ data: rows }) => {
          const m: Record<string, { at: string | null; page: string | null }> = {};
          for (const r of rows ?? []) m[r.id] = { at: r.last_seen_at, page: r.last_seen_page };
          setPresence(m);
          setNow(Date.now());
        });
    };
    poll();
    const t = setInterval(poll, 30_000);
    return () => clearInterval(t);
  }, [isStaff]);
  const seenOf = (uid: string | undefined) => (uid ? presence[uid] : undefined);

  const ownerOf = useCallback(
    (bid: string) => {
      const m = data.members.find((x) => x.business_id === bid && x.role === "owner") ?? data.members.find((x) => x.business_id === bid);
      return data.profiles.find((p) => p.id === m?.user_id) ?? null;
    },
    [data],
  );
  const nameOf = (bid: string) => data.businesses.find((b) => b.id === bid)?.name ?? "—";

  async function rpc(fn: string, args: Record<string, unknown>, ok: string) {
    setBusy(true);
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return false;
    }
    toast.success(ok);
    await load();
    return true;
  }
  async function numbersFn(body: Record<string, unknown>, ok: string) {
    setBusy(true);
    const { data: res, error } = await supabase.functions.invoke("twilio-numbers", { body });
    setBusy(false);
    let msg = res?.error as string | undefined;
    if (error) {
      try {
        msg = (await (error as any).context?.json?.())?.error ?? error.message;
      } catch {
        msg = error.message;
      }
    }
    if (msg) {
      toast.error(msg);
      await load();
      return null;
    }
    toast.success(ok + (res?.e164 ? `: ${fmtNum(res.e164)}` : ""));
    await load();
    return res;
  }

  const kpis = useMemo(() => {
    const paying = data.businesses.filter((b) => b.plan === "starter" || b.plan === "pro" || b.plan === "elite");
    return [
      ["Accounts", String(data.businesses.length), `${data.profiles.length} logins`],
      ["On free trial", String(data.businesses.filter((b) => b.plan === "trial").length), "24 hours or 60 minutes"],
      ["Paying", String(paying.length), `${paying.filter((b) => b.plan === "elite").length} Elite · ${paying.filter((b) => b.plan === "pro").length} Pro · ${paying.filter((b) => b.plan === "starter").length} Starter`],
      ["Monthly plans", eur(paying.reduce((n, b) => n + (PLAN_PRICE[b.plan] ?? 0) * 100, 0)), "incl. VAT"],
      ["Credit held", eur(data.credit.reduce((n, c) => n + (c.balance_cents ?? 0), 0)), "unused prepaid credit"],
      ["Waiting for a number", String(data.requests.filter((r) => r.status === "pending" || r.status === "failed" || r.status === "held").length), "accounts"],
    ] as const;
  }, [data]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.businesses.filter((b) => {
      if (planF !== "all" && b.plan !== planF && b.status !== planF) return false;
      if (!term) return true;
      const o = ownerOf(b.id);
      const nums = data.numbers.filter((n) => n.business_id === b.id).map((n) => n.e164).join(" ");
      return [b.name, tradeLabel(b.trade), o?.email, o?.full_name, o?.mobile, b.business_phone, nums].join(" ").toLowerCase().includes(term);
    });
  }, [data, q, planF, ownerOf]);

  function kbFor(bid: string) {
    const b = data.businesses.find((x) => x.id === bid);
    const kb = data.kbs.find((k) => k.business_id === bid);
    return readableKb(kb?.trade ?? b?.trade ?? "salon", kb?.data);
  }
  function downloadKb(bid: string, kind: "json" | "csv") {
    const b = data.businesses.find((x) => x.id === bid);
    if (!b) return;
    const kb = kbFor(bid);
    const name = `ansr-kb-${slug(b.name)}`;
    if (kind === "json") download(`${name}.json`, JSON.stringify({ business_name: b.name, business_id: b.id, ...kb }, null, 2), "application/json");
    else download(`${name}.csv`, toCsv([["Section", "Field", "Value"], ...kbToRows(kb)]), "text/csv");
  }
  function downloadAllKbs(kind: "json" | "csv") {
    const stamp = new Date().toISOString().slice(0, 10);
    if (kind === "json") {
      const all = data.businesses.map((b) => ({ business_name: b.name, business_id: b.id, owner_email: ownerOf(b.id)?.email ?? "", ...kbFor(b.id) }));
      download(`ansr-knowledge-bases-${stamp}.json`, JSON.stringify(all, null, 2), "application/json");
    } else {
      const rowsAll: string[][] = [["Business", "Owner email", "Section", "Field", "Value"]];
      for (const b of data.businesses) for (const r of kbToRows(kbFor(b.id))) rowsAll.push([b.name, ownerOf(b.id)?.email ?? "", ...r]);
      download(`ansr-knowledge-bases-${stamp}.csv`, toCsv(rowsAll), "text/csv");
    }
  }
  function downloadAccounts() {
    const stamp = new Date().toISOString().slice(0, 10);
    const out: (string | number)[][] = [["Business", "Trade", "Plan", "Status", "Owner", "Email", "Mobile", "Business phone", "ANSR number", "Credit €", "Minutes used", "Signed up", "Trial ends"]];
    for (const b of data.businesses) {
      const o = ownerOf(b.id);
      const num = data.numbers.find((n) => n.business_id === b.id && n.active);
      const cr = data.credit.find((c) => c.business_id === b.id);
      const ov = data.overview.find((x) => x.business_id === b.id);
      out.push([b.name, tradeLabel(b.trade), b.plan, b.status, o?.full_name ?? "", o?.email ?? "", o?.mobile ?? "", b.business_phone ?? "", num ? fmtNum(num.e164) : "", ((cr?.balance_cents ?? 0) / 100).toFixed(2), ov?.minutes_used ?? 0, b.created_at, b.trial_ends_at ?? ""]);
    }
    download(`ansr-accounts-${stamp}.csv`, toCsv(out), "text/csv");
  }
  function downloadTransactions() {
    const stamp = new Date().toISOString().slice(0, 10);
    const out: (string | number)[][] = [["When", "Business", "Type", "Amount €", "Minutes", "Status", "Stripe payment", "Note"]];
    for (const t of data.tx) out.push([t.created_at, nameOf(t.business_id), t.kind, (t.amount_cents / 100).toFixed(2), t.minutes ?? "", t.status, t.stripe_payment_intent_id ?? "", t.note ?? ""]);
    download(`ansr-transactions-${stamp}.csv`, toCsv(out), "text/csv");
  }

  if (isStaff === false) {
    return (
      <Shell tab={tab} setTab={setTab} onLogout={onLogout}>
        <div className={`${card} p-6`}>
          <h1 className="text-2xl font-semibold">Log in with your ANSR staff account</h1>
          <p className="mt-2 text-[#A1A1AA]">
            The master controls read live accounts from the database, so they need a staff login (for example
            <b className="text-[#FAFAF9]"> admin</b>). Demo accounts can still see the{" "}
            <a href="/admin/design" className="text-[#D4FF3F]">design preview</a>.
          </p>
          <a href="/login" className={`${btnLime} mt-4`}>Log in</a>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      tab={tab}
      setTab={setTab}
      onLogout={onLogout}
      badges={{ setup: setupCalls.waiting, demo: tab === "demo" ? 0 : demoLine.fresh }}
      bell={
        <AdminBell
          {...adminNotes}
          onPick={(n) => {
            const t = tabForKind(n.kind) as Tab;
            setTab(t);
            if (t === "accounts" && n.business_id) setOpen(n.business_id);
          }}
        />
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.03em] sm:text-[34px]">Master control</h1>
          <p className="mt-0.5 text-xs text-[#8B8B93] sm:text-sm">Live from the database{loading ? " · loading…" : ""} · every change is logged</p>
        </div>
        <div className="flex flex-none items-center gap-2">
          <PhoneAlerts onMessage="Phone alerts on. You'll get trials, payments, top-ups, enquiries, support messages and problems here." />
          <button
            className="inline-flex min-h-9 flex-none items-center rounded-full border border-[#3F3F46] px-3.5 text-[13px] font-semibold disabled:opacity-50"
            onClick={() => void load()}
            disabled={loading}
          >
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      <LiveCalls />

      <OnlineNow data={data} presence={presence} now={now} />

      <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-6">
        {kpis.map(([label, value, sub]) => (
          <div key={label} className={`${card} min-w-0 p-3 sm:p-4`}>
            <p className="truncate text-[11px] text-[#A1A1AA] sm:text-xs">{label}</p>
            <p className="mt-1 truncate text-lg font-semibold tracking-[-0.02em] sm:text-2xl">{value}</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#8B8B93] sm:text-xs">{sub}</p>
          </div>
        ))}
      </div>

      {tab === "accounts" ? (
        <section className={`${card} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${input} min-w-0 flex-1 basis-56`} placeholder="Search business, owner, email, phone or ANSR number" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className={input} value={planF} onChange={(e) => setPlanF(e.target.value)} aria-label="Filter">
              <option value="all">All accounts</option>
              <option value="trial">Free trial</option>
              <option value="starter">Starter</option>
              <option value="pro">Pro</option>
              <option value="elite">Elite</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button className={btnLine} onClick={downloadAccounts}>Download CSV</button>
          </div>
          {rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#8B8B93]">{loading ? "Loading accounts…" : "No accounts yet. New sign-ups appear here straight away."}</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#1F1F23]">
              {rows.map((b) => (
                <AccountRow
                  key={b.id}
                  b={b}
                  owner={ownerOf(b.id)}
                  seen={seenOf(ownerOf(b.id)?.id)}
                  now={now}
                  data={data}
                  open={open === b.id}
                  busy={busy}
                  onToggle={() => setOpen(open === b.id ? null : b.id)}
                  rpc={rpc}
                  numbersFn={numbersFn}
                  downloadKb={downloadKb}
                  kb={kbFor(b.id)}
                />
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === "numbers" ? (
        <div className="space-y-4">
          <section className={`${card} p-5`}>
            <h2 className="text-lg font-semibold">Twilio numbers (041 Drogheda)</h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Accounts that become paid (Starter, Pro or Elite) without a number are queued here. With automatic on, an 041 Drogheda
              number is bought in Twilio and attached as soon as an account is upgraded (registered to FUTURECHAT's Drogheda address). You can also attach one by hand
              on any account.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Toggle
                on={!!data.settings?.auto_assign_numbers}
                label="Attach numbers automatically"
                onChange={(v) => rpc("admin_update_settings", { p_auto_assign: v, p_default_area: "041" }, v ? "Automatic numbers on" : "Automatic numbers off")}
              />
              <button className={btnLime} disabled={busy} onClick={() => numbersFn({ action: "process_pending" }, "Processed the waiting accounts")}>
                Buy numbers for everyone waiting
              </button>
            </div>
          </section>
          <NumberStock busy={busy} numbersFn={numbersFn} />
          <section className={`${card} p-5`}>
            <h3 className="font-semibold">Waiting for a number</h3>
            <Table
              head={["Business", "Plan", "Status", "Since", "Error", ""]}
              rows={data.requests
                .filter((r) => r.status !== "assigned" && r.status !== "cancelled")
                .map((r) => {
                  const b = data.businesses.find((x) => x.id === r.business_id);
                  return [
                    b?.name ?? "—",
                    b?.plan ?? "—",
                    r.status,
                    when(r.created_at),
                    r.error ?? "",
                    r.status === "held" ? (
                      <button key="grant" className={btnLine} disabled={busy} onClick={() => confirm(`Give ${b?.name ?? "this account"} a free trial anyway?`) && rpc("admin_grant_trial", { p_business: r.business_id, p_hours: 24 }, "Free trial given: 24 hours")}>Give free trial</button>
                    ) : (
                      <button key="buy" className={btnLine} disabled={busy} onClick={() => numbersFn({ action: "buy", business_id: r.business_id }, "Number attached")}>Buy & attach</button>
                    ),
                  ];
                })}
              empty="Nobody is waiting."
            />
          </section>
          <section className={`${card} p-5`}>
            <h3 className="font-semibold">All numbers</h3>
            <Table
              head={["Number", "Business", "Twilio SID", "Active", "Added", ""]}
              rows={data.numbers.map((n) => [
                fmtNum(n.e164),
                nameOf(n.business_id),
                n.twilio_sid ?? "—",
                n.active ? "Yes" : "Released",
                when(n.created_at),
                n.active ? (
                  <button key="rel" className={btnLine} disabled={busy} onClick={() => confirm(`Release ${fmtNum(n.e164)} from ${nameOf(n.business_id)}?`) && rpc("admin_release_number", { p_number: n.id }, "Number released")}>Release</button>
                ) : "",
              ])}
              empty="No numbers attached yet."
            />
          </section>
        </div>
      ) : null}

      {tab === "transactions" ? (
        <div className="space-y-4">
          <section className={`${card} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Prepaid credit</h2>
              <button className={btnLine} onClick={downloadTransactions}>Download CSV</button>
            </div>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Top-ups {eur(data.tx.filter((t) => t.kind === "topup" || t.kind === "auto_topup").reduce((n, t) => n + t.amount_cents, 0))} ·
              used on calls {eur(-data.tx.filter((t) => t.kind === "usage").reduce((n, t) => n + t.amount_cents, 0))} ·
              bonuses {eur(data.tx.filter((t) => t.kind === "bonus").reduce((n, t) => n + t.amount_cents, 0))}
            </p>
            <Table
              head={["When", "Business", "Type", "Amount", "Minutes", "Status", "Note"]}
              rows={data.tx.map((t) => [when(t.created_at), nameOf(t.business_id), t.kind.replace("_", " "), eur(t.amount_cents), t.minutes ?? "", t.status, t.note ?? t.stripe_payment_intent_id ?? ""])}
              empty="No transactions yet."
            />
          </section>
          <section className={`${card} p-5`}>
            <h2 className="text-lg font-semibold">Invoices</h2>
            <Table
              head={["Number", "Business", "Period", "Plan", "Total", "Status", "Paid"]}
              rows={data.invoices.map((i) => [i.number ?? "—", nameOf(i.business_id), `${i.period_start} – ${i.period_end}`, i.plan, eur(i.total_cents), i.status, when(i.paid_at)])}
              empty="No invoices yet. They appear here once card payments are connected."
            />
          </section>
        </div>
      ) : null}

      {tab === "kb" ? (
        <section className={`${card} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Every knowledge base</h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">Saved answers from every account, labelled field by field.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={btnLime} onClick={() => downloadAllKbs("json")}>Download all (JSON)</button>
              <button className={btnLine} onClick={() => downloadAllKbs("csv")}>Download all (CSV)</button>
            </div>
          </div>
          <Table
            head={["Business", "Trade", "Prices", "Answers", "Website", "Last saved", ""]}
            rows={data.businesses.map((b) => {
              const kb = kbFor(b.id);
              const raw = data.kbs.find((k) => k.business_id === b.id);
              return [
                b.name,
                kb.trade_label,
                kb.filled.prices,
                kb.filled.answers,
                kb.website.url || "—",
                when(raw?.updated_at),
                <span key="dl" className="flex gap-2">
                  <button className={btnLine} onClick={() => downloadKb(b.id, "json")}>JSON</button>
                  <button className={btnLine} onClick={() => downloadKb(b.id, "csv")}>CSV</button>
                </span>,
              ];
            })}
            empty="No knowledge bases yet."
          />
        </section>
      ) : null}

      {tab === "training" ? <TrainingData /> : null}
      {tab === "payments" ? <AdminPayments nameOf={nameOf} /> : null}

      {tab === "setup" ? (
        <AdminSetupCalls rows={setupCalls.rows} reload={setupCalls.reload} businesses={data.businesses} members={data.members} profiles={data.profiles} />
      ) : null}
      {tab === "videos" ? <AdminTradeVideos /> : null}
      {tab === "demo" ? (
        <AdminDemoLine
          calls={demoLine.calls}
          markSeen={demoLine.markSeen}
          setupCalls={setupCalls.rows}
          businesses={data.businesses}
          members={data.members}
          profiles={data.profiles}
        />
      ) : null}
            {tab === "support" ? <AdminSupport nameOf={nameOf} ownerOf={ownerOf} /> : null}
      {tab === "enquiries" ? <AdminEnquiries /> : null}

      {tab === "activity" ? (
        <section className={`${card} p-5`}>
          <h2 className="text-lg font-semibold">Admin activity</h2>
          <Table
            head={["When", "Who", "Business", "Action", "Details"]}
            rows={data.actions.map((a) => [
              when(a.created_at),
              data.profiles.find((p) => p.id === a.admin_id)?.email ?? (a.admin_id ? "staff" : "system"),
              a.business_id ? nameOf(a.business_id) : "—",
              a.action.replace(/_/g, " "),
              JSON.stringify(a.details),
            ])}
            empty="Nothing yet."
          />
        </section>
      ) : null}
    </Shell>
  );
}

function AccountRow({
  b, owner, seen, now, data, open, busy, onToggle, rpc, numbersFn, downloadKb, kb,
}: {
  b: Row;
  owner: Row | null;
  seen?: { at: string | null; page: string | null };
  now: number;
  data: Data;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  rpc: (fn: string, args: Record<string, unknown>, ok: string) => Promise<boolean>;
  numbersFn: (body: Record<string, unknown>, ok: string) => Promise<unknown>;
  downloadKb: (bid: string, kind: "json" | "csv") => void;
  kb: ReturnType<typeof readableKb>;
}) {
  const [num, setNum] = useState("");
  const [amt, setAmt] = useState("");
  const [note, setNote] = useState("");
  const nums = data.numbers.filter((n) => n.business_id === b.id && n.active);
  const credit = data.credit.find((c) => c.business_id === b.id);
  const ov = data.overview.find((x) => x.business_id === b.id);
  const req = data.requests.find((r) => r.business_id === b.id);
  const planPill = b.plan === "elite" ? "border-2 border-[#D4FF3F] text-[#D4FF3F]" : b.plan === "pro" ? "bg-[#D4FF3F] text-[#0A0A0B]" : b.plan === "starter" ? "bg-[#FAFAF9] text-[#0A0A0B]" : "border border-[#3F3F46] text-[#D4D4D8]";
  const statusColor = b.status === "live" ? "text-[#D4FF3F]" : b.status === "paused" || b.status === "cancelled" ? "text-[#FF8A3D]" : "text-[#A1A1AA]";

  return (
    <li className="py-3">
      <button onClick={onToggle} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-left">
        <span className="min-w-0 flex-1 basis-56">
          <span className="block font-semibold">{b.name}</span>
          <span className="block text-sm text-[#8B8B93]">
            {tradeLabel(b.trade)} · {owner?.email ?? "no owner"}
          </span>
          {owner ? (
            isOnline(seen?.at, now) ? (
              <span className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#D4FF3F]">
                <span className="size-2 rounded-full bg-[#4ADE80] shadow-[0_0_0_3px_rgba(74,222,128,.2)]" aria-hidden="true" />
                Online now{seen?.page ? ` · ${seen.page}` : ""}
              </span>
            ) : (
              <span className="mt-0.5 block text-xs text-[#6B6B73]">Last seen: {lastSeen(seen?.at, now)}</span>
            )
          ) : null}
        </span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${planPill}`}>{b.plan === "trial" ? "Trial" : b.plan === "elite" ? "Elite" : b.plan === "pro" ? "Pro" : "Starter"}</span>
        <span className={`text-sm ${statusColor}`}>{b.status.replace("_", " ")}</span>
        <span className="text-sm text-[#D4D4D8]">{nums[0] ? fmtNum(nums[0].e164) : req ? "number " + req.status : "no number"}</span>
        <span className="text-sm text-[#A1A1AA]">{eur(credit?.balance_cents ?? 0)}</span>
        <span className="text-sm font-semibold text-[#D4FF3F]">{open ? "Close" : "Manage"}</span>
      </button>

      {open ? (
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-[#232328] bg-[#0A0A0B] p-4 lg:grid-cols-3">
          <Panel title="Account">
            <Info k="Owner" v={owner?.full_name ?? "—"} />
            <Info k="Email" v={owner?.email ?? "—"} />
            <Info k="Mobile" v={owner?.mobile ?? "—"} />
            <Info k="Business phone" v={b.business_phone ?? "—"} />
            <Info k="Website" v={b.website ?? "—"} />
            <Info k="Signed up" v={when(b.created_at)} />
            {b.plan === "trial" ? <Info k="Trial ends" v={when(b.trial_ends_at)} /> : null}
            {b.plan === "trial" && b.trial_blocked ? (
              <p className="mt-1 rounded-lg border border-[#FF8A3D]/40 bg-[#FF8A3D]/10 px-2.5 py-1.5 text-xs text-[#FFC49B]">
                🛑 Repeat free trial blocked{b.trial_blocked_reason ? `: ${b.trial_blocked_reason}` : ""}
              </p>
            ) : null}
            {b.plan === "trial" ? (
              <button
                className={`${btnLine} mt-2`}
                disabled={busy}
                onClick={() =>
                  confirm(`Give ${b.name} a fresh 24-hour free trial? Their number is set up too.`) &&
                  rpc("admin_grant_trial", { p_business: b.id, p_hours: 24 }, "Free trial given: 24 hours")
                }
              >
                Give free trial (24 h)
              </button>
            ) : null}
            <Info k="Minutes this period" v={String(ov?.minutes_used ?? 0)} />
            <Info k="Urgent open" v={String(ov?.open_urgent ?? 0)} />
            <button className={`${btnLime} mt-2`} onClick={() => void setStaffView(b.id)}>
              Open their dashboard
            </button>
            {owner ? (
              <button
                className={`${btnLine} mt-2`}
                disabled={busy}
                onClick={() =>
                  confirm(owner.role === "admin" ? `Remove staff access from ${owner.email}?` : `Give ${owner.email} full ANSR staff access?`) &&
                  rpc("admin_set_role", { p_user: owner.id, p_role: owner.role === "admin" ? "customer" : "admin" }, "Access updated")
                }
              >
                {owner.role === "admin" ? "Remove staff access" : "Make staff (admin)"}
              </button>
            ) : null}
          </Panel>

          <Panel title="Plan & status">
            <Chips
              label="Plan"
              value={b.plan}
              options={[["trial", "Trial"], ["starter", "Starter €99"], ["pro", "Pro €149"], ["elite", "Elite €249"]]}
              onPick={async (p) => {
                const ok = await rpc("admin_set_plan", { p_business: b.id, p_plan: p }, "Plan changed");
                if (ok && p !== "trial" && data.settings?.auto_assign_numbers && !nums.length) {
                  await numbersFn({ action: "buy", business_id: b.id }, "Number attached");
                }
              }}
              busy={busy}
            />
            <Chips
              label="Status"
              value={b.status}
              options={[["setting_up", "Setting up"], ["live", "Live"], ["paused", "Paused"], ["cancelled", "Cancelled"]]}
              onPick={(s) => rpc("admin_set_status", { p_business: b.id, p_status: s }, "Status changed")}
              busy={busy}
            />
            {b.plan === "trial" ? (
              <div className="flex flex-wrap gap-2">
                <button className={btnLine} disabled={busy} onClick={() => rpc("admin_extend_trial", { p_business: b.id, p_hours: 24 }, "Trial extended by 24 hours")}>+24 hours</button>
                <button className={btnLine} disabled={busy} onClick={() => rpc("admin_extend_trial", { p_business: b.id, p_hours: 168 }, "Trial extended by 7 days")}>+7 days</button>
              </div>
            ) : null}
            <p className="mt-2 text-xs text-[#8B8B93]">Credit {eur(credit?.balance_cents ?? 0)} · auto top-up {credit?.auto_topup ? `on, €${(credit.topup_pack_cents / 100).toFixed(0)}` : "off"}</p>
            <div className="flex flex-wrap gap-2">
              <input className={`${input} w-24`} inputMode="decimal" placeholder="€ +/-" value={amt} onChange={(e) => setAmt(e.target.value)} aria-label="Credit amount in euro" />
              <input className={`${input} min-w-0 flex-1`} placeholder="Reason" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Reason" />
              <button
                className={btnLine}
                disabled={busy || !Number(amt)}
                onClick={async () => {
                  const ok = await rpc("admin_adjust_credit", { p_business: b.id, p_cents: Math.round(Number(amt) * 100), p_note: note }, "Credit adjusted");
                  if (ok) {
                    setAmt("");
                    setNote("");
                  }
                }}
              >
                Adjust credit
              </button>
            </div>
          </Panel>

          <Panel title="ANSR number & knowledge base">
            {nums.length ? (
              nums.map((n) => (
                <div key={n.id} className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{fmtNum(n.e164)}</span>
                  <button className={btnLine} disabled={busy} onClick={() => confirm(`Release ${fmtNum(n.e164)}?`) && rpc("admin_release_number", { p_number: n.id }, "Number released")}>Release</button>
                </div>
              ))
            ) : (
              <p className="text-sm text-[#A1A1AA]">No number yet{req ? ` (request ${req.status}${req.error ? `: ${req.error}` : ""})` : ""}.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <input className={`${input} min-w-0 flex-1`} placeholder="041 XXX XXXX" value={num} onChange={(e) => setNum(e.target.value)} aria-label="ANSR number" />
              <button className={btnLine} disabled={busy || !num.trim()} onClick={async () => (await numbersFn({ action: "attach", business_id: b.id, number: num }, "Number attached")) && setNum("")}>
                Attach from Twilio
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={btnLime} disabled={busy} onClick={() => numbersFn({ action: "buy", business_id: b.id }, "Number bought and attached")}>Buy new 041 number</button>
              <button
                className={btnLine}
                disabled={busy || !num.trim()}
                title="Record the number without checking Twilio"
                onClick={async () => (await rpc("admin_attach_number", { p_business: b.id, p_e164: num, p_twilio_sid: null, p_area_code: "041" }, "Number recorded")) && setNum("")}
              >
                Record only
              </button>
            </div>
            <div className="mt-2 border-t border-[#1F1F23] pt-3">
              <p className="text-sm">
                Knowledge base: prices {kb.filled.prices}, answers {kb.filled.answers}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className={btnLine} onClick={() => downloadKb(b.id, "json")}>Download JSON</button>
                <button className={btnLine} onClick={() => downloadKb(b.id, "csv")}>Download CSV</button>
              </div>
            </div>
          </Panel>
        </div>
      ) : null}
    </li>
  );
}

function Shell({
  children,
  tab,
  setTab,
  onLogout,
  badges,
  bell,
}: {
  children: ReactNode;
  tab: Tab;
  setTab: (t: Tab) => void;
  onLogout?: () => void;
  badges?: Partial<Record<Tab, number>>;
  bell?: ReactNode;
}) {
  return (
    <div className="ansr-site min-h-screen bg-[#0A0A0B] text-[#FAFAF9]" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
      <header className="border-b border-[#1F1F23]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 px-4 py-3 sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img src="/brand/ansr-logo-white.png" alt="ANSR" className="h-6 w-auto sm:h-7" />
              <span className="rounded-full bg-[#FF8A3D] px-2 py-0.5 text-[11px] font-semibold text-[#0A0A0B]">Admin</span>
            </div>
            <div className="flex items-center gap-4 text-[13px] text-[#A1A1AA]">
              <span className="hidden items-center gap-4 sm:flex">
                <a href="/admin/templates" className="no-underline hover:text-[#FAFAF9]">Trade templates</a>
                <a href="/admin/preview" className="no-underline hover:text-[#FAFAF9]">Dashboard previews</a>
                <a href="/admin/design" className="no-underline hover:text-[#FAFAF9]">Design view</a>
              </span>
              {bell}
              {onLogout ? (
                <button onClick={onLogout} className="hover:text-[#FAFAF9]">Log out</button>
              ) : null}
            </div>
          </div>
          <nav className="flex flex-wrap gap-1.5" aria-label="Admin">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                aria-current={tab === k ? "page" : undefined}
                className={
                  tab === k
                    ? "rounded-full border border-[#D4FF3F] bg-[#D4FF3F] px-3 py-1.5 text-[13px] font-semibold text-[#0A0A0B]"
                    : "rounded-full border border-[#2A2A2F] px-3 py-1.5 text-[13px] text-[#C4C4CC] hover:border-[#3F3F46] hover:text-[#FAFAF9]"
                }
              >
                {label}
                {badges?.[k] ? (
                  <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold ${tab === k ? "bg-[#0A0A0B] text-[#D4FF3F]" : "bg-[#FF5A5A] text-white"}`}>
                    {badges[k]}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#8B8B93] sm:hidden">
            <a href="/admin/templates" className="no-underline hover:text-[#FAFAF9]">Trade templates</a>
            <span aria-hidden="true">·</span>
            <a href="/admin/preview" className="no-underline hover:text-[#FAFAF9]">Dashboard previews</a>
            <span aria-hidden="true">·</span>
            <a href="/admin/design" className="no-underline hover:text-[#FAFAF9]">Design view</a>
          </p>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-5 sm:gap-5 sm:px-7 sm:py-6">{children}</main>
    </div>
  );
}

/** Numbers bought ahead of time, so a new free trial gets one the moment it signs up. */
function NumberStock({ busy, numbersFn }: { busy: boolean; numbersFn: (b: Record<string, unknown>, ok: string) => Promise<any> }) {
  const [stock, setStock] = useState<{ e164: string; bought_at: string }[] | null>(null);
  const [count, setCount] = useState(5);
  const load = useCallback(async () => {
    const { data } = await supabase.from("number_stock").select("e164, bought_at").order("bought_at");
    setStock((data as { e164: string; bought_at: string }[]) ?? []);
  }, []);
  useEffect(() => void load(), [load]);
  async function buy() {
    const n = Math.max(1, Math.min(50, Math.floor(count)));
    const usd = (n * 1.8).toFixed(2);
    if (!confirm(`Buy ${n} new 041 number${n === 1 ? "" : "s"} for stock?\n\nTwilio charges $1.80 a month each: $${usd} a month in total, with the first month taken from your Twilio balance now.`)) return;
    const res = await numbersFn({ action: "stock", count: n }, `Bought numbers for stock`);
    if (res?.note) toast.message(`Bought ${res.bought} of ${res.requested}. ${res.note}`);
    await load();
  }
  return (
    <section className={`${card} p-5`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">Ready numbers in stock</h3>
        <span className="text-2xl font-semibold text-[#D4FF3F]">{stock ? stock.length : "…"}</span>
      </div>
      <p className="mt-1 text-sm text-[#A1A1AA]">
        Bought ahead of time and waiting. A new free trial takes the oldest one instantly, before ANSR buys a new one. Each costs
        $1.80 a month in Twilio while it waits. Callers to a number in stock hear "this number is not in service".
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="number"
          min={1}
          max={50}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          aria-label="How many numbers to buy"
          className="h-10 w-20 rounded-full border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-sm text-[#FAFAF9]"
        />
        <button className={btnLime} disabled={busy} onClick={() => void buy()}>
          Buy for stock
        </button>
        <span className="text-xs text-[#8B8B93]">${(Math.max(1, Math.min(50, Math.floor(count || 1))) * 1.8).toFixed(2)} a month</span>
      </div>
      {stock?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {stock.map((n) => (
            <span key={n.e164} className="rounded-full border border-[#2A2A2F] px-2.5 py-1 text-xs text-[#D4D4D8]">{fmtNum(n.e164)}</span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-xs font-semibold tracking-[0.08em] text-[#8B8B93] uppercase">{title}</p>
      {children}
    </div>
  );
}
function Info({ k, v }: { k: string; v: string }) {
  return (
    <p className="flex min-w-0 justify-between gap-3 text-sm">
      <span className="shrink-0 text-[#8B8B93]">{k}</span>
      <span className="min-w-0 text-right [overflow-wrap:anywhere]">{v}</span>
    </p>
  );
}
function Chips({ label, value, options, onPick, busy }: { label: string; value: string; options: [string, string][]; onPick: (v: string) => void; busy: boolean }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([k, l]) => (
        <button
          key={k}
          disabled={busy}
          aria-pressed={value === k}
          onClick={() => value !== k && onPick(k)}
          className={value === k ? `${btn} min-h-9 bg-[#D4FF3F] px-3 text-[#0A0A0B]` : `${btn} min-h-9 border border-[#2A2A2F] px-3 font-normal text-[#A1A1AA]`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex items-center gap-3 text-sm font-semibold">
      <span className={`flex h-7 w-12 items-center rounded-full p-[3px] ${on ? "justify-end bg-[#D4FF3F]" : "justify-start border border-[#3F3F46] bg-[#1C1C20]"}`}>
        <span className={`size-5 rounded-full ${on ? "bg-[#0A0A0B]" : "bg-[#71717A]"}`} />
      </span>
      {label}
    </button>
  );
}
function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-[#8B8B93]">{empty}</p>;
  return (
    <>
      {/* Phones: one card per row, label beside each value, so nothing scrolls sideways. */}
      <ul className="mt-3 flex flex-col gap-2 md:hidden">
        {rows.map((r, i) =>
          r.length === 1 && head.length > 1 ? (
            <li key={i} className="min-w-0 rounded-xl bg-[#0E0E10] px-3 py-3 text-sm [overflow-wrap:anywhere]">{r[0]}</li>
          ) : (
            <li key={i} className="min-w-0 rounded-xl border border-[#1F1F23] bg-[#0E0E10] px-3 py-2.5 text-sm">
              {r.map((c, j) => (
                <div key={j} className="flex min-w-0 items-start justify-between gap-3 py-1">
                  <span className="shrink-0 text-xs tracking-[0.06em] text-[#8B8B93] uppercase">{head[j]}</span>
                  <span className="min-w-0 text-right [overflow-wrap:anywhere]">{c}</span>
                </div>
              ))}
            </li>
          ),
        )}
      </ul>
    <div className="mt-3 hidden overflow-x-auto md:block">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-[#232328] text-xs tracking-[0.06em] text-[#8B8B93] uppercase">
            {head.map((h, i) => (
              <th key={i} className="px-2 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-[#1A1A1E] align-top">
              {r.length === 1 && head.length > 1 ? (
                <td colSpan={head.length} className="bg-[#0E0E10] px-3 py-3">{r[0]}</td>
              ) : (
                r.map((c, j) => (
                  <td key={j} className="max-w-[320px] px-2 py-2.5 break-words">{c}</td>
                ))
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

/** Elite card payments across every account: the full billing trail. */
function AdminPayments({ nameOf }: { nameOf: (bid: string) => string }) {
  const months = lastMonths(25);
  const [ym, setYm] = useState(thisMonth());
  const [biz, setBiz] = useState("all");
  const [rows, setRows] = useState<LedgerPayment[] | null>(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [events, setEvents] = useState<Record<string, LedgerEvent[]>>({});

  const load = useCallback(async () => {
    setRows(null);
    setErr("");
    const { from, to } = monthRange(ym);
    let q = supabase.from("call_payments").select(LEDGER_COLUMNS).gte("created_at", from).lt("created_at", to).order("created_at", { ascending: false }).limit(5000);
    if (biz !== "all") q = q.eq("business_id", biz);
    const { data, error } = await q;
    if (error) return setErr(error.message);
    setRows((data as unknown as LedgerPayment[]) ?? []);
  }, [ym, biz]);
  useEffect(() => void load(), [load]);

  async function trailOf(id: string) {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (events[id]) return;
    const { data } = await supabase
      .from("payment_events")
      .select("id, payment_id, reference, event, amount_cents, stripe_object, actor, detail, created_at")
      .eq("payment_id", id)
      .order("id", { ascending: true });
    setEvents((m) => ({ ...m, [id]: (data as LedgerEvent[]) ?? [] }));
  }

  async function exportAll(kind: "ledger" | "trail") {
    if (!rows?.length) return toast("Nothing to export for that month.");
    const tag = `${ym}${biz !== "all" ? `-${slug(nameOf(biz))}` : ""}`;
    if (kind === "ledger") return saveCsv(`ANSR-elite-payments-${tag}.csv`, adminLedgerCsv(rows, nameOf));
    const { from, to } = monthRange(ym);
    let q = supabase
      .from("payment_events")
      .select("id, payment_id, reference, event, amount_cents, stripe_object, actor, detail, created_at")
      .gte("created_at", from)
      .lt("created_at", to)
      .order("id", { ascending: true })
      .limit(20000);
    if (biz !== "all") q = q.eq("business_id", biz);
    const { data, error } = await q;
    if (error) return toast.error(error.message);
    saveCsv(`ANSR-payment-trail-${tag}.csv`, eventsCsv((data as LedgerEvent[]) ?? [], true));
  }

  const paid = (rows ?? []).filter(isPaid);
  const sum = (f: (p: LedgerPayment) => number | null) => paid.reduce((n, p) => n + (f(p) ?? 0), 0);
  const estimates = paid.filter((p) => p.card_fee_exact === false).length;
  const disputes = (rows ?? []).filter((p) => p.dispute_status).length;
  const elite = Array.from(new Set((rows ?? []).map((p) => p.business_id)));

  return (
    <div className="space-y-4">
      <section className={`${card} p-5`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Elite card payments</h2>
            <p className="mt-1 max-w-2xl text-sm text-[#A1A1AA]">
              Every payment taken on a call, with its reference, Stripe IDs, the split of the money and a step-by-step trail. The trail can't be
              edited or deleted, and paid payments can't be removed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={ym} onChange={(e) => setYm(e.target.value)} className={input} aria-label="Month">
              {months.map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
            <select value={biz} onChange={(e) => setBiz(e.target.value)} className={input} aria-label="Business">
              <option value="all">All businesses</option>
              {elite.map((b) => (
                <option key={b} value={b}>{nameOf(b)}</option>
              ))}
            </select>
            <button className={btnLime} onClick={() => exportAll("ledger")}>Export ledger</button>
            <button className={btnLine} onClick={() => exportAll("trail")}>Export trail</button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {([
            ["Payments", String(paid.length)],
            ["Taken", eur(sum((p) => p.amount_cents))],
            ["Refunded", eur(sum((p) => p.refunded_cents))],
            ["Fees kept", eur(sum((p) => p.fee_cents))],
            ["Card fees", eur(sum((p) => p.card_fee_cents))],
            ["Platform + phone", eur(sum((p) => (p.platform_fee_cents ?? 0) + (p.phone_fee_cents ?? 0)))],
            ["ANSR margin", eur(sum((p) => p.ansr_margin_cents))],
            ["Businesses keep", eur(sum(keeps))],
          ] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl border border-[#232328] p-3">
              <p className="text-[11px] tracking-[0.06em] text-[#8B8B93] uppercase">{k}</p>
              <p className="mt-0.5 text-lg font-semibold">{v}</p>
            </div>
          ))}
        </div>
        {estimates || disputes ? (
          <p className="mt-3 text-sm text-[#FF8A3D]">
            {estimates ? `${estimates} payment${estimates === 1 ? "" : "s"} used an estimated card fee (the Stripe key can't read balance transactions). ` : ""}
            {disputes ? `${disputes} disputed payment${disputes === 1 ? "" : "s"}.` : ""}
          </p>
        ) : null}
        {err ? <p className="mt-3 text-sm text-[#FF8A3D]">{err}</p> : null}
      </section>

      <section className={`${card} p-5`}>
        {rows === null ? (
          <p className="text-sm text-[#8B8B93]">Loading…</p>
        ) : (
          <Table
            head={["Reference", "Business", "Paid", "Amount", "Fee kept", "Card fee", "Margin", "Business keeps", "Status", ""]}
            empty="No Elite card payments that month."
            rows={rows.flatMap((p) => {
              const main: ReactNode[] = [
                <span className="font-mono text-xs">{p.reference}</span>,
                nameOf(p.business_id),
                when(p.paid_at ?? p.created_at),
                eur(p.amount_cents),
                isPaid(p) ? eur(p.fee_cents) : "—",
                p.card_fee_cents == null ? "—" : `${eur(p.card_fee_cents)}${p.card_fee_exact === false ? " est." : ""}`,
                p.ansr_margin_cents == null ? "—" : eur(p.ansr_margin_cents),
                isPaid(p) ? eur(keeps(p)) : "—",
                <span>
                  {p.status.replace("_", " ")}
                  {p.refunded_cents ? <span className="block text-xs text-[#8B8B93]">{eur(p.refunded_cents)} refunded</span> : null}
                  {p.dispute_status ? <span className="block text-xs text-[#FF8A3D]">dispute: {p.dispute_status.replace(/_/g, " ")}</span> : null}
                </span>,
                <button className={`${btnLine} min-h-8 px-3 text-xs`} onClick={() => void trailOf(p.id)}>{open === p.id ? "Hide" : "Trail"}</button>,
              ];
              if (open !== p.id) return [main];
              const ev = events[p.id];
              const detail: ReactNode[] = [
                <div className="space-y-3 text-sm">
                  <div className="grid gap-1 text-xs text-[#A1A1AA] sm:grid-cols-2">
                    <span>Caller: {p.caller_name || "—"} {p.caller_phone ?? ""} {p.caller_email ?? ""}</span>
                    <span>
                      Receipt: {p.receipt_sent_at ? `emailed ${when(p.receipt_sent_at)}` : "not sent"}
                      {p.receipt_url ? (
                        <a className="ml-2 text-[#D4FF3F]" href={p.receipt_url} target="_blank" rel="noreferrer">view</a>
                      ) : null}
                    </span>
                    <span>Card: {p.card_brand ? `${p.card_brand.toUpperCase()} ••${p.card_last4} (${p.card_country ?? "?"})` : "—"}</span>
                    <span>Held {eur(p.fee_held_cents)} · returned {eur(p.fee_returned_cents)} · platform {eur(p.platform_fee_cents ?? 0)} · phone {eur(p.phone_fee_cents ?? 0)}</span>
                    <span>Booking {p.booking_id ?? "—"} · call {p.call_id ?? "—"}</span>
                    {p.stripe_payment_intent ? (
                      <a className="text-[#D4FF3F]" href={`https://dashboard.stripe.com/payments/${p.stripe_payment_intent}`} target="_blank" rel="noreferrer">
                        Stripe {p.stripe_payment_intent}
                      </a>
                    ) : null}
                    <span className="font-mono">{[p.stripe_charge, p.stripe_transfer, p.stripe_application_fee].filter(Boolean).join(" · ") || ""}</span>
                  </div>
                  {ev === undefined ? (
                    <p className="text-[#8B8B93]">Loading trail…</p>
                  ) : (
                    <ol className="space-y-1.5">
                      {ev.map((e) => (
                        <li key={e.id} className="border-l-2 border-[#2A2A2F] pl-3">
                          <span className="block">{eventLine(e, true)}</span>
                          <span className="block text-xs text-[#8B8B93]">
                            #{e.id} · {stamp(e.created_at)} · {actorLabel(e.actor)}{e.stripe_object ? ` · ${e.stripe_object}` : ""}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>,
              ];
              return [main, detail];
            })}
          />
        )}
      </section>
    </div>
  );
}

/** Anonymised call transcripts for training ANSR's own model later. */
function TrainingData() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    void supabase
      .from("training_calls")
      .select("trade, outcome, urgent, language, duration_sec, billed_from, transcript, summary, call_month")
      .order("created_at", { ascending: false })
      .limit(10000)
      .then(({ data, error }) => {
        if (error) setErr(error.message);
        setRows(data ?? []);
      });
  }, []);
  const byTrade = useMemo(() => {
    const m = new Map<string, { calls: number; outcomes: Record<string, number> }>();
    for (const r of rows ?? []) {
      const e = m.get(r.trade) ?? { calls: 0, outcomes: {} };
      e.calls += 1;
      const o = r.outcome ?? "unknown";
      e.outcomes[o] = (e.outcomes[o] ?? 0) + 1;
      m.set(r.trade, e);
    }
    return [...m.entries()].sort((a, b) => b[1].calls - a[1].calls);
  }, [rows]);
  return (
    <section className={`${card} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Training data</h2>
          <p className="mt-1 max-w-2xl text-sm text-[#A1A1AA]">
            Every finished call is copied here with names, phone numbers, emails and Eircodes removed, and no link to the
            business or caller. Saved with its trade and how it ended, ready to train ANSR's own model later.
          </p>
        </div>
        <button
          className={btnLime}
          disabled={!rows?.length}
          onClick={() =>
            download(
              `ansr-training-calls-${new Date().toISOString().slice(0, 10)}.jsonl`,
              (rows ?? []).map((r) => JSON.stringify(r)).join("\n"),
              "application/jsonl",
            )
          }
        >
          Download (JSONL)
        </button>
      </div>
      {err ? <p className="mt-3 text-sm text-[#FFB27A]">{err}</p> : null}
      <p className="mt-3 text-sm">{rows === null ? "Loading…" : `${rows.length.toLocaleString("en-IE")} anonymised calls`}</p>
      <Table
        head={["Trade", "Calls", "How they ended"]}
        rows={byTrade.map(([t, e]) => [
          tradeLabel(t),
          e.calls,
          Object.entries(e.outcomes)
            .sort((a, b) => b[1] - a[1])
            .map(([o, n]) => `${o} ${n}`)
            .join(" · "),
        ])}
        empty="No calls yet. They're saved here automatically once ANSR starts answering."
      />
    </section>
  );
}

/* ---------------- Support inbox ---------------- */
function AdminSupport({ nameOf, ownerOf }: { nameOf: (bid: string) => string; ownerOf: (bid: string) => { full_name?: string; email?: string; mobile?: string } | null }) {
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [filter, setFilter] = useState<"waiting" | "all" | "resolved">("waiting");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const load = useCallback(() => {
    listTickets()
      .then((t) => {
        setTickets(t);
        setTick((n) => n + 1);
      })
      .catch(() => setTickets((t) => t ?? []));
  }, []);
  useEffect(() => {
    load();
    return watchSupport(load);
  }, [load]);

  const shown = (tickets ?? []).filter((t) => (filter === "all" ? true : filter === "resolved" ? t.status === "resolved" : t.status === "open"));
  const waiting = (tickets ?? []).filter((t) => t.status === "open").length;
  const current = tickets?.find((t) => t.id === openId) ?? null;
  const owner = current ? ownerOf(current.business_id) : null;

  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          Support inbox {waiting ? <span className="ml-1 rounded-full bg-[#FFB27A] px-2 py-0.5 text-xs text-[#0A0A0B]">{waiting} waiting</span> : null}
        </h2>
        <div className="flex gap-1.5">
          {(
            [
              ["waiting", "Waiting for us"],
              ["all", "All"],
              ["resolved", "Solved"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={filter === k ? "rounded-full bg-[#FAFAF9] px-3 py-1.5 text-[13px] font-semibold text-[#0A0A0B]" : "rounded-full border border-[#2A2A2F] px-3 py-1.5 text-[13px] text-[#A1A1AA]"}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {current ? (
        <div className="mt-3 space-y-2">
          <button onClick={() => setOpenId(null)} className="text-sm font-semibold text-[#D4FF3F]">← Inbox</button>
          <SupportThread
            ticket={current}
            staff
            refreshKey={tick}
            onChanged={load}
            title={`${nameOf(current.business_id)}${owner?.full_name ? " · " + owner.full_name : ""}${owner?.email ? " · " + owner.email : ""}${owner?.mobile ? " · " + owner.mobile : ""}`}
          />
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[#1F1F23]">
          {tickets === null ? (
            <li className="py-8 text-center text-sm text-[#8B8B93]">Loading…</li>
          ) : shown.length === 0 ? (
            <li className="py-8 text-center text-sm text-[#8B8B93]">{filter === "waiting" ? "Nothing waiting. All caught up." : "No tickets here."}</li>
          ) : (
            shown.map((t) => (
              <li key={t.id}>
                <button onClick={() => setOpenId(t.id)} className="flex w-full items-start justify-between gap-3 py-3 text-left">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold">{nameOf(t.business_id)} · {t.subject}</span>
                    <span className="block truncate text-sm text-[#8B8B93]">
                      {t.last_from_staff ? "You: " : "Customer: "}
                      {t.last_message}
                    </span>
                    <span className="block text-xs text-[#6B6B73]">
                      {when(t.updated_at)}
                      {t.last_from_staff && t.last_staff_at ? (
                        seenSince(t.customer_seen_at, t.last_staff_at) ? (
                          <b className="ml-2 font-semibold text-[#D4FF3F]">✓✓ SEEN</b>
                        ) : (
                          <span className="ml-2">✓ Sent, not opened yet</span>
                        )
                      ) : null}
                    </span>
                  </span>
                  <span className="flex flex-none flex-col items-end gap-1">
                    <StatusPill status={t.status} />
                    {unreadForStaff(t) ? <span className="rounded-full bg-[#D4FF3F] px-1.5 py-0.5 text-[10px] font-bold text-[#0A0A0B]">NEW</span> : null}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </section>
  );
}

/* ---------------- Website contact form ---------------- */
type Enquiry = { id: string; name: string; email: string; company: string | null; plan: string | null; message: string; handled: boolean; created_at: string };

type EnquiryReply = { id: string; message_id: string; body: string; created_at: string };
const VOICE_API = (import.meta.env.VITE_VOICE_URL as string | undefined) || "https://agent42-production.up.railway.app";

function AdminEnquiries() {
  const [rows, setRows] = useState<Enquiry[] | null>(null);
  const [replies, setReplies] = useState<EnquiryReply[]>([]);
  const [showDone, setShowDone] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [sending, setSending] = useState<string | null>(null);
  const load = useCallback(() => {
    supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300)
      .then(({ data }) => setRows((data ?? []) as Enquiry[]));
    supabase
      .from("contact_replies")
      .select("id, message_id, body, created_at")
      .order("created_at", { ascending: true })
      .limit(1000)
      .then(({ data }) => setReplies((data ?? []) as EnquiryReply[]));
  }, []);

  /** Emails the reply from ANSR Support; their answer comes back to the shared inbox. */
  async function sendReply(r: Enquiry) {
    const text = (draft[r.id] ?? "").trim();
    if (!text) return;
    setSending(r.id);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch(`${VOICE_API}/support/enquiry-reply`, {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ message_id: r.id, body: text }),
      });
      const out = (await res.json().catch(() => ({}))) as { error?: string; saved?: boolean };
      if (!res.ok) throw new Error(out.error ?? "Couldn't send");
      toast.success(`Reply emailed to ${r.email}`);
      setDraft((d) => ({ ...d, [r.id]: "" }));
      if (out.saved === false) await supabase.from("contact_messages").update({ handled: true }).eq("id", r.id);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(null);
    }
  }
  useEffect(() => {
    load();
  }, [load]);

  async function mark(id: string, handled: boolean) {
    const { error } = await supabase.from("contact_messages").update({ handled }).eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  const shown = (rows ?? []).filter((r) => showDone || !r.handled);
  const waiting = (rows ?? []).filter((r) => !r.handled).length;
  return (
    <section className={`${card} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          Website enquiries {waiting ? <span className="ml-1 rounded-full bg-[#FFB27A] px-2 py-0.5 text-xs text-[#0A0A0B]">{waiting} new</span> : null}
        </h2>
        <label className="flex items-center gap-2 text-[13px] text-[#A1A1AA]">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show answered
        </label>
      </div>
      <ul className="mt-3 divide-y divide-[#1F1F23]">
        {rows === null ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">Loading…</li>
        ) : shown.length === 0 ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">No new enquiries from the contact form.</li>
        ) : (
          shown.map((r) => (
            <li key={r.id} className="space-y-1.5 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[15px] font-semibold">
                  {r.name}
                  {r.company ? <span className="font-normal text-[#A1A1AA]"> · {r.company}</span> : null}
                  {r.plan ? <span className="font-normal text-[#A1A1AA]"> · {r.plan}</span> : null}
                </p>
                <span className="text-xs text-[#6B6B73]">{when(r.created_at)}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap text-[#D4D4D8]">{r.message}</p>
              <p className="text-xs text-[#8B8B93]">{r.email}</p>
              {replies
                .filter((x) => x.message_id === r.id)
                .map((x) => (
                  <div key={x.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#D4FF3F] px-3.5 py-2 text-[14px] whitespace-pre-wrap text-[#0A0A0B]">
                    {x.body}
                    <span className="mt-0.5 block text-[11px] text-[#3F4A12]">Emailed by ANSR support · {when(x.created_at)}</span>
                  </div>
                ))}
              <div className="flex items-end gap-2">
                <textarea
                  value={draft[r.id] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                  rows={2}
                  placeholder={`Reply to ${r.name.split(" ")[0] || "them"}: it's emailed from ANSR Support, and their answer comes to our inbox`}
                  className="min-h-[44px] flex-1 resize-y rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 py-2.5 text-[14px] text-[#FAFAF9] placeholder:text-[#6B6B73]"
                />
                <button
                  onClick={() => void sendReply(r)}
                  disabled={sending === r.id || !(draft[r.id] ?? "").trim()}
                  className="min-h-[44px] rounded-full bg-[#D4FF3F] px-4 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40"
                >
                  {sending === r.id ? "Sending…" : "Send email"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[13px]">
                <a href={`mailto:${r.email}?subject=${encodeURIComponent("Re: your message to ANSR")}`} className="font-semibold text-[#D4FF3F] no-underline">
                  Or reply from your email
                </a>
                <button onClick={() => void mark(r.id, !r.handled)} className="rounded-full border border-[#3F3F46] px-3 py-1 text-xs font-semibold">
                  {r.handled ? "Mark as new" : "Mark answered"}
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}

type LiveCall = { id: string; business_id: string; caller_number: string | null; caller_name: string | null; started_at: string; direction: string | null; live_transcript: string | null; businesses: { name: string } | null };

/** Every call happening right now, across all businesses, with the conversation as it happens. */
/** Customers with ANSR open right now (seen in the last 2 minutes), and staff online. */
function OnlineNow({ data, presence, now }: { data: Data; presence: Record<string, { at: string | null; page: string | null }>; now: number }) {
  const online = data.profiles.filter((p) => isOnline(presence[p.id]?.at, now));
  const customers = online.filter((p) => p.role !== "admin");
  const staff = online.filter((p) => p.role === "admin");
  const bizOf = (uid: string) => {
    const m = data.members.find((x) => x.user_id === uid);
    return data.businesses.find((b) => b.id === m?.business_id)?.name ?? null;
  };
  return (
    <section className={`${card} p-4`} aria-label="Online now">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">
          <span className={`size-2.5 rounded-full ${customers.length ? "bg-[#4ADE80] shadow-[0_0_0_4px_rgba(74,222,128,.18)]" : "bg-[#3F3F46]"}`} aria-hidden="true" />
          Online now
          <span className="text-sm font-normal text-[#8B8B93]">
            {customers.length} customer{customers.length === 1 ? "" : "s"}
            {staff.length ? ` · ${staff.length} staff` : ""}
          </span>
        </h2>
        <span className="text-xs text-[#6B6B73]">Updates every 30 seconds</span>
      </div>
      {customers.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {customers.map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full border border-[#2A3A1A] bg-[#12180D] px-3 py-1.5 text-sm">
              <span className="size-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              <span className="font-semibold">{bizOf(p.id) ?? p.full_name ?? p.email}</span>
              <span className="text-[#8B8B93]">
                {p.full_name && bizOf(p.id) ? `${p.full_name} · ` : ""}
                {presence[p.id]?.page ?? "Dashboard"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-[#8B8B93]">No customers on ANSR right now.</p>
      )}
    </section>
  );
}

function LiveCalls() {
  const [rows, setRows] = useState<LiveCall[]>([]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    let stop = false;
    const load = async () => {
      const since = new Date(Date.now() - 2 * 3600_000).toISOString();
      const { data } = await supabase.from("calls")
        .select("id, business_id, caller_number, caller_name, started_at, direction, live_transcript, businesses(name)")
        .is("duration_sec", null).gt("started_at", since).order("started_at", { ascending: false }).limit(20);
      if (!stop) setRows((data ?? []) as unknown as LiveCall[]);
    };
    void load();
    const a = setInterval(load, 4000);
    const b = setInterval(() => setNow(Date.now()), 1000);
    return () => { stop = true; clearInterval(a); clearInterval(b); };
  }, []);
  const mmss = (from: string) => {
    const s = Math.max(0, Math.round((now - new Date(from).getTime()) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <section className={`${card} p-4`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${rows.length ? "animate-pulse bg-[#FF5A5A]" : "bg-[#3F3F46]"}`} aria-hidden="true" />
          Live calls
        </h2>
        <span className="text-sm text-[#8B8B93]">{rows.length ? `${rows.length} on the phone now` : "No calls right now"}</span>
      </div>
      {rows.length ? (
        <ul className="mt-3 grid gap-3 lg:grid-cols-2">
          {rows.map((c) => {
            const lines = (c.live_transcript ?? "").split("\n").filter(Boolean).slice(-6);
            return (
              <li key={c.id} className="rounded-2xl border border-[#232328] bg-[#0A0A0B] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{c.businesses?.name ?? "Business"}</span>
                  <span className="font-mono text-sm text-[#D4FF3F]">{mmss(c.started_at)}</span>
                </div>
                <p className="text-sm text-[#A1A1AA]">
                  {c.direction === "outbound" ? "Reminder call to " : "From "}{c.caller_name || (c.caller_number ? prettyPhone(c.caller_number) : "unknown number")}
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  {lines.length ? lines.map((l, i) => (
                    <p key={i} className={l.startsWith("Agent:") ? "text-[#D4D4D8]" : "text-[#FAFAF9]"}>{l}</p>
                  )) : <p className="text-[#8B8B93]">Connecting…</p>}
                </div>
                <button className={`${btnLine} mt-3`} onClick={() => void setStaffView(c.business_id)}>Open their dashboard</button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
