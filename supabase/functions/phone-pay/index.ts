// ANSR: card payments typed on the phone keypad (Elite).
//
// The voice agent creates a call_payments row (create_call_payment) and sends the
// live call here:  <Redirect method="POST">…/phone-pay?step=start&p=<payment id></Redirect>
//
//   step=start   Twilio asks → we answer with <Pay>. The caller types card number,
//                expiry and security code on the keypad. Twilio's PCI mode keeps the
//                tones out of the AI, the recording and the transcript, and hands the
//                card to Stripe, which gives back a payment method (pm_…).
//   step=result  Twilio posts the result → we charge the card in Stripe for the amount
//                stored on the row (never an amount from the call), straight to the
//                business's own Stripe account, with ANSR's fee taken off. Then the
//                call goes back to the voice agent (resume_url) or ends politely.
//
// Every request must carry a valid Twilio signature.
//
// Secrets: TWILIO_AUTH_TOKEN, STRIPE_CONNECT_KEY (or STRIPE_SECRET_KEY).
// Optional: TWILIO_PAY_CONNECTOR (the Stripe Pay Connector's unique name in Twilio,
//           default "Default"), PAY_FEE_PERCENT (default 1.75), PAY_FEE_FIXED_CENTS (default 55).
// The fee covers Stripe (about 1.5% + 25c on EU cards, more on others), Twilio's per-payment
// charge and our running costs. Stripe fees are charged to ANSR, not the business.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("STRIPE_CONNECT_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const TWILIO_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN") ?? "";
const CONNECTOR = Deno.env.get("TWILIO_PAY_CONNECTOR") ?? "Default";
const FEE_PCT = Number(Deno.env.get("PAY_FEE_PERCENT") ?? "1.75");
const FEE_FIXED = Number(Deno.env.get("PAY_FEE_FIXED_CENTS") ?? "55");
const SELF = `${SUPABASE_URL}/functions/v1/phone-pay`;
const MAX_TRIES = 3;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const twiml = (inner: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { "Content-Type": "text/xml" } });
const say = (text: string) => `<Say voice="Polly.Amy" language="en-GB">${esc(text)}</Say>`;
const euro = (cents: number) => (cents % 100 === 0 ? `${cents / 100} euro` : `${(cents / 100).toFixed(2)} euro`);
export const feeFor = (cents: number) => Math.min(cents - 50, Math.round((cents * FEE_PCT) / 100) + FEE_FIXED);

// ---------- Twilio signature: base64(HMAC-SHA1(token, url + sorted key/value pairs))
async function validTwilio(req: Request, url: string, params: URLSearchParams) {
  const sig = req.headers.get("x-twilio-signature");
  if (!sig || !TWILIO_TOKEN) return false;
  const keys = [...new Set([...params.keys()])].sort();
  const data = url + keys.map((k) => k + params.getAll(k).join("")).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(TWILIO_TOKEN), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  const expected = btoa(String.fromCharCode(...mac));
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

// ---------- Stripe
async function stripe(path: string, body: Record<string, string>, idem: string) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": idem },
    body: new URLSearchParams(body),
  });
  return { ok: res.ok, data: await res.json() };
}

// Back to the voice agent, or a polite goodbye if there is none.
function next(p: { resume_url: string | null }, outcome: "paid" | "failed" | "skipped") {
  if (p.resume_url && /^https:\/\//.test(p.resume_url)) {
    const u = new URL(p.resume_url);
    u.searchParams.set("payment", outcome);
    return `<Redirect method="POST">${esc(u.toString())}</Redirect>`;
  }
  return outcome === "paid" ? `${say("Thanks for calling. Goodbye.")}<Hangup/>` : `${say("Someone from the team will be in touch. Goodbye.")}<Hangup/>`;
}

async function loadPayment(id: string | null) {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db.from("call_payments").select("*").eq("id", id).maybeSingle();
  return data;
}

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const publicUrl = SELF + u.search; // the exact address Twilio called
  const params = req.method === "POST" ? new URLSearchParams(await req.text()) : new URLSearchParams();
  if (!(await validTwilio(req, publicUrl, params))) return new Response("Forbidden", { status: 403 });

  const p = await loadPayment(u.searchParams.get("p"));
  if (!p) return twiml(say("Sorry, I couldn't find that payment.") + "<Hangup/>");
  const { data: biz } = await db.from("businesses").select("name").eq("id", p.business_id).single();
  const { data: s } = await db.from("payment_settings").select("connect_account_id, charges_enabled").eq("business_id", p.business_id).maybeSingle();
  if (!KEY || !s?.connect_account_id || !s.charges_enabled) {
    return twiml(say("Sorry, card payments aren't available right now.") + next(p, "skipped"));
  }

  // ---------------------------------------------------------------- ask for the card
  if (u.searchParams.get("step") === "start") {
    if (p.status !== "pending" && p.status !== "failed") return twiml(next(p, p.status === "paid" ? "paid" : "skipped"));
    if (p.attempts >= MAX_TRIES) return twiml(say("Sorry, I can't take the card this time.") + next(p, "failed"));
    const action = `${SELF}?step=result&p=${p.id}`;
    const who = biz?.name ? ` to ${biz.name}` : "";
    return twiml(
      `<Pay paymentConnector="${esc(CONNECTOR)}" tokenType="payment-method" chargeAmount="0" paymentMethod="credit-card"` +
        ` validCardTypes="visa mastercard amex maestro" securityCode="true" postalCode="false" timeout="10" maxAttempts="2"` +
        ` language="en-GB" description="${esc(p.description.slice(0, 120))}" action="${esc(action)}">` +
        `<Prompt for="payment-card-number">${say(`To pay ${euro(p.amount_cents)}${who}, please type your card number on your keypad, then press the hash key. I won't hear the numbers.`)}</Prompt>` +
        `<Prompt for="payment-card-number" errorType="invalid-card-number">${say("That card number didn't work. Please type it again, then press hash.")}</Prompt>` +
        `<Prompt for="expiration-date">${say("Now the expiry date: two digits for the month, then two for the year.")}</Prompt>` +
        `<Prompt for="security-code">${say("And the security code on the back of the card.")}</Prompt>` +
        `</Pay>`,
    );
  }

  // ---------------------------------------------------------------- charge it
  if (u.searchParams.get("step") === "result") {
    if (p.status === "paid") return twiml(say("That's already paid, thank you.") + next(p, "paid"));
    const attempts = p.attempts + 1;
    const token = params.get("PaymentToken") ?? "";
    const last4 = (params.get("PaymentCardNumber") ?? "").replace(/\D/g, "").slice(-4) || null;
    const brand = params.get("PaymentCardType") || null;

    if (params.get("Result") !== "success" || !token.startsWith("pm_")) {
      const why = params.get("PaymentError") || params.get("Result") || "Card details not completed";
      await db.from("call_payments").update({ status: "failed", attempts, failure_reason: why.slice(0, 200), updated_at: new Date().toISOString() }).eq("id", p.id);
      return twiml(say("Sorry, that didn't go through.") + next(p, "failed"));
    }

    const fee = Math.max(0, feeFor(p.amount_cents));
    const { ok, data } = await stripe(
      "payment_intents",
      {
        amount: String(p.amount_cents),
        currency: "eur",
        payment_method: token,
        "payment_method_types[]": "card",
        "payment_method_options[card][moto]": "true", // phone order: no bank app approval needed
        confirm: "true",
        on_behalf_of: s.connect_account_id,
        "transfer_data[destination]": s.connect_account_id,
        application_fee_amount: String(fee),
        description: `${biz?.name ?? "ANSR"}: ${p.description}`.slice(0, 200),
        "metadata[ansr_business]": p.business_id,
        "metadata[ansr_call_payment]": p.id,
      },
      `ansr-callpay-${p.id}-${attempts}`,
    );

    if (ok && data.status === "succeeded") {
      const now = new Date().toISOString();
      await db.from("call_payments").update({
        status: "paid", attempts, fee_cents: fee, card_last4: last4, card_brand: brand,
        stripe_payment_intent: data.id, failure_reason: null, paid_at: now, updated_at: now,
      }).eq("id", p.id);
      if (p.booking_id) {
        await db.from("bookings").update({ payment_status: p.kind === "deposit" ? "deposit_paid" : "paid" }).eq("id", p.booking_id);
      }
      return twiml(say(`Thank you, that's ${euro(p.amount_cents)} paid.`) + next(p, "paid"));
    }

    const why = (data?.error?.decline_code || data?.error?.message || data?.last_payment_error?.message || `Payment ${data?.status ?? "failed"}`) as string;
    await db.from("call_payments").update({
      status: "failed", attempts, card_last4: last4, card_brand: brand, failure_reason: why.slice(0, 200), updated_at: new Date().toISOString(),
    }).eq("id", p.id);
    return twiml(say("Sorry, the card was declined.") + next(p, "failed"));
  }

  return twiml(say("Sorry, something went wrong.") + next(p, "skipped"));
});
