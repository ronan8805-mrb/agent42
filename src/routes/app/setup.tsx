import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAppStore, useSessionUser } from "@/lib/store";
import { planOf, tradeOf } from "@/lib/ansr/account";
import { KnowledgeBasePage } from "@/views/pages";
import { SetupCallCard } from "@/components/app/setup-call";

export const Route = createFileRoute("/app/setup")({ component: SetupPage });

function SetupPage() {
  const user = useSessionUser();
  const updateUser = useAppStore((s) => s.updateUser);
  if (!user) return null;
  const trade = tradeOf(user);
  return (
    <>
      <SetupCallCard
        variant="app"
        businessId={user.businessId}
        business={user.company}
        name={user.name}
        email={user.email}
        mobile={user.mobile}
        trial={user.plan === "trial"}
      />
      <KnowledgeBasePage
        key={`${user.id}-${trade}`}
        trade={trade}
        businessId={user.businessId}
        plan={planOf(user)}
        business={user.company}
        email={user.email}
        saved={user.kb}
        onSave={(kb) => {
          updateUser(user.id, { kb });
          toast.success("Knowledge base saved");
        }}
      />
    </>
  );
}
