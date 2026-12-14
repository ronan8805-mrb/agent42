import type { CreditSettings, User } from "@/lib/types";
import { TRADES } from "./trade-list";

/** Prices include VAT. Extra minutes come from prepaid credit: 15c a minute for answering calls
 *  on every plan; Elite reminder calls (outbound) have their own included minutes and rate. */
export const PLANS = {
  starter: { name: "Starter", price: 99, included: 100, rate: 0.15, outIncluded: 0, outRate: 0 },
  pro: { name: "Pro", price: 149, included: 250, rate: 0.15, outIncluded: 0, outRate: 0 },
  elite: { name: "Elite", price: 249, included: 400, rate: 0.15, outIncluded: 100, outRate: 0.23 },
} as const;
export const TRIAL = { hours: 24, minutes: 60 } as const;
export const CREDIT_PACKS = [10, 25, 50, 100] as const;
export const CREDIT_BONUS: Record<number, number> = { 100: 10 };

const ALIASES: Record<string, string> = {
  salons: "salon", hair: "salon", barbers: "barber", clinic: "dental", clinics: "dental", dentist: "dental",
  restaurant: "resto", restaurants: "resto", coffee: "resto", cafe: "resto", hospitality: "resto",
  trades: "plumber", garages: "garage", hotels: "hotel", gyms: "gym", "professional-services": "solicitor",
  legal: "solicitor", property: "property", logistics: "courier", retail: "clean",
  laundry: "laundry", laundrette: "laundry", launderette: "laundry", "dry-cleaning": "laundry", "dry cleaning": "laundry", linen: "laundry",
};

/** The trade template a customer's dashboard and knowledge base use. */
export function tradeOf(user: Pick<User, "trade" | "industry"> | null | undefined): string {
  const raw = (user?.trade || user?.industry || "").toLowerCase().trim();
  if (TRADES.some((t) => t.id === raw)) return raw;
  if (ALIASES[raw]) return ALIASES[raw];
  const byLabel = TRADES.find((t) => t.label.toLowerCase() === raw || raw.includes(t.id));
  return byLabel ? byLabel.id : "salon";
}

/** Starter keeps Starter features; Pro and Elite get Pro features. The free trial always shows Pro,
 *  whatever plan was picked at sign-up, to show off the dashboard, statistics and recordings. */
export function planOf(user: Pick<User, "plan" | "chosenPlan"> | null | undefined): "starter" | "pro" {
  return user?.plan === "starter" ? "starter" : "pro";
}

/** Elite is Pro plus AI reminder calls and card payments on calls. Paid Elite accounts only. */
export function isElite(user: Pick<User, "plan" | "chosenPlan"> | null | undefined): boolean {
  return user?.plan === "elite";
}

export const DEFAULT_CREDIT: CreditSettings = { bal: 0, auto: true, pack: 25, limit: 100 };
export function creditOf(user: Pick<User, "credit"> | null | undefined): CreditSettings {
  return { ...DEFAULT_CREDIT, ...(user?.credit ?? {}) };
}
