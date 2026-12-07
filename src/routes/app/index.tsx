import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAppStore, useSessionUser } from "@/lib/store";
import { creditOf, planOf, tradeOf } from "@/lib/ansr/account";
import { DashboardPage } from "@/views/pages";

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
      onTopUp={user.source === "supabase" ? () => toast.info(TOPUP_SOON) : undefined}
      onLogout={() => {
        void navigate({ to: "/" }).then(() => logout());
      }}
    />
  );
}

export const TOPUP_SOON =
  "Card top-ups go live with Stripe checkout very soon. Your auto top-up settings are saved.";
