import { createFileRoute } from "@tanstack/react-router";
import { AnsrSignup } from "@/components/ansr-signup";

type Search = { plan?: "starter" | "pro"; sub?: boolean };

export const Route = createFileRoute("/signup")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    plan: s.plan === "starter" ? "starter" : s.plan === "pro" ? "pro" : undefined,
    sub: s.sub === 1 || s.sub === "1" || s.sub === true || s.sub === "true" ? true : undefined,
  }),
  component: SignupRoute,
});

function SignupRoute() {
  const { plan, sub } = Route.useSearch();
  return <AnsrSignup plan={plan} sub={sub} />;
}
