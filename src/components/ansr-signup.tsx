import { RequireHydrated } from "@/components/require-hydrated";
import { signUpWithSupabase } from "@/lib/ansr/supabase-account";
import { SignupPage, type PlanKey, type SignupInput } from "@/views/pages";

/**
 * Sign-up and subscribe flow. Creates the account in Supabase: the login, the
 * business for the picked trade on a free trial, its knowledge base and its
 * prepaid credit account.
 */
export function AnsrSignup({ plan, sub, trade }: { plan?: PlanKey; sub?: boolean; trade?: string }) {
  async function onCreate(input: SignupInput) {
    return signUpWithSupabase({
      name: input.name,
      business: input.business,
      email: input.email,
      mobile: input.mobile,
      password: input.password,
      phone: input.phone,
      website: input.website,
      trade: input.trade,
      plan: input.plan,
      area: input.area,
    });
  }

  return (
    <RequireHydrated>
      <SignupPage key={`${plan}-${sub}-${trade}`} plan={plan} sub={sub} trade={trade} onCreate={onCreate} />
    </RequireHydrated>
  );
}
