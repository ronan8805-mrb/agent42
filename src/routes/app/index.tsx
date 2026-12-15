import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAppStore, useSessionUser } from "@/lib/store";
import { creditOf, isElite, planOf, tradeOf } from "@/lib/ansr/account";
import { DashboardPage } from "@/views/pages";
import { creditCheckoutUrl } from "@/lib/ansr/stripe";
import { useRealActivity } from "@/lib/ansr/activity";

export const Route = createFileRoute("/app/")({
  component: Overview,
  validateSearch: (s: Record<string, unknown>): { view?: "usage" | "stats" } =>
    s.view === "usage" || s.view === "stats" ? { view: s.view } : {},
});

function Overview() {
  const user = useSessionUser();
  const logout = useAppStore((s) => s.logout);
  const updateUser = useAppStore((s) => s.updateUser);
  const navigate = useNavigate();
  const { view } = Route.useSearch();
  const real = user?.source === "supabase";
  const act = useRealActivity(user?.businessId, real);
  if (!user) return null;
  const trade = tradeOf(user);
  const plan = planOf(user);
  return (
    <DashboardPage
      key={`${user.id}-${trade}-${plan}-${isElite(user)}-${view ?? "home"}`}
      view={view}
      trade={trade}
      plan={plan}
      elite={isElite(user)}
      business={user.company}
      real={real ? { calls: act.calls ?? [], bookings: act.bookings ?? [], usage: act.usage, onUrgentDone: (id) => void act.markUrgentDone(id), trial: user.plan === "trial" } : undefined}
      credit={creditOf(user)}
      onCreditChange={(credit) => updateUser(user.id, { credit })}
      onTopUp={
        user.source === "supabase"
          ? (amount: number) => {
              const url = user.plan === "trial" ? null : creditCheckoutUrl(amount, user);
              if (url) window.location.href = url;
              else toast.info(TOPUP_SOON);
            }
          : undefined
      }
      onLogout={() => {
        void navigate({ to: "/" }).then(() => logout());
      }}
    />
  );
}

export const TOPUP_SOON = "Pick Starter or Pro in Billing first. Credit is for extra minutes on a paid plan.";
