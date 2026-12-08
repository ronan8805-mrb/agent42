// ANSR's Stripe Payment Links (live). Each link carries the business id so the
// stripe-webhook function knows which account paid.
import type { User } from "@/lib/types";

export const PLAN_LINKS = {
  starter: "https://buy.stripe.com/9B614g9UWcTI3Qh4dGawo00",
  pro: "https://buy.stripe.com/28E4gsd789Hw3QhbG8awo01",
  elite: "https://buy.stripe.com/dRm9AMebc8Ds9aB8tWawo07",
} as const;

export const CREDIT_LINKS: Record<number, string> = {
  10: "https://buy.stripe.com/6oUeV63wy5rg86xfWoawo02",
  25: "https://buy.stripe.com/00w28k3wy8Ds5Yp9y0awo03",
  50: "https://buy.stripe.com/aFa9AM4ACbPE72t11uawo04",
  100: "https://buy.stripe.com/bJe3cogjk8DsfyZ39Cawo05",
};

// Stripe's customer portal: change plan, card, cancel, download invoices.
export const BILLING_PORTAL = "https://billing.stripe.com/p/login/9B614g9UWcTI3Qh4dGawo00";

function withAccount(link: string, user: Pick<User, "email" | "businessId">) {
  const url = new URL(link);
  if (user.businessId) url.searchParams.set("client_reference_id", user.businessId);
  if (user.email) url.searchParams.set("prefilled_email", user.email);
  return url.toString();
}

export function planCheckoutUrl(plan: "starter" | "pro" | "elite", user: Pick<User, "email" | "businessId">) {
  return withAccount(PLAN_LINKS[plan], user);
}

export function creditCheckoutUrl(euros: number, user: Pick<User, "email" | "businessId">) {
  const link = CREDIT_LINKS[euros];
  return link ? withAccount(link, user) : null;
}

export function portalUrl(user: Pick<User, "email">) {
  const url = new URL(BILLING_PORTAL);
  if (user.email) url.searchParams.set("prefilled_email", user.email);
  return url.toString();
}
