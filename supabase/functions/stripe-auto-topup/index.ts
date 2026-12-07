// ANSR: automatic credit top-ups.
// pg_cron calls this every 5 minutes. It claims accounts whose credit is low
// (the database decides, inside each customer's monthly limit), charges the card
// they already saved with Stripe, and records the result.
//
// Secret needed: STRIPE_SECRET_KEY (a restricted key: PaymentIntents write,
// Customers read, PaymentMethods read). Until it is set this does nothing.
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

async function savedCard(key: string, customer: string): Promise<string | null> {
  const c = await stripe(key, `customers/${customer}`);
  const def = c.data?.invoice_settings?.default_payment_method;
  if (typeof def === "string") return def;
  if (def?.id) return def.id;
  const pms = await stripe(key, `customers/${customer}/payment_methods?type=card&limit=1`);
  return pms.data?.data?.[0]?.id ?? null;
}

Deno.serve(async () => {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return Response.json({ skipped: "STRIPE_SECRET_KEY not set" });

  const { data: due, error } = await db.rpc("claim_auto_topups");
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const results = [];
  for (const row of (due ?? []) as { txn_id: string; business_id: string; customer: string; amount_cents: number }[]) {
    let ok = false;
    let pi: string | null = null;
    let note: string | null = null;
    try {
      const pm = await savedCard(key, row.customer);
      if (!pm) {
        note = "No saved card";
      } else {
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
        pi = intent?.id ?? null;
        ok = r.ok && intent?.status === "succeeded";
        if (!ok) note = r.data?.error?.message ?? `Payment ${intent?.status ?? "failed"}`;
      }
    } catch (e) {
      note = `Error: ${(e as Error).message}`;
    }
    await db.rpc("finish_auto_topup", { p_txn: row.txn_id, p_succeeded: ok, p_payment_intent: pi, p_note: note });
    results.push({ business: row.business_id, ok, note });
  }
  return Response.json({ charged: results.length, results });
});
