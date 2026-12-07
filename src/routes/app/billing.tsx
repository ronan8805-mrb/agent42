import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useAppStore, useSessionUser } from "@/lib/store";
import { formatEuro, formatDate, planLabel } from "@/lib/utils";
import { CREDIT_BONUS, CREDIT_PACKS, PLANS, TRIAL, creditOf, planOf } from "@/lib/ansr/account";
import type { CreditSettings } from "@/lib/types";
import { useEffect } from "react";
import { creditCheckoutUrl, planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";
import { loadSupabaseAccount } from "@/lib/ansr/supabase-account";

export const Route = createFileRoute("/app/billing")({
  component: Billing,
  validateSearch: (s: Record<string, unknown>): { paid?: "plan" | "credit" } =>
    s.paid === "plan" || s.paid === "credit" ? { paid: s.paid } : {},
});

const LIMITS = [50, 100, 200, 0] as const;

function Billing() {
  const user = useSessionUser()!;
  const allInvoices = useAppStore((s) => s.invoices);
  const allCalls = useAppStore((s) => s.calls);
  const updateUser = useAppStore((s) => s.updateUser);
  const changePlan = useAppStore((s) => s.changePlan);
  const addToCart = useAppStore((s) => s.addToCart);
  const invoices = allInvoices.filter((i) => i.clientId === user.id);
  const calls = allCalls.filter((c) => c.clientId === user.id);

  const plan = PLANS[planOf(user)];
  const credit = creditOf(user);
  const setCredit = (patch: Partial<CreditSettings>) => updateUser(user.id, { credit: { ...credit, ...patch } });

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const minutes = Math.round(
    calls.filter((c) => new Date(c.startedAt) >= startOfMonth).reduce((n, c) => n + c.durationSec, 0) / 60,
  );
  const included = user.plan === "trial" ? TRIAL.minutes : plan.included;
  const extra = Math.max(0, minutes - included);
  const pct = Math.min(100, Math.round((minutes / included) * 100));

  const real = user.source === "supabase";
  const paid = Route.useSearch().paid;
  const navigate = Route.useNavigate();
  const paidPlan = real && user.plan !== "trial";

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

  function topUp(amount: number) {
    if (real) {
      if (!paidPlan) {
        toast.info("Pick Starter or Pro first. Credit is for extra minutes on a paid plan.");
        return;
      }
      const url = creditCheckoutUrl(amount, user);
      if (url) window.location.href = url;
      return;
    }
    const added = amount + (CREDIT_BONUS[amount] ?? 0);
    setCredit({ bal: Math.round((credit.bal + added) * 100) / 100 });
    toast.success(`€${amount} paid by card. ${formatEuro(added)} added to your credit.`);
  }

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
              : `${formatEuro(plan.price)} a month incl. VAT · ${plan.included} minutes included, then ${Math.round(plan.rate * 100)}c a minute from prepaid credit.`}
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
                </>
              ) : (
                <Button size="sm" variant="outline" asChild>
                  <a href={portalUrl(user)}>{user.plan === "starter" ? "Upgrade to Pro or change card" : "Change plan or card"}</a>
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
          <p className="text-xs text-muted">Minutes this month</p>
          <p className="mt-2 text-lg font-medium tabular">
            {minutes} <span className="text-sm font-normal text-muted">of {included} included</span>
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Included minutes used">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            {extra
              ? `${extra} extra minutes paid from prepaid credit (${formatEuro(extra * plan.rate)}).`
              : `${included - minutes} included minutes left. Resets on the 1st.`}
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-line p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-medium">Prepaid credit</h2>
            <p className="mt-1 text-sm text-muted">
              Extra minutes are paid up front, so there is never a surprise bill. If your credit runs out, ANSR keeps answering but only takes messages until you top up.
            </p>
          </div>
          <p className="text-2xl font-medium tabular">
            {formatEuro(credit.bal)}
            <span className="ml-2 text-sm font-normal text-muted">
              ≈ {Math.floor(credit.bal / plan.rate)} extra minutes
            </span>
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {CREDIT_PACKS.map((p) => (
            <Button key={p} variant="outline" size="sm" onClick={() => topUp(p)}>
              Top up €{p}
              {CREDIT_BONUS[p] ? ` (+€${CREDIT_BONUS[p]} free)` : ""}
            </Button>
          ))}
        </div>
        {real ? (
          <p className="mt-4 text-xs text-muted">Auto top-up is coming soon. For now, top up whenever you like.</p>
        ) : (
        <>
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-line p-4">
          <Switch
            checked={credit.auto}
            onCheckedChange={(auto) => setCredit({ auto })}
            aria-label="Auto top-up"
          />
          <p className="min-w-0 flex-1 text-sm">
            <span className="font-medium">Auto top-up</span>
            <span className="block text-muted">
              {credit.auto
                ? `When credit drops below €5, we charge your card €${credit.pack}${credit.limit ? `, up to €${credit.limit} a month` : ", with no monthly limit"}.`
                : "Off. You top up yourself."}
            </span>
          </p>
        </div>
        {credit.auto ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="text-xs text-muted">Amount each time</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CREDIT_PACKS.map((p) => (
                  <Button key={p} size="sm" variant={credit.pack === p ? "default" : "outline"} aria-pressed={credit.pack === p} onClick={() => setCredit({ pack: p })}>
                    €{p}
                  </Button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-xs text-muted">Most auto top-up a month</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {LIMITS.map((l) => (
                  <Button key={l} size="sm" variant={credit.limit === l ? "default" : "outline"} aria-pressed={credit.limit === l} onClick={() => setCredit({ limit: l })}>
                    {l ? `€${l}` : "No limit"}
                  </Button>
                ))}
              </div>
            </fieldset>
          </div>
        ) : null}
        </>
        )}
        <p className="mt-4 text-xs text-muted">Top-ups are card only. Credit never expires.</p>
      </section>

      <section>
        <h2 className="text-sm font-medium">Invoices</h2>
        {real ? (
          <div className="mt-3 rounded-2xl border border-line px-4 py-6 text-sm">
            <p className="text-muted">Every payment comes with a VAT receipt by email.</p>
            {user.plan !== "trial" ? (
              <Button size="sm" variant="outline" className="mt-3" asChild>
                <a href={portalUrl(user)}>View and download invoices</a>
              </Button>
            ) : null}
          </div>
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
