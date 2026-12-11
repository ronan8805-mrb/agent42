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
        <span>
          {r?.expired
            ? "Your free trial has ended and your number is off. Pick a plan to switch it back on."
            : `Free trial: ${r ? r.label : "24 hours"} left, or until 60 minutes of calls are used.`}
        </span>
        <a href="/app/billing" style={{ color: "#D4FF3F", fontWeight: 600, textDecoration: "none" }}>
          Add your card to keep your number
        </a>
      </div>
    </div>
  );
}
