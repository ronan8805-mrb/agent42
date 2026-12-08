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
//                (with receipt_email set when the caller gave one, so Stripe emails the receipt)
//                stored on the row (never an amount from the call), straight to the
//                business's own Stripe account, with ANSR's fee taken off. Then the
//                call goes back to the voice agent (resume_url) or ends politely.
//
// Every request must carry a valid Twilio signature.
//
// Secrets: TWILIO_AUTH_TOKEN, STRIPE_CONNECT_KEY (or STRIPE_SECRET_KEY).
// Optional: TWILIO_PAY_CONNECTOR (the Stripe Pay Connector's unique name in Twilio,
//           default "Default"), PAY_FEE_FLAT_CENTS (default 35: Twilio Stripe connector $0.15 ≈ 14c + ANSR 20c),
//           PAY_FEE_CONNECT_PERCENT (default 0.25, Stripe's platform fee),
//           PAY_PHONE_FEE_CENTS (default 14, Twilio's Stripe connector, for the breakdown).
//
// Every step is written to payment_events (append-only) and the money split is kept on
// the call_payments row, so each payment can be traced from the call to the payout.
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
const PHONE_FEE = Number(Deno.env.get("PAY_PHONE_FEE_CENTS") ?? "14");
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
async function stripeFeeOf(charge: any, cents: number): Promise<{ cents: number; exact: boolean }> {
  const bt = typeof charge?.balance_transaction === "string" ? charge.balance_transaction : charge?.balance_transaction?.id;
  if (bt) {
    const r = await stripeGet(`balance_transactions/${bt}`);
    if (r.ok && Array.isArray(r.data?.fee_details)) {
      const fee = r.data.fee_details.filter((f: any) => f.type === "stripe_fee").reduce((n: number, f: any) => n + Number(f.amount || 0), 0);
      return { cents: fee, exact: true };
    }
  }
  const rate = rateFor(charge?.payment_method_details?.card?.country);
  return { cents: Math.ceil((cents * rate.pct) / 100) + rate.fixed, exact: false };
}

// The billing trail. Never lets a logging problem stop the call.
async function trail(payment: string, event: string, amount: number | null, stripeObject: string | null, detail: Record<string, unknown> = {}) {
  const { error } = await db.rpc("log_payment_event", {
    p_payment: payment, p_event: event, p_amount_cents: amount, p_stripe_object: stripeObject, p_actor: "system", p_detail: detail,
  });
  if (error) console.error("payment trail", payment, event, error.message);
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
    await trail(p.id, "card_requested", p.amount_cents, `request:${p.attempts + 1}`, {
      attempt: p.attempts + 1, call: params.get("CallSid"),
    });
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
      await trail(p.id, "card_failed", p.amount_cents, `attempt:${attempts}`, { attempt: attempts, reason: why.slice(0, 200), call: params.get("CallSid") });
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
        ...(p.caller_email ? { receipt_email: p.caller_email } : {}),
      },
      `ansr-callpay-${p.id}-${attempts}`,
    );

    if (ok && data.status === "succeeded") {
      const charge = data.latest_charge && typeof data.latest_charge === "object" ? data.latest_charge : null;
      const chargeId = charge?.id ?? (typeof data.latest_charge === "string" ? data.latest_charge : null);
      const feeId = typeof charge?.application_fee === "string" ? charge.application_fee : charge?.application_fee?.id ?? null;
      const transferId = typeof charge?.transfer === "string" ? charge.transfer : charge?.transfer?.id ?? null;
      const card = charge?.payment_method_details?.card ?? {};
      await trail(p.id, "charged", p.amount_cents, data.id, {
        payment_intent: data.id, charge: chargeId, transfer: transferId, connected_account: s.connect_account_id,
        card_brand: card.brand ?? brand, card_last4: card.last4 ?? last4, card_country: card.country ?? null, card_funding: card.funding ?? null,
        call: params.get("CallSid"), moto: true,
      });
      await trail(p.id, "fee_held", hold, feeId ?? `hold:${data.id}`, { application_fee: feeId });

      // Keep only Stripe's real fee + ours; give the rest of the held fee back to the business.
      let fee = hold;
      let returned = 0;
      let cardFee: { cents: number; exact: boolean } | null = null;
      try {
        cardFee = await stripeFeeOf(charge, p.amount_cents);
        fee = Math.min(hold, feeFor(p.amount_cents, cardFee.cents));
        const back = hold - fee;
        if (back > 0 && feeId) {
          const r = await stripe(`application_fees/${feeId}/refunds`, { amount: String(back), "metadata[ansr_call_payment]": p.id }, `ansr-callpay-feeback-${p.id}`);
          if (r.ok) {
            returned = back;
            await trail(p.id, "fee_returned", back, r.data?.id ?? `feeback:${feeId}`, { application_fee: feeId, card_fee_exact: cardFee.exact });
          } else {
            fee = hold;
            await trail(p.id, "fee_return_failed", back, `feeback:${feeId}`, { error: r.data?.error?.message ?? "unknown" });
          }
        } else if (back > 0) fee = hold;
      } catch (e) {
        fee = hold;
        await trail(p.id, "fee_return_failed", null, `feeback:${data.id}`, { error: e instanceof Error ? e.message : String(e) });
      }
      const platformFee = Math.round((p.amount_cents * FEE_CONNECT_PCT) / 100);
      const now = new Date().toISOString();
      await db.from("call_payments").update({
        status: "paid", attempts, fee_cents: fee, card_last4: card.last4 ?? last4, card_brand: card.brand ?? brand,
        card_country: card.country ?? null, card_funding: card.funding ?? null,
        stripe_payment_intent: data.id, stripe_charge: chargeId, stripe_transfer: transferId, stripe_application_fee: feeId,
        fee_held_cents: hold, fee_returned_cents: returned,
        card_fee_cents: cardFee?.cents ?? null, card_fee_exact: cardFee?.exact ?? null,
        platform_fee_cents: platformFee, phone_fee_cents: PHONE_FEE,
        ansr_margin_cents: cardFee ? fee - cardFee.cents - platformFee - PHONE_FEE : null,
        net_cents: p.amount_cents - fee,
        receipt_url: charge?.receipt_url ?? null, receipt_number: charge?.receipt_number ?? null,
        receipt_sent_at: p.caller_email ? now : null,
        failure_reason: null, paid_at: now, updated_at: now,
      }).eq("id", p.id);
      if (p.booking_id) {
        await db.from("bookings").update({ payment_status: p.kind === "deposit" ? "deposit_paid" : "paid" }).eq("id", p.booking_id);
      }
      if (p.caller_email) await trail(p.id, "receipt_sent", p.amount_cents, `${chargeId ?? data.id}:receipt:${p.caller_email}`, { email: p.caller_email, by: "Stripe" });
      return twiml(say(`Thank you, that's ${euro(p.amount_cents)} paid.`) + next(p, "paid"));
    }

    const why = (data?.error?.decline_code || data?.error?.message || data?.last_payment_error?.message || `Payment ${data?.status ?? "failed"}`) as string;
    await db.from("call_payments").update({
      status: "failed", attempts, card_last4: last4, card_brand: brand, failure_reason: why.slice(0, 200), updated_at: new Date().toISOString(),
    }).eq("id", p.id);
    await trail(p.id, "declined", p.amount_cents, data?.id ?? data?.error?.payment_intent?.id ?? `attempt:${attempts}`, {
      attempt: attempts, reason: why.slice(0, 200), decline_code: data?.error?.decline_code ?? null, call: params.get("CallSid"),
    });
    return twiml(say("Sorry, the card was declined.") + next(p, "failed"));
  }

  return twiml(say("Sorry, something went wrong.") + next(p, "skipped"));
});
