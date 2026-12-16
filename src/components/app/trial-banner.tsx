import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@/lib/types";
import { remainingHMS } from "@/lib/utils";

export function TrialBanner({ user }: { user: User }) {
  const [label, setLabel] = useState(() =>
    user.trialEndsAt ? remainingHMS(user.trialEndsAt).label : "",
  );
  const [expired, setExpired] = useState(
    () => (user.trialEndsAt ? remainingHMS(user.trialEndsAt).expired : false),
  );

  useEffect(() => {
    if (!user.trialEndsAt) return;
    const tick = () => {
      const r = remainingHMS(user.trialEndsAt!);
      setLabel(r.label);
      setExpired(r.expired);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [user.trialEndsAt]);

  if (user.plan !== "trial" || !user.trialEndsAt) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
      <p>
        {expired ? (
          "Your trial has ended."
        ) : (
          <>
            Your trial ends in{" "}
            <span className="tabular font-medium">{label}</span>
          </>
        )}
      </p>
      <Link to="/app/billing" className="font-medium text-accent hover:underline">
        Choose a plan
      </Link>
    </div>
  );
}

/** Slim trial bar for the full-page dashboard and knowledge base. */
export function TrialStrip({ trialEndsAt }: { trialEndsAt: string | null }) {
  const [r, setR] = useState(() => (trialEndsAt ? remainingHMS(trialEndsAt) : null));
  useEffect(() => {
    if (!trialEndsAt) return;
    const id = window.setInterval(() => setR(remainingHMS(trialEndsAt)), 1000);
    return () => window.clearInterval(id);
  }, [trialEndsAt]);
  if (r?.expired) return <TrialEndedBar />;
  return (
    <div
      role="status"
      style={{
        background: "#1A1D0E",
        borderBottom: "1px solid #3A4410",
        color: "#FAFAF9",
        fontFamily: "Inter,system-ui,sans-serif",
        fontSize: 14,
      }}
    >
      <div
        style={{
          maxWidth: 1400,
          margin: "0 auto",
          padding: "10px 28px",
          display: "flex",
          flexWrap: "wrap",
          gap: "6px 16px",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <span>{`Free trial: ${r ? r.label : "24 hours"} left, or until 60 minutes of calls are used.`}</span>
        <a href="/app/billing" style={{ color: "#D4FF3F", fontWeight: 600, textDecoration: "none" }}>
          Add your card to keep your number
        </a>
      </div>
    </div>
  );
}

/** Loud warning once the free trial is over: ANSR has stopped answering. */
export function TrialEndedBar({ compact = false, href = "/app/billing" }: { compact?: boolean; href?: string }) {
  return (
    <div
      role="alert"
      className={compact ? "rounded-2xl" : ""}
      style={{
        background: "linear-gradient(90deg,#3A0D0D,#2A1206)",
        borderBottom: compact ? undefined : "2px solid #EF4444",
        border: compact ? "1.5px solid #EF4444" : undefined,
        color: "#FAFAF9",
        fontFamily: "Inter,system-ui,sans-serif",
      }}
    >
      <style>{`@keyframes ansrWarn{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 8px rgba(239,68,68,0)}}
        .ansr-warn{animation:ansrWarn 1.6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.ansr-warn{animation:none}}`}</style>
      <div
        style={{
          maxWidth: 1400,
          margin: "0 auto",
          padding: compact ? "16px 18px" : "14px 28px",
          display: "flex",
          flexWrap: "wrap",
          gap: "10px 16px",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <span
            aria-hidden="true"
            className="ansr-warn"
            style={{ display: "grid", placeItems: "center", width: 34, height: 34, flex: "none", borderRadius: 999, background: "#EF4444", color: "#fff", fontWeight: 800, fontSize: 18 }}
          >
            !
          </span>
          <span>
            <span style={{ display: "block", fontWeight: 700, fontSize: 16 }}>Your free trial has ended. ANSR is not answering your calls.</span>
            <span style={{ display: "block", fontSize: 13, color: "#FCA5A5" }}>
              Your number is switched off. Pick a plan and it switches straight back on. Your setup, calls and bookings are all saved.
            </span>
          </span>
        </div>
        <a
          href={href}
          style={{ display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 18px", borderRadius: 999, background: "#D4FF3F", color: "#0A0A0B", fontWeight: 700, fontSize: 14, textDecoration: "none", whiteSpace: "nowrap" }}
        >
          Pick a plan now
        </a>
      </div>
    </div>
  );
}
