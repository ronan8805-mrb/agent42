// The free trial shows the Pro experience for 24 hours or 60 minutes of calls, whichever
// comes first. After that the account is locked until the customer picks a paid plan.
import { UpdatesBell } from "@/components/app/updates-bell";
import { TrialEndedBar } from "@/components/app/trial-banner";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { planCheckoutUrl } from "@/lib/ansr/stripe";
import { PLANS, TRIAL } from "@/lib/ansr/account";
import { useAppStore } from "@/lib/store";
import type { User } from "@/lib/types";
import { loadSupabaseAccount } from "@/lib/ansr/supabase-account";

/** True once a trial account is out of time or out of trial minutes. */
export function useTrialOver(user: User | null | undefined) {
  const onTrial = user?.plan === "trial";
  const endsAt = user?.trialEndsAt ?? null;
  const [timeUp, setTimeUp] = useState(() => !!endsAt && new Date(endsAt).getTime() <= Date.now());
  const [minutesUp, setMinutesUp] = useState(false);

  useEffect(() => {
    if (!onTrial || !endsAt) return;
    const check = () => setTimeUp(new Date(endsAt).getTime() <= Date.now());
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, [onTrial, endsAt]);

  useEffect(() => {
    if (!onTrial || user?.source !== "supabase" || !user.businessId) return;
    const id = user.businessId;
    const load = async () => {
      const { data } = await supabase.from("business_overview").select("minutes_used, included_minutes").eq("business_id", id).maybeSingle();
      if (data) setMinutesUp(data.minutes_used >= (data.included_minutes ?? TRIAL.minutes));
    };
    void load();
    const t = setInterval(() => void load(), 60000);
    return () => clearInterval(t);
  }, [onTrial, user?.source, user?.businessId]);

  return onTrial && (timeUp || minutesUp);
}

const CARDS = [
  { key: "starter", blurb: "Never miss a call. Messages, quotes and an email summary of every call." },
  { key: "pro", blurb: "Everything you saw in your trial: bookings, recordings, dashboard and statistics." },
  { key: "elite", blurb: "Everything in Pro, plus reminder calls before bookings and card deposits on calls." },
] as const;

export function TrialLocked({ user }: { user: User }) {
  const logout = useAppStore((s) => s.logout);
  const changePlan = useAppStore((s) => s.changePlan);
  const real = user.source === "supabase";

  // Back from Stripe checkout: the webhook switches the plan on within seconds, so check often
  // for a minute, then now and again. The lock lifts as soon as the plan isn't "trial".
  useEffect(() => {
    if (!real) return;
    const paid = new URLSearchParams(window.location.search).has("paid");
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      if (paid || n % 10 === 0) void loadSupabaseAccount();
      if (paid && n >= 20) clearInterval(t);
    }, 3000);
    return () => clearInterval(t);
  }, [real]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo to="/" />
          {user.trialBlocked ? null : <UpdatesBell />}
        </div>
        <button type="button" className="text-sm text-muted hover:text-foreground" onClick={() => logout()}>
          Log out
        </button>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        {user.trialBlocked ? (
          <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">You've already had your free trial</p>
        ) : (
          <TrialEndedBar compact href="#plans" />
        )}
        <h1 className="mt-6 text-3xl font-medium tracking-tight">Pick a plan to unlock {user.company || "your account"}</h1>
        {user.trialBlocked ? (
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Each business gets one free trial, and this email or mobile number has had one already. Pick a plan below and ANSR
            switches on straight away. If you think this is a mistake,{" "}
            <a className="text-accent" href="/contact">
              contact us
            </a>{" "}
            and we'll sort it out.
          </p>
        ) : null}
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Your number is switched off until you pick a plan. Your knowledge base, calls and bookings are all saved, and everything
          switches straight back on when you choose. Your plan starts with its full minutes: unused trial minutes don't carry over.
          Prices include VAT. No contract, cancel any time.
        </p>
        <div id="plans" className="mt-8 grid scroll-mt-6 gap-4 md:grid-cols-3">
          {CARDS.map(({ key, blurb }) => {
            const p = PLANS[key];
            const mins = p.outIncluded
              ? `${p.included} answering + ${p.outIncluded} reminder minutes`
              : `${p.included} minutes included`;
            return (
              <section
                key={key}
                className={
                  "flex flex-col gap-3 rounded-2xl border p-5 " + (key === "pro" ? "border-accent" : "border-line")
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-medium">{p.name}</h2>
                  {key === "pro" ? <span className="text-xs font-medium text-accent">What you tried</span> : null}
                </div>
                <p className="text-3xl font-medium tabular">
                  €{p.price}
                  <span className="text-sm font-normal text-muted"> / month</span>
                </p>
                <p className="text-sm font-medium">{mins}</p>
                <p className="flex-1 text-sm text-muted">{blurb}</p>
                {real ? (
                  <Button asChild variant={key === "pro" ? "default" : "outline"}>
                    <a href={planCheckoutUrl(key, user)}>Choose {p.name}</a>
                  </Button>
                ) : (
                  <Button variant={key === "pro" ? "default" : "outline"} onClick={() => changePlan(user.id, key)}>
                    Choose {p.name}
                  </Button>
                )}
              </section>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-muted">
          Questions? Email <a className="text-accent" href="mailto:ronanansr@gmail.com">ronanansr@gmail.com</a>.
        </p>
      </main>
    </div>
  );
}
