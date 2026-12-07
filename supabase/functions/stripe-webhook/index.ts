// ANSR: Stripe webhook.
// Stripe calls this after every payment. It checks the event really came from
// Stripe (signature), then switches plans, adds prepaid credit and records
// invoices in Supabase. Customers never call it.
//
// Secret needed: STRIPE_WEBHOOK_SECRET (whsec_...). SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CREDIT_PACKS = new Set([1000, 2500, 5000, 10000]);
const PLAN_PRICES: Record<string, "starter" | "pro"> = {
  price_1Uk2cC3vZ5Nzo6uOkzFB3l3v: "starter",
  price_1Uk2cD3vZ5Nzo6uOJroOtmPX: "pro",
};

// ---------------------------------------------------------------- signature
async function verify(raw: string, header: string | null, secret: string): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false; // 5 minute tolerance
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && timingSafeEqual(s, hex));
}
function timingSafeEqual(a: string, b: string) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------------------------------------------------------------- helpers
const idOf = (x: unknown): string | null =>
  typeof x === "string" ? x : x && typeof x === "object" && "id" in x ? String((x as { id: string }).id) : null;

async function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw Object.assign(new Error(`${fn}: ${error.message}`), { code: error.code });
  return data as T;
}

async function businessExists(id: string | null | undefined): Promise<string | null> {
  if (!id || !UUID.test(id)) return null;
  const { data } = await db.from("businesses").select("id").eq("id", id).maybeSingle();
  return data?.id ?? null;
}
async function businessBy(col: "stripe_subscription_id" | "stripe_customer_id", value: string | null) {
  if (!value) return null;
  const { data } = await db.from("businesses").select("id").eq(col, value).maybeSingle();
  return data?.id ?? null;
}
async function businessByEmail(email: string | null | undefined): Promise<string | null> {
  if (!email) return null;
  return (await rpc<string | null>("stripe_business_by_email", { p_email: email })) ?? null;
}

// ---------------------------------------------------------------- handlers
type Result = { business?: string | null; status?: "done" | "ignored"; note?: string };

async function checkoutCompleted(s: any): Promise<Result> {
  const kind = s.metadata?.ansr_kind;
  const email = s.customer_details?.email ?? s.customer_email;
  const business = (await businessExists(s.client_reference_id)) ?? (await businessByEmail(email));
  if (!business) return { status: "ignored", note: `no ANSR account for ${email ?? "unknown email"}` };
  const customer = idOf(s.customer);

  if (s.mode === "subscription" || kind === "plan") {
    const plan = s.metadata?.ansr_plan;
    if (plan !== "starter" && plan !== "pro") return { business, status: "ignored", note: "no plan on checkout" };
    await rpc("stripe_activate_plan", {
      p_business: business,
      p_plan: plan,
      p_customer: customer,
      p_subscription: idOf(s.subscription),
    });
    return { business, note: `plan ${plan}` };
  }

  if (kind === "credit") {
    if (s.payment_status !== "paid") return { business, status: "ignored", note: "payment not finished yet" };
    const cents = Number(s.metadata?.ansr_credit_cents);
    // Prices include VAT, so the subtotal is the pack price whatever tax Stripe works out.
    const paidFor = s.amount_subtotal ?? s.amount_total;
    if (!CREDIT_PACKS.has(cents) || paidFor !== cents) {
      return { business, status: "ignored", note: `credit amount mismatch ${cents}/${paidFor}` };
    }
    if (customer) await rpc("stripe_set_customer", { p_business: business, p_customer: customer });
    try {
      await rpc("add_credit", { p_business: business, p_amount_cents: cents, p_kind: "topup", p_payment_intent: s.id });
    } catch (e) {
      if ((e as { code?: string }).code === "23505") return { business, note: "credit already added" };
      throw e;
    }
    return { business, note: `credit ${cents}` };
  }
  return { business, status: "ignored", note: "not an ANSR checkout" };
}

async function invoicePaid(inv: any): Promise<Result> {
  const subscription = idOf(inv.subscription) ?? idOf(inv.parent?.subscription_details?.subscription);
  if (!subscription) return { status: "ignored", note: "not a subscription invoice" };
  const business =
    (await businessBy("stripe_subscription_id", subscription)) ??
    (await businessBy("stripe_customer_id", idOf(inv.customer))) ??
    (await businessByEmail(inv.customer_email));
  if (!business) return { status: "ignored", note: `no ANSR account for ${inv.customer_email ?? "unknown"}` };
  const line = inv.lines?.data?.find((l: any) => idOf(l.price) ?? l.pricing?.price_details?.price) ?? inv.lines?.data?.[0];
  const price = idOf(line?.price) ?? line?.pricing?.price_details?.price ?? null;
  const start = line?.period?.start ?? inv.period_start;
  const end = line?.period?.end ?? inv.period_end;
  await rpc("stripe_invoice_paid", {
    p_business: business,
    p_invoice: inv.id,
    p_number: inv.number,
    p_price: price,
    p_total_cents: inv.amount_paid ?? inv.total ?? 0,
    p_period_start: new Date(start * 1000).toISOString(),
    p_period_end: new Date(end * 1000).toISOString(),
    p_pdf: inv.invoice_pdf ?? inv.hosted_invoice_url ?? null,
    p_is_renewal: inv.billing_reason === "subscription_cycle",
  });
  return { business, note: `invoice ${inv.number ?? inv.id} (${inv.billing_reason})` };
}

async function subscriptionChanged(sub: any): Promise<Result> {
  const item = sub.items?.data?.[0];
  const price = idOf(item?.price);
  const business = await rpc<string | null>("stripe_subscription_changed", {
    p_subscription: sub.id,
    p_status: sub.status,
    p_price: price && PLAN_PRICES[price] ? price : null,
  });
  if (!business) return { status: "ignored", note: "subscription not linked yet" };
  return { business, note: `subscription ${sub.status}` };
}

// ---------------------------------------------------------------- server
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return new Response("Webhook secret not set", { status: 500 });

  const raw = await req.text();
  if (!(await verify(raw, req.headers.get("stripe-signature"), secret))) {
    return new Response("Bad signature", { status: 400 });
  }
  const event = JSON.parse(raw);

  const { data: seen } = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seen) return Response.json({ received: true, duplicate: true });

  let result: Result;
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        result = await checkoutCompleted(event.data.object);
        break;
      case "invoice.paid":
        result = await invoicePaid(event.data.object);
        break;
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        result = await subscriptionChanged(event.data.object);
        break;
      default:
        result = { status: "ignored", note: "event not used" };
    }
  } catch (e) {
    console.error(event.type, event.id, e);
    // 500 makes Stripe retry later.
    return new Response("Failed, will retry", { status: 500 });
  }

  await db.from("stripe_events").insert({
    id: event.id,
    type: event.type,
    business_id: result.business ?? null,
    status: result.status ?? "done",
    note: result.note ?? null,
  });
  return Response.json({ received: true });
});
