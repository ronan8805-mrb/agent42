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
// POST { action: "refund", id, password, amountCents? } (signed in) → refunds a call payment (whole or part)
//      The account password must be typed again: it's checked with Supabase Auth before
//      any money moves. 5 wrong passwords in 15 minutes locks refunds for 15 minutes.
//      The caller gets their money back in full; ANSR's fee isn't returned (the card fee and
//      phone charge are already spent), so the refund comes out of the business's balance.
//      Every refund is written to the payment trail with who did it and Stripe's refund ID.
// POST { action: "send_receipt", id, email } (signed in) → Stripe emails the caller's receipt
//      to that address (setting receipt_email on the charge makes Stripe send it). Stripe only
//      sends when the address changes, so for the same address the receipt link is returned.
//
// Secrets: STRIPE_CONNECT_KEY (or STRIPE_SECRET_KEY) with Connect permissions,
//          STRIPE_PUBLISHABLE_KEY optional (the live one is built in below).
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const KEY = Deno.env.get("STRIPE_CONNECT_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = (() => {
  try {
    const keys = Object.values(JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}") as Record<string, string>).filter(Boolean);
    if (keys.length) return keys[0];
  } catch { /* fall back to the legacy anon key */ }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
})();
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
  return { userId: data.user.id, userEmail: data.user.email ?? null, businessId: m.business_id as string };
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

// ---------- refund password check
const LOCK_TRIES = 5;
const LOCK_MINUTES = 15;
async function checkPassword(businessId: string, paymentId: string, userId: string, email: string | null, password: unknown, who: string) {
  if (typeof password !== "string" || !password) throw new Error("Type your ANSR password to refund");
  if (!email || !ANON) throw new Error("Refunds can't be checked right now. Try again later.");
  const since = new Date(Date.now() - LOCK_MINUTES * 60_000).toISOString();
  const { count } = await db
    .from("payment_events")
    .select("id", { count: "exact", head: true })
    .eq("business_id", businessId)
    .eq("event", "note")
    .eq("detail->>kind", "refund_password_wrong")
    .gte("created_at", since);
  if ((count ?? 0) >= LOCK_TRIES) throw new Error(`Too many wrong passwords. Refunds are locked for ${LOCK_MINUTES} minutes.`);
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok && body?.user?.id === userId) return;
  if (res.status === 400 || res.status === 401 || (res.ok && body?.user?.id !== userId)) {
    await db.rpc("log_payment_event", {
      p_payment: paymentId, p_event: "note", p_amount_cents: null, p_stripe_object: null, p_actor: who,
      p_detail: { kind: "refund_password_wrong", text: "Refund blocked: wrong password" },
    });
    throw new Error("That password isn't right");
  }
  throw new Error("Couldn't check your password. Try again in a minute.");
}

async function refund(businessId: string, id: string, who: string, amountCents?: number) {
  const { data: p } = await db.from("call_payments").select("*").eq("id", id).eq("business_id", businessId).maybeSingle();
  if (!p) throw new Error("Payment not found");
  if (!["paid", "partly_refunded"].includes(p.status) || !p.stripe_payment_intent) throw new Error("Only paid payments can be refunded");
  const left = p.amount_cents - p.refunded_cents;
  const amount = Math.min(left, amountCents && amountCents > 0 ? Math.round(amountCents) : left);
  if (amount <= 0) throw new Error("Nothing left to refund");
  let r: any;
  try {
    r = await stripe(
      "refunds",
      {
        payment_intent: p.stripe_payment_intent,
        amount,
        reverse_transfer: true,
        refund_application_fee: false,
        metadata: { ansr_call_payment: id, ansr_reference: p.reference ?? "", ansr_by: who },
      },
      `ansr-refund-${id}-${p.refunded_cents}-${amount}`,
    );
  } catch (e) {
    await db.rpc("log_payment_event", {
      p_payment: id, p_event: "refund_failed", p_amount_cents: amount, p_stripe_object: null, p_actor: who,
      p_detail: { error: e instanceof Error ? e.message : String(e) },
    });
    throw e;
  }
  const { data: status, error } = await db.rpc("record_payment_refund", {
    p_payment: id, p_refund: r.id, p_amount_cents: amount, p_total_refunded: null, p_actor: who,
    p_detail: { status: r.status, reverse_transfer: true, fee_returned: false, source: "ANSR dashboard" },
  });
  if (error) throw new Error(error.message);
  const { data: after } = await db.from("call_payments").select("refunded_cents").eq("id", id).single();
  return { status, refundedCents: after?.refunded_cents ?? p.refunded_cents + amount, refund: r.id };
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
async function sendReceipt(businessId: string, id: string, rawEmail: unknown, who: string) {
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 200) throw new Error("That email doesn't look right");
  const { data: p } = await db.from("call_payments").select("*").eq("id", id).eq("business_id", businessId).maybeSingle();
  if (!p) throw new Error("Payment not found");
  if (!["paid", "partly_refunded", "refunded"].includes(p.status) || !p.stripe_charge) throw new Error("Receipts are for paid payments");
  if (p.receipt_sent_at && p.caller_email === email) {
    return { sent: false, url: p.receipt_url, message: "Already sent to that address. Copy the receipt link and send it on instead." };
  }
  let ch: any;
  try {
    ch = await stripe(`charges/${p.stripe_charge}`, { receipt_email: email });
  } catch (e) {
    await db.rpc("log_payment_event", {
      p_payment: id, p_event: "receipt_failed", p_amount_cents: null, p_stripe_object: null, p_actor: who,
      p_detail: { email, error: e instanceof Error ? e.message : String(e) },
    });
    throw e;
  }
  const now = new Date().toISOString();
  await db.from("call_payments").update({
    caller_email: email, receipt_url: ch.receipt_url ?? p.receipt_url, receipt_number: ch.receipt_number ?? p.receipt_number,
    receipt_sent_at: now, updated_at: now,
  }).eq("id", id);
  await db.rpc("log_payment_event", {
    p_payment: id, p_event: "receipt_sent", p_amount_cents: p.amount_cents, p_stripe_object: `${p.stripe_charge}:receipt:${email}`, p_actor: who,
    p_detail: { email, by: "Stripe", resent: true },
  });
  return { sent: true, url: ch.receipt_url ?? p.receipt_url };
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
        {
          const { data: mine } = await db.from("call_payments").select("id").eq("id", body.id).eq("business_id", who.businessId).maybeSingle();
          if (!mine) return json({ error: "Payment not found" }, 404);
        }
        await checkPassword(who.businessId, body.id, who.userId, who.userEmail, body.password, `user:${who.userId}${who.userEmail ? ` (${who.userEmail})` : ""}`);
        return json(await refund(who.businessId, body.id, `user:${who.userId}${who.userEmail ? ` (${who.userEmail})` : ""}`, typeof body.amountCents === "number" ? body.amountCents : undefined));
      case "send_receipt":
        if (typeof body.id !== "string") return json({ error: "Missing payment" }, 400);
        return json(await sendReceipt(who.businessId, body.id, body.email, `user:${who.userId}${who.userEmail ? ` (${who.userEmail})` : ""}`));
      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    console.error("stripe-connect", body.action, e);
    return json({ error: e instanceof Error ? e.message : "Something went wrong" }, 400);
  }
});
