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
const PLAN_PRICES: Record<string, "starter" | "pro" | "elite"> = {
  price_1Uk2cC3vZ5Nzo6uOkzFB3l3v: "starter",
  price_1Uk2cD3vZ5Nzo6uOJroOtmPX: "pro",
  price_1UkEyc3vZ5Nzo6uO2Xu91Ubq: "elite",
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
    if (plan !== "starter" && plan !== "pro" && plan !== "elite") return { business, status: "ignored", note: "no plan on checkout" };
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

const CREDIT_PRICES = new Set([
  "price_1Uk2cD3vZ5Nzo6uO3bURxuHG",
  "price_1Uk2cE3vZ5Nzo6uOflFhjnHU",
  "price_1Uk2cF3vZ5Nzo6uO3sMfNp40",
  "price_1Uk2cG3vZ5Nzo6uOxCLG95aN",
]);
const linePrice = (l: any): string | null => idOf(l?.price) ?? l?.pricing?.price_details?.price ?? null;
function taxOf(inv: any): number | null {
  if (typeof inv.tax === "number") return inv.tax;
  const list = inv.total_taxes ?? inv.total_tax_amounts;
  if (Array.isArray(list)) return list.reduce((n: number, t: any) => n + (t.amount ?? 0), 0);
  return null;
}

async function invoicePaid(inv: any): Promise<Result> {
  const subscription = idOf(inv.subscription) ?? idOf(inv.parent?.subscription_details?.subscription);
  const lines: any[] = inv.lines?.data ?? [];
  const common = {
    p_invoice: inv.id,
    p_number: inv.number,
    p_total_cents: inv.amount_paid ?? inv.total ?? 0,
    p_pdf: inv.invoice_pdf ?? null,
    p_hosted: inv.hosted_invoice_url ?? null,
  };

  // Monthly plan invoice.
  if (subscription) {
    const business =
      (await businessBy("stripe_subscription_id", subscription)) ??
      (await businessBy("stripe_customer_id", idOf(inv.customer))) ??
      (await businessByEmail(inv.customer_email));
    if (!business) return { status: "ignored", note: `no ANSR account for ${inv.customer_email ?? "unknown"}` };
    const line = lines.find((l) => linePrice(l)) ?? lines[0];
    const start = line?.period?.start ?? inv.period_start;
    const end = line?.period?.end ?? inv.period_end;
    await rpc("stripe_invoice_paid", {
      p_business: business,
      p_invoice: common.p_invoice,
      p_number: common.p_number,
      p_price: linePrice(line),
      p_total_cents: common.p_total_cents,
      p_period_start: new Date(start * 1000).toISOString(),
      p_period_end: new Date(end * 1000).toISOString(),
      p_pdf: common.p_pdf ?? common.p_hosted,
      p_is_renewal: inv.billing_reason === "subscription_cycle",
      p_tax_cents: taxOf(inv),
      p_hosted: common.p_hosted,
    });
    return { business, note: `invoice ${inv.number ?? inv.id} (${inv.billing_reason})` };
  }

  // Automatic top-up (made by stripe-auto-topup) or a credit top-up paid at checkout.
  const auto = inv.metadata?.ansr_kind === "auto_topup";
  const credit = !auto && (inv.metadata?.ansr_kind === "credit" || lines.some((l) => CREDIT_PRICES.has(linePrice(l) ?? "")));
  if (!auto && !credit) return { status: "ignored", note: "not an ANSR invoice" };
  const business =
    (auto ? await businessExists(inv.metadata?.ansr_business) : null) ??
    (await businessBy("stripe_customer_id", idOf(inv.customer))) ??
    (await businessByEmail(inv.customer_email));
  if (!business) return { status: "ignored", note: `no ANSR account for ${inv.customer_email ?? "unknown"}` };
  // An automatic top-up still pending (the charging run didn't finish): confirm it now.
  if (auto && inv.metadata?.ansr_txn) {
    await rpc("finish_auto_topup", { p_txn: inv.metadata.ansr_txn, p_succeeded: true, p_payment_intent: inv.id, p_note: null });
  }
  const euros = Math.round(common.p_total_cents / 100);
  await rpc("stripe_record_invoice", {
    p_business: business,
    ...common,
    p_kind: auto ? "auto_topup" : "credit",
    p_description: auto ? `ANSR automatic top-up €${euros}` : `ANSR call credit €${euros}${euros === 100 ? " (+€10 free)" : ""}`,
    p_tax_cents: taxOf(inv),
  });
  return { business, note: `${auto ? "auto top-up" : "credit"} invoice ${inv.number ?? inv.id}` };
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

// ---------------------------------------------------------------- Elite call payments (billing trail)
// Refunds and disputes can also happen in Stripe itself, not only through ANSR. These keep
// the payment rows and the append-only trail in step with Stripe.
async function callPaymentFor(obj: any): Promise<{ id: string; business_id: string } | null> {
  const fromMeta = obj?.metadata?.ansr_call_payment;
  const pi = idOf(obj?.payment_intent);
  const charge = idOf(obj?.charge) ?? (obj?.object === "charge" ? obj.id : null);
  let q = db.from("call_payments").select("id, business_id");
  if (fromMeta && UUID.test(fromMeta)) q = q.eq("id", fromMeta);
  else if (pi) q = q.eq("stripe_payment_intent", pi);
  else if (charge) q = q.eq("stripe_charge", charge);
  else return null;
  const { data } = await q.maybeSingle();
  return data ?? null;
}

async function refundEvent(obj: any, type: string): Promise<Result> {
  const p = await callPaymentFor(obj);
  if (!p) return { status: "ignored", note: "not an ANSR call payment" };
  if (type === "charge.refunded") {
    // Charge-level total from Stripe: keeps our figure equal to Stripe's.
    const status = await rpc<string>("record_payment_refund", {
      p_payment: p.id, p_refund: `${obj.id}:total:${obj.amount_refunded}`, p_amount_cents: null,
      p_total_refunded: obj.amount_refunded ?? null, p_actor: "stripe", p_detail: { source: "Stripe", charge: obj.id },
    });
    return { business: p.business_id, note: `call payment refunded total ${obj.amount_refunded} (${status})` };
  }
  if (obj.status === "failed" || obj.status === "canceled") {
    await rpc("log_payment_event", {
      p_payment: p.id, p_event: "refund_failed", p_amount_cents: obj.amount ?? null, p_stripe_object: `${obj.id}:${obj.status}`,
      p_actor: "stripe", p_detail: { reason: obj.failure_reason ?? null },
    });
    return { business: p.business_id, note: `call payment refund ${obj.status}` };
  }
  const status = await rpc<string>("record_payment_refund", {
    p_payment: p.id, p_refund: obj.id, p_amount_cents: obj.amount ?? null, p_total_refunded: null,
    p_actor: obj.metadata?.ansr_by ?? "stripe", p_detail: { source: obj.metadata?.ansr_by ? "ANSR dashboard" : "Stripe", status: obj.status },
  });
  return { business: p.business_id, note: `call payment refund ${obj.id} (${status})` };
}

async function disputeEvent(d: any, type: string): Promise<Result> {
  const p = await callPaymentFor(d);
  if (!p) return { status: "ignored", note: "not an ANSR call payment" };
  await rpc("record_payment_dispute", {
    p_payment: p.id, p_dispute: d.id, p_status: d.status ?? null, p_amount_cents: d.amount ?? null, p_event_type: type,
    p_detail: { reason: d.reason ?? null, charge: idOf(d.charge), evidence_due_by: d.evidence_details?.due_by ?? null },
  });
  return { business: p.business_id, note: `call payment dispute ${d.status}` };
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

  // Claim the event before doing anything, so two deliveries arriving at the same
  // moment can't both add credit. A claim left by a crashed run is retaken after 5 minutes.
  const claim = await db.from("stripe_events").insert({ id: event.id, type: event.type, status: "processing" });
  if (claim.error) {
    if (claim.error.code !== "23505") return new Response("Failed, will retry", { status: 500 });
    const { data: prev } = await db.from("stripe_events").select("status, created_at").eq("id", event.id).maybeSingle();
    const stale = prev?.status === "processing" && Date.now() - new Date(prev.created_at).getTime() > 5 * 60_000;
    if (!stale) return Response.json({ received: true, duplicate: true });
    const retake = await db
      .from("stripe_events")
      .update({ created_at: new Date().toISOString() })
      .eq("id", event.id)
      .eq("status", "processing")
      .eq("created_at", prev!.created_at)
      .select("id");
    if (!retake.data?.length) return Response.json({ received: true, duplicate: true });
  }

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
      case "refund.created":
      case "refund.updated":
      case "refund.failed":
      case "charge.refunded":
        result = await refundEvent(event.data.object, event.type);
        break;
      case "charge.dispute.created":
      case "charge.dispute.updated":
      case "charge.dispute.closed":
      case "charge.dispute.funds_withdrawn":
      case "charge.dispute.funds_reinstated":
        result = await disputeEvent(event.data.object, event.type);
        break;
      default:
        result = { status: "ignored", note: "event not used" };
    }
  } catch (e) {
    console.error(event.type, event.id, e);
    // Let go of the claim, and 500 makes Stripe retry later.
    await db.from("stripe_events").delete().eq("id", event.id).eq("status", "processing");
    return new Response("Failed, will retry", { status: 500 });
  }

  await db
    .from("stripe_events")
    .update({ business_id: result.business ?? null, status: result.status ?? "done", note: result.note ?? null })
    .eq("id", event.id);
  return Response.json({ received: true });
});
