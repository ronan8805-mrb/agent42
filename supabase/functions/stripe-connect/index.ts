// ANSR: card payments for Elite businesses (Stripe Connect).
//
// Every Elite business gets its own Stripe account under ANSR's platform. The
// sign-up form is Stripe's own, shown inside the ANSR dashboard (embedded
// onboarding), so they never leave the site. Money from calls goes to them.
//
// POST { action: "session" }                 (signed in) → { clientSecret, publishableKey }
//      creates their Stripe account the first time, then a short-lived session
//      for the embedded sign-up form
// POST { action: "status" }                  (signed in) → { connected, chargesEnabled, payoutsEnabled, detailsSubmitted, due }
// POST { action: "dashboard" }               (signed in) → { url } one-time link to their Stripe Express dashboard
// POST { action: "refund", id, amountCents? } (signed in) → refunds a call payment (whole or part)
//
// Secrets: STRIPE_CONNECT_KEY (or STRIPE_SECRET_KEY) with Connect permissions,
//          STRIPE_PUBLISHABLE_KEY optional (the live one is built in below).
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const KEY = Deno.env.get("STRIPE_CONNECT_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY") ?? "";
// Publishable key: public by design (it is shown in every browser that loads Stripe).
const PK =
  Deno.env.get("STRIPE_PUBLISHABLE_KEY") ??
  "pk_live_51Ujjmb3vZ5Nzo6uO2RhUyKPJbxdSHONqX9JdSSNIwCCfRuED5KLmpbmPiuL4YUWANksLyJytNb9zkGtRS74zJqyB00vyjVsgp5";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

// ---------- Stripe (form-encoded, nested keys flattened: a[b][c]=v)
function form(obj: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (typeof x === "object" ? form(x as Record<string, unknown>, `${key}[${i}]`, out) : out.append(`${key}[]`, String(x))));
    else if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.append(key, String(v));
  }
  return out;
}
async function stripe(path: string, body?: Record<string, unknown>, idem?: string) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(idem ? { "Idempotency-Key": idem } : {}),
    },
    body: body ? form(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? `Stripe error ${res.status}`);
  return data;
}

// ---------- who is calling
async function caller(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: m } = await db
    .from("business_members")
    .select("business_id")
    .eq("user_id", data.user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!m) return null;
  return { userEmail: data.user.email ?? null, businessId: m.business_id as string };
}

async function settingsOf(businessId: string) {
  const { data } = await db.from("payment_settings").select("*").eq("business_id", businessId).maybeSingle();
  return data;
}

async function refreshStatus(businessId: string, accountId: string) {
  const a = await stripe(`accounts/${accountId}`);
  const row = {
    charges_enabled: !!a.charges_enabled,
    payouts_enabled: !!a.payouts_enabled,
    details_submitted: !!a.details_submitted,
    updated_at: new Date().toISOString(),
  };
  await db.from("payment_settings").update(row).eq("business_id", businessId);
  return {
    connected: true,
    chargesEnabled: row.charges_enabled,
    payoutsEnabled: row.payouts_enabled,
    detailsSubmitted: row.details_submitted,
    due: (a.requirements?.currently_due ?? []).length as number,
    disabledReason: (a.requirements?.disabled_reason ?? null) as string | null,
  };
}

// ---------- actions
async function session(businessId: string, email: string | null) {
  if (!PK) throw new Error("Card payments are being switched on. Try again later.");
  let s = await settingsOf(businessId);
  let accountId: string | null = s?.connect_account_id ?? null;
  if (!accountId) {
    const { data: b } = await db.from("businesses").select("name, website").eq("id", businessId).single();
    const acct = await stripe(
      "accounts",
      {
        country: "IE",
        email: email ?? undefined,
        business_profile: {
          name: b?.name ?? undefined,
          url: b?.website && /^https?:\/\//.test(b.website) ? b.website : undefined,
          product_description: "Bookings and deposits taken over the phone by ANSR",
        },
        controller: {
          fees: { payer: "application" },
          losses: { payments: "application" },
          stripe_dashboard: { type: "express" },
          requirement_collection: "stripe",
        },
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        metadata: { ansr_business: businessId },
      },
      `ansr-connect-${businessId}`,
    );
    accountId = acct.id as string;
    await db.from("payment_settings").upsert(
      { business_id: businessId, connect_account_id: accountId, updated_at: new Date().toISOString() },
      { onConflict: "business_id" },
    );
    s = await settingsOf(businessId);
  }
  const sess = await stripe("account_sessions", {
    account: accountId,
    components: {
      account_onboarding: { enabled: true, features: { external_account_collection: true } },
      notification_banner: { enabled: true, features: { external_account_collection: true } },
    },
  });
  return { clientSecret: sess.client_secret as string, publishableKey: PK };
}

async function refund(businessId: string, id: string, amountCents?: number) {
  const { data: p } = await db.from("call_payments").select("*").eq("id", id).eq("business_id", businessId).maybeSingle();
  if (!p) throw new Error("Payment not found");
  if (!["paid", "partly_refunded"].includes(p.status) || !p.stripe_payment_intent) throw new Error("Only paid payments can be refunded");
  const left = p.amount_cents - p.refunded_cents;
  const amount = Math.min(left, amountCents && amountCents > 0 ? Math.round(amountCents) : left);
  if (amount <= 0) throw new Error("Nothing left to refund");
  await stripe(
    "refunds",
    {
      payment_intent: p.stripe_payment_intent,
      amount,
      reverse_transfer: true,
      refund_application_fee: true,
      metadata: { ansr_call_payment: id },
    },
    `ansr-refund-${id}-${p.refunded_cents}-${amount}`,
  );
  const refunded = p.refunded_cents + amount;
  const status = refunded >= p.amount_cents ? "refunded" : "partly_refunded";
  await db.from("call_payments").update({ refunded_cents: refunded, status, updated_at: new Date().toISOString() }).eq("id", id);
  if (status === "refunded" && p.booking_id) await db.from("bookings").update({ payment_status: null }).eq("id", p.booking_id);
  return { status, refundedCents: refunded };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!KEY) return json({ error: "Card payments are being switched on. Try again later." }, 503);

  const who = await caller(req);
  if (!who) return json({ error: "Sign in first" }, 401);
  const { data: elite } = await db.rpc("business_is_elite", { p_business: who.businessId });
  if (!elite) return json({ error: "Card payments on calls are part of the Elite plan" }, 403);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch { /* empty body */ }

  try {
    switch (body.action) {
      case "session":
        return json(await session(who.businessId, who.userEmail));
      case "status": {
        const s = await settingsOf(who.businessId);
        if (!s?.connect_account_id) return json({ connected: false });
        return json(await refreshStatus(who.businessId, s.connect_account_id));
      }
      case "dashboard": {
        const s = await settingsOf(who.businessId);
        if (!s?.connect_account_id || !s.details_submitted) return json({ error: "Finish setting up card payments first" }, 400);
        const link = await stripe(`accounts/${s.connect_account_id}/login_links`, {});
        return json({ url: link.url });
      }
      case "refund":
        if (typeof body.id !== "string") return json({ error: "Missing payment" }, 400);
        return json(await refund(who.businessId, body.id, typeof body.amountCents === "number" ? body.amountCents : undefined));
      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    console.error("stripe-connect", body.action, e);
    return json({ error: e instanceof Error ? e.message : "Something went wrong" }, 400);
  }
});
