// ANSR: automatic credit top-ups.
// pg_cron calls this every 5 minutes (with the x-ansr-cron token; anyone else gets 403). It claims accounts whose credit is low
// (the database decides, inside each customer's monthly limit), charges the card
// they already saved with Stripe, and records the result.
//
// Each top-up is a Stripe invoice with VAT, so the customer gets a proper VAT
// invoice. If the key can't make invoices (or the customer has no address for
// VAT), it falls back to a plain card charge.
//
// Secret needed: STRIPE_SECRET_KEY (a restricted key: PaymentIntents write,
// Customers read, PaymentMethods read, Invoices write). Until it is set this does nothing.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function stripe(key: string, path: string, init: { method?: string; body?: Record<string, string>; idem?: string } = {}) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(init.idem ? { "Idempotency-Key": init.idem } : {}),
    },
    body: init.body ? new URLSearchParams(init.body) : undefined,
  });
  return { ok: res.ok, data: await res.json() };
}

const CREDIT_PRICE: Record<number, string> = {
  1000: "price_1Uk2cD3vZ5Nzo6uO3bURxuHG",
  2500: "price_1Uk2cE3vZ5Nzo6uOflFhjnHU",
  5000: "price_1Uk2cF3vZ5Nzo6uO3sMfNp40",
  10000: "price_1Uk2cG3vZ5Nzo6uOxCLG95aN",
};

type Charge = { ok: boolean; ref: string | null; note: string | null; charged: boolean };

// Invoice route: draft → line → finalise → pay. Anything failing before "pay"
// deletes the draft and returns charged:false so the caller can fall back.
async function chargeByInvoice(key: string, row: Row, pm: string): Promise<Charge> {
  const price = CREDIT_PRICE[row.amount_cents];
  if (!price) return { ok: false, ref: null, note: "no price", charged: false };
  const meta = {
    "metadata[ansr_kind]": "auto_topup",
    "metadata[ansr_business]": row.business_id,
    "metadata[ansr_txn]": row.txn_id,
  };
  const inv = await stripe(key, "invoices", {
    method: "POST",
    idem: `ansr-auto-inv-${row.txn_id}`,
    body: {
      customer: row.customer,
      collection_method: "charge_automatically",
      auto_advance: "false",
      pending_invoice_items_behavior: "exclude",
      "automatic_tax[enabled]": "true",
      default_payment_method: pm,
      description: "ANSR automatic top-up of prepaid call credit",
      ...meta,
    },
  });
  if (!inv.ok) return { ok: false, ref: null, note: inv.data?.error?.message ?? "invoice failed", charged: false };
  const id = inv.data.id as string;
  const drop = async (why: string): Promise<Charge> => {
    await stripe(key, `invoices/${id}`, { method: "DELETE" });
    return { ok: false, ref: null, note: why, charged: false };
  };
  const item = await stripe(key, "invoiceitems", {
    method: "POST",
    idem: `ansr-auto-item-${row.txn_id}`,
    body: { customer: row.customer, invoice: id, price, ...meta },
  });
  if (!item.ok) return drop(item.data?.error?.message ?? "invoice line failed");
  const fin = await stripe(key, `invoices/${id}/finalize`, { method: "POST", idem: `ansr-auto-fin-${row.txn_id}`, body: { auto_advance: "false" } });
  if (!fin.ok) return drop(fin.data?.error?.message ?? "finalise failed");
  const pay = await stripe(key, `invoices/${id}/pay`, {
    method: "POST",
    idem: `ansr-auto-pay-${row.txn_id}`,
    body: { off_session: "true", payment_method: pm },
  });
  if (pay.ok && pay.data?.status === "paid") return { ok: true, ref: id, note: null, charged: true };
  // Card was tried and refused: void the invoice so it isn't left open.
  await stripe(key, `invoices/${id}/void`, { method: "POST" });
  return { ok: false, ref: id, note: pay.data?.error?.message ?? "Card declined", charged: true };
}

async function chargeByPaymentIntent(key: string, row: Row, pm: string): Promise<Charge> {
  const r = await stripe(key, "payment_intents", {
    method: "POST",
    idem: `ansr-auto-topup-${row.txn_id}`,
    body: {
      amount: String(row.amount_cents),
      currency: "eur",
      customer: row.customer,
      payment_method: pm,
      off_session: "true",
      confirm: "true",
      description: `ANSR automatic top-up €${row.amount_cents / 100}`,
      "metadata[ansr_kind]": "auto_topup",
      "metadata[ansr_business]": row.business_id,
      "metadata[ansr_txn]": row.txn_id,
    },
  });
  const intent = r.ok ? r.data : r.data?.error?.payment_intent;
  const ok = r.ok && intent?.status === "succeeded";
  return { ok, ref: intent?.id ?? null, note: ok ? null : r.data?.error?.message ?? `Payment ${intent?.status ?? "failed"}`, charged: true };
}

type Row = { txn_id: string; business_id: string; customer: string; amount_cents: number };

async function savedCard(key: string, customer: string): Promise<string | null> {
  const c = await stripe(key, `customers/${customer}`);
  const def = c.data?.invoice_settings?.default_payment_method;
  if (typeof def === "string") return def;
  if (def?.id) return def.id;
  const pms = await stripe(key, `customers/${customer}/payment_methods?type=card&limit=1`);
  return pms.data?.data?.[0]?.id ?? null;
}

/** Only the every-5-minutes job may run this: it proves itself with the token kept in Vault. */
async function isCron(req: Request) {
  const t = req.headers.get("x-ansr-cron") ?? "";
  if (t.length < 20) return false;
  const { data } = await db.rpc("cron_token_ok", { p_token: t });
  return data === true;
}

Deno.serve(async (req) => {
  if (!(await isCron(req))) return Response.json({ error: "Not allowed" }, { status: 403 });
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return Response.json({ skipped: "STRIPE_SECRET_KEY not set" });

  const { data: due, error } = await db.rpc("claim_auto_topups");
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const row of (due ?? []) as Row[]) {
    let res: Charge = { ok: false, ref: null, note: null, charged: false };
    try {
      const pm = await savedCard(key, row.customer);
      if (!pm) {
        res.note = "No saved card";
      } else {
        res = await chargeByInvoice(key, row, pm);
        if (!res.charged) {
          console.log("invoice route not used:", res.note);
          res = await chargeByPaymentIntent(key, row, pm);
        }
      }
    } catch (e) {
      // Unsure whether the card was charged: leave it pending. The webhook
      // confirms it if Stripe was paid; otherwise it's released after 30 minutes.
      console.error("auto top-up error", row.txn_id, e);
      results.push({ business: row.business_id, ok: false, note: "left pending" });
      continue;
    }
    await db.rpc("finish_auto_topup", { p_txn: row.txn_id, p_succeeded: res.ok, p_payment_intent: res.ref, p_note: res.note });
    results.push({ business: row.business_id, ok: res.ok, note: res.note });
  }
  return Response.json({ charged: results.length, results });
});
