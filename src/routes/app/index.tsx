import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAppStore, useSessionUser } from "@/lib/store";
import { creditOf, planOf, tradeOf } from "@/lib/ansr/account";
import { DashboardPage } from "@/views/pages";
import { creditCheckoutUrl } from "@/lib/ansr/stripe";

export const Route = createFileRoute("/app/")({ component: Overview });

function Overview() {
  const user = useSessionUser();
  const logout = useAppStore((s) => s.logout);
  const updateUser = useAppStore((s) => s.updateUser);
  const navigate = useNavigate();
  if (!user) return null;
  const trade = tradeOf(user);
  const plan = planOf(user);
  return (
    <DashboardPage
      key={`${user.id}-${trade}-${plan}`}
      trade={trade}
      plan={plan}
      business={user.company}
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
