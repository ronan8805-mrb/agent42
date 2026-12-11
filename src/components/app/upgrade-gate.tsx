import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAppStore, useSessionUser } from "@/lib/store";
import { planCheckoutUrl, portalUrl } from "@/lib/ansr/stripe";

export function UpgradeGate({ feature }: { feature: string }) {
  const addToCart = useAppStore((s) => s.addToCart);
  const user = useSessionUser();
  const real = user?.source === "supabase";
  return (
    <div className="grid min-h-80 place-items-center rounded-2xl border border-line p-8 text-center">
      <div className="max-w-sm">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Pro</p>
        <h2 className="mt-3 text-2xl font-medium tracking-tight">
          {feature} lives on Pro
        </h2>
        <p className="mt-2 text-sm text-muted">
          Starter keeps the number and the summaries. Pro adds call recordings, the calendar, statistics and 250 minutes.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            {real && user ? (
              <a href={user.plan === "trial" ? planCheckoutUrl("pro", user) : portalUrl(user)}>Upgrade to Pro</a>
            ) : (
              <Link to="/checkout" onClick={() => addToCart("plan-pro")}>
                Upgrade to Pro
              </Link>
            )}
          </Button>
          <Button variant="outline" asChild>
            <Link to="/pricing">Compare plans</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
