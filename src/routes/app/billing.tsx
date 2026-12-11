import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAppStore, useSessionUser } from "@/lib/store";
import { formatEuro, formatDate, planLabel } from "@/lib/utils";
import { PLANS, TRIAL, creditOf, isElite, planOf } from "@/lib/ansr/account";
import { useEffect, useState } from "react";
import { planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";
import { loadSupabaseAccount } from "@/lib/ansr/supabase-account";
import { supabase } from "@/lib/supabase";
import { useRealActivity } from "@/lib/ansr/activity";

export const Route = createFileRoute("/app/billing")({
  component: Billing,
  validateSearch: (s: Record<string, unknown>): { paid?: "plan" | "credit" } =>
    s.paid === "plan" || s.paid === "credit" ? { paid: s.paid } : {},
});

function Billing() {
  const user = useSessionUser()!;
  const allInvoices = useAppStore((s) => s.invoices);
  const allCalls = useAppStore((s) => s.calls);
  const changePlan = useAppStore((s) => s.changePlan);
  const addToCart = useAppStore((s) => s.addToCart);
  const invoices = allInvoices.filter((i) => i.clientId === user.id);
  const calls = allCalls.filter((c) => c.clientId === user.id);

  const plan = PLANS[isElite(user) ? "elite" : planOf(user)];
  const credit = creditOf(user);

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  // Real accounts: this billing month's minutes from the database (answering and reminder calls apart).
  const usage = useRealActivity(user.businessId, user.source === "supabase").usage;
  const minutes = usage
    ? usage.minutes_used
    : Math.round(calls.filter((c) => new Date(c.startedAt) >= startOfMonth).reduce((n, c) => n + c.durationSec, 0) / 60);
  const included = usage ? usage.included_minutes : user.plan === "trial" ? TRIAL.minutes : plan.included;
  const outIncl = usage ? usage.outbound_included_minutes : plan.outIncluded;
  const outUsed = usage ? usage.outbound_minutes_used : 0;
  const outExtra = Math.max(0, outUsed - outIncl);
  const extra = Math.max(0, minutes - included);
  const pct = Math.min(100, Math.round((minutes / included) * 100));

  const real = user.source === "supabase";
  const paid = Route.useSearch().paid;
  const navigate = Route.useNavigate();

  // Back from Stripe: the webhook updates the account within a few seconds.
  useEffect(() => {
    if (!paid || !real) return;
    toast.success(paid === "plan" ? "Payment received. Your plan is switching on now." : "Payment received. Adding your credit now.");
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      void loadSupabaseAccount();
      if (n >= 5) clearInterval(t);
    }, 3000);
    void navigate({ search: {}, replace: true });
    return () => clearInterval(t);
  }, [paid, real, navigate]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-medium tracking-tight">Billing</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-line p-5">
          <p className="text-xs text-muted">Plan</p>
          <p className="mt-2 text-lg font-medium">
            {user.plan === "trial" ? `Free trial · ${plan.name} picked` : planLabel(user.plan)}
          </p>
          <p className="text-sm text-muted">
            {user.plan === "trial"
              ? `${TRIAL.hours} hours or ${TRIAL.minutes} minutes of calls, no card needed. Then ${formatEuro(plan.price)} a month incl. VAT.`
              : `${formatEuro(plan.price)} a month incl. VAT · ${plan.included} answering minutes included, then ${Math.round(plan.rate * 100)}c a minute` +
                (plan.outIncluded
                  ? ` · ${plan.outIncluded} reminder-call minutes included, then ${Math.round(plan.outRate * 100)}c a minute`
                  : "") +
                ". Extra minutes come from prepaid credit."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {real ? (
              user.plan === "trial" ? (
                <>
                  <Button size="sm" asChild>
                    <a href={planCheckoutUrl("starter", user)}>Keep my number on Starter €99</a>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a href={planCheckoutUrl("pro", user)}>Go Pro €149</a>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a href={planCheckoutUrl("elite", user)}>Go Elite €249</a>
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" asChild>
                  <a href={portalUrl(user)}>{user.plan === "elite" ? "Change plan or card" : "Upgrade or change card"}</a>
                </Button>
              )
            ) : user.plan === "trial" ? (
              <>
                <Button size="sm" onClick={() => { changePlan(user.id, "starter"); toast.success("You're on Starter."); }}>
                  Keep my number on Starter €99
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/checkout" onClick={() => addToCart("plan-pro")}>Go Pro €149</Link>
                </Button>
              </>
            ) : user.plan === "starter" ? (
              <Button size="sm" asChild>
                <Link to="/checkout" onClick={() => addToCart("plan-pro")}>Upgrade to Pro</Link>
              </Button>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-line p-5">
          <p className="text-xs text-muted">Answering minutes this month</p>
          <p className="mt-2 text-lg font-medium tabular">
            {minutes} <span className="text-sm font-normal text-muted">of {included} included</span>
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Included minutes used">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {extra
              ? `${extra} extra minutes paid from prepaid credit (${formatEuro(extra * plan.rate)}).`
              : `${included - minutes} included minutes left. Resets each billing month.`}
          </p>
          {outIncl > 0 && (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-xs text-muted">Reminder-call minutes this month</p>
              <p className="mt-1 text-lg font-medium tabular">
                {outUsed} <span className="text-sm font-normal text-muted">of {outIncl} included</span>
              </p>
              <p className="mt-1 text-sm text-muted">
                {outExtra
                  ? `${outExtra} extra reminder minutes paid from prepaid credit (${formatEuro(outExtra * plan.outRate)}).`
                  : `${outIncl - outUsed} included reminder minutes left, then ${Math.round(plan.outRate * 100)}c a minute.`}
              </p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
            <span>
              Prepaid credit <span className="font-medium tabular">{formatEuro(credit.bal)}</span>
              <span className="text-muted"> · auto top-up {credit.auto ? "on" : "off"}</span>
            </span>
            <Link to="/app" search={{ view: "usage" }} className="font-medium text-accent">
              Top-ups and auto top-up →
            </Link>
          </div>
        </section>
      </div>

      <section>
        <h2 className="text-sm font-medium">Invoices</h2>
        {real ? (
          <RealInvoices businessId={user.businessId} portal={user.plan !== "trial" ? portalUrl(user) : null} refreshKey={paid} />
        ) : (
        <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {invoices.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted">No invoices yet.</li>
          ) : (
            invoices.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm">
                <div>
                  <p className="font-medium">{inv.period}</p>
                  <p className="text-xs text-muted">
                    {formatEuro(inv.serviceFee)} plan · {inv.minutes} min used · issued {formatDate(inv.issuedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular font-medium">{formatEuro(inv.total)}</span>
                  <Badge variant={inv.status === "paid" ? "success" : inv.status === "failed" ? "danger" : "warning"}>
                    {inv.status}
                  </Badge>
                  {inv.status === "open" ? (
                    <Button size="sm" asChild>
                      <Link to="/checkout" search={{ invoice: inv.id }}>
                        Pay now
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
        )}
      </section>
    </div>
  );
}

type InvoiceRow = {
  id: string;
  number: string | null;
  kind: "plan" | "credit" | "auto_topup";
  description: string | null;
  total_cents: number;
  vat_cents: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  pdf_url: string | null;
  hosted_url: string | null;
};

const KIND_LABEL: Record<InvoiceRow["kind"], string> = {
  plan: "Plan",
  credit: "Top-up",
  auto_topup: "Auto top-up",
};

// Every Stripe invoice for this business: monthly plan, top-ups and auto top-ups.
function RealInvoices({ businessId, portal, refreshKey }: { businessId?: string; portal: string | null; refreshKey?: string }) {
  const [rows, setRows] = useState<InvoiceRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!businessId) {
      setRows([]);
      return;
    }
    let live = true;
    const load = () =>
      supabase
        .from("invoices")
        .select("id, number, kind, description, total_cents, vat_cents, status, paid_at, created_at, pdf_url, hosted_url")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(50)
        .then(({ data, error }) => {
          if (!live) return;
          if (error) setFailed(true);
          else setRows((data ?? []) as InvoiceRow[]);
        });
    void load();
    // Just paid: the invoice arrives from Stripe a few seconds later.
    const t = refreshKey ? setInterval(load, 4000) : undefined;
    const stop = refreshKey ? setTimeout(() => clearInterval(t), 20000) : undefined;
    return () => {
      live = false;
      if (t) clearInterval(t);
      if (stop) clearTimeout(stop);
    };
  }, [businessId, refreshKey]);

  return (
    <div className="mt-3 space-y-3">
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {rows === null ? (
          <li className="px-4 py-6 text-center text-sm text-muted">{failed ? "Couldn't load invoices. Refresh to try again." : "Loading invoices…"}</li>
        ) : rows.length === 0 ? (
          <li className="px-4 py-6 text-center text-sm text-muted">No invoices yet. Each payment adds a VAT invoice here.</li>
        ) : (
          rows.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{inv.description ?? KIND_LABEL[inv.kind]}</p>
                <p className="text-xs text-muted">
                  {formatDate(inv.paid_at ?? inv.created_at)}
                  {inv.number ? ` · ${inv.number}` : ""} · incl. {formatEuro(inv.vat_cents / 100)} VAT
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular font-medium">{formatEuro(inv.total_cents / 100)}</span>
                <Badge variant={inv.status === "paid" ? "success" : inv.status === "void" || inv.status === "refunded" ? "danger" : "warning"}>
                  {inv.status}
                </Badge>
                {inv.pdf_url || inv.hosted_url ? (
                  <a
                    href={inv.pdf_url ?? inv.hosted_url ?? "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-accent"
                    aria-label={`Download invoice ${inv.number ?? ""} as PDF`}
                  >
                    PDF
                  </a>
                ) : null}
              </div>
            </li>
          ))
        )}
      </ul>
      {portal ? (
        <p className="text-xs text-muted">
          Change your card or business details on invoices in{" "}
          <a href={portal} className="font-medium text-accent">
            Stripe billing
          </a>
          .
        </p>
      ) : null}
    </div>
  );
}
