import { RequireHydrated } from "@/components/require-hydrated";
import { useAppStore } from "@/lib/store";
import { SignupPage, type PlanKey, type SignupInput } from "@/views/pages";

/** Sign-up and subscribe flow. Creates the private workspace for the picked trade. */
export function AnsrSignup({ plan, sub }: { plan?: PlanKey; sub?: boolean }) {
  const emailTaken = (email: string) =>
    useAppStore.getState().users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  function onCreate(input: SignupInput) {
    const s = useAppStore.getState();
    const res = s.startTrial({
      name: input.name,
      email: input.email,
      company: input.business,
      country: "Ireland",
      industry: input.trade,
      password: input.password,
    });
    if (!res.ok) return res;
    s.updateUser(res.userId, {
      trade: input.trade,
      chosenPlan: input.plan,
      mobile: input.mobile,
      phone: input.phone,
      website: input.website,
      ...(input.trial ? {} : { plan: input.plan, trialEndsAt: null }),
    });
    const digits = String(Math.floor(1000000 + Math.random() * 8999999));
    s.setClientNumber(res.userId, `+353 ${input.area.replace(/^0/, "")} ${digits.slice(0, 3)} ${digits.slice(3)}`);
    return { ok: true };
  }

  return (
    <RequireHydrated>
      <SignupPage key={`${plan}-${sub}`} plan={plan} sub={sub} emailTaken={emailTaken} onCreate={onCreate} />
    </RequireHydrated>
  );
}
