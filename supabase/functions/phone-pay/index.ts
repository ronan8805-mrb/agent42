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
//           default "Default"), PAY_FEE_FLAT_CENTS (default 35: Twilio Stripe connector $0.15 ≈ 14c + ANSR 20c),
//           PAY_FEE_CONNECT_PERCENT (default 0.25, Stripe's platform fee).
//
// ANSR's fee = Stripe's real card fee for that payment + 0.25% + 35c, so ANSR never loses
// on a payment, whatever the card. Stripe's fee is only known once the card is charged, so
// the charge first holds back a fee big enough for the dearest card, then the difference
// goes straight back to the business (application fee refund). The exact fee comes from
// the charge's balance transaction; if the key can't read that, the card's country gives
// the dearest rate for that kind of card.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const KEY = Deno.env.get("STRIPE_CONNECT_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const TWILIO_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN") ?? "";
const CONNECTOR = Deno.env.get("TWILIO_PAY_CONNECTOR") ?? "Default";
const FEE_FLAT = Number(Deno.env.get("PAY_FEE_FLAT_CENTS") ?? "35");
const FEE_CONNECT_PCT = Number(Deno.env.get("PAY_FEE_CONNECT_PERCENT") ?? "0.25");
const SELF = `${SUPABASE_URL}/functions/v1/phone-pay`;
const MAX_TRIES = 3;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const twiml = (inner: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { "Content-Type": "text/xml" } });
const say = (text: string) => `<Say voice="Polly.Amy" language="en-GB">${esc(text)}</Say>`;
const euro = (cents: number) => (cents % 100 === 0 ? `${cents / 100} euro` : `${(cents / 100).toFixed(2)} euro`);
// Stripe Ireland card rates (percent, fixed cents). Premium EEA is the dearest EEA rate.
const EEA = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE".split(" "));
const RATE_DEAREST = { pct: 3.15, fixed: 25 }; // cards from outside Europe
const rateFor = (country: string | null | undefined) =>
  country && EEA.has(country) ? { pct: 2.8, fixed: 25 } : country === "GB" ? { pct: 2.5, fixed: 25 } : RATE_DEAREST;
const ourPart = (cents: number) => Math.round((cents * FEE_CONNECT_PCT) / 100) + FEE_FLAT;
const capped = (cents: number, fee: number) => Math.max(0, Math.min(cents - 50, fee));
// Held back when charging: enough for the dearest card.
export const holdFor = (cents: number) =>
  capped(cents, Math.ceil((cents * RATE_DEAREST.pct) / 100) + RATE_DEAREST.fixed + ourPart(cents));
export const feeFor = (cents: number, stripeFee: number) => capped(cents, stripeFee + ourPart(cents));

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
async function stripeGet(path: string) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${KEY}` } });
  return { ok: res.ok, data: await res.json() };
}

// Stripe's own fee on this charge: exact if the key can read balance transactions,
// otherwise the dearest rate for this card's country.
async function stripeFeeOf(charge: any, cents: number): Promise<number> {
  const bt = charge?.balance_transaction;
  if (typeof bt === "string" && bt) {
    const r = await stripeGet(`balance_transactions/${bt}`);
    if (r.ok && Array.isArray(r.data?.fee_details)) {
      return r.data.fee_details.filter((f: any) => f.type === "stripe_fee").reduce((n: number, f: any) => n + Number(f.amount || 0), 0);
    }
  }
  const rate = rateFor(charge?.payment_method_details?.card?.country);
  return Math.ceil((cents * rate.pct) / 100) + rate.fixed;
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

    const hold = holdFor(p.amount_cents);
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
        application_fee_amount: String(hold),
        description: `${biz?.name ?? "ANSR"}: ${p.description}`.slice(0, 200),
        "metadata[ansr_business]": p.business_id,
        "metadata[ansr_call_payment]": p.id,
        "expand[]": "latest_charge",
      },
      `ansr-callpay-${p.id}-${attempts}`,
    );

    if (ok && data.status === "succeeded") {
      // Keep only Stripe's real fee + ours; give the rest of the held fee back to the business.
      const charge = data.latest_charge;
      let fee = hold;
      try {
        fee = Math.min(hold, feeFor(p.amount_cents, await stripeFeeOf(charge, p.amount_cents)));
        const back = hold - fee;
        const feeId = typeof charge?.application_fee === "string" ? charge.application_fee : charge?.application_fee?.id;
        if (back > 0 && feeId) {
          const r = await stripe(`application_fees/${feeId}/refunds`, { amount: String(back) }, `ansr-callpay-feeback-${p.id}`);
          if (!r.ok) fee = hold; // couldn't give it back: record what was really kept
        } else if (back > 0) fee = hold;
      } catch { fee = hold; }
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
