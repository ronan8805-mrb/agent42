import { Navigate, Outlet, createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { useSessionUser } from "@/lib/store";

export const Route = createFileRoute("/checkout")({
  component: CheckoutLayout,
});

// The old cart checkout is for demo accounts only. Real customers pay through
// Stripe from the Billing page.
function CheckoutLayout() {
  const user = useSessionUser();
  if (!user || user.source === "supabase") return <Navigate to={user ? "/app/billing" : "/signup"} />;
  return (
    <MarketingShell>
      <Outlet />
    </MarketingShell>
  );
}
