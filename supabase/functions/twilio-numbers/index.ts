// ANSR staff only: attach Irish numbers from Twilio to businesses.
//
// New numbers are Irish local (geographic) numbers in admin_settings.default_area_code,
// 041 Drogheda by default: Twilio needs the registered address to be in the number's area,
// and FUTURECHAT LIMITED's address is in Drogheda. (076 "national" numbers were withdrawn
// by ComReg on 1 January 2022, so Twilio can't sell them.)
//
// POST JSON, with the staff member's Supabase session token (Authorization: Bearer …),
// or the service role key for scheduled runs:
//   { "action": "attach", "business_id": "…", "number": "041 123 4567" }  attach a number already in the Twilio account
//   { "action": "buy", "business_id": "…" }                              buy a new local number and attach it
//   { "action": "process_pending" }                                      give every waiting account a number:
//                                                                          its own old one, else one from stock, else a spare, else a new one
//   { "action": "stock", "count": 25 }                                   buy numbers ahead of time into number_stock
//   { "action": "stock_status" }                                         how many ready numbers are in stock
//
// pg_cron runs process_pending every minute (ansr-assign-numbers) with the x-ansr-cron token
// from Vault, when admin_settings.auto_assign_numbers is on. Trials are queued too.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN   required
//   TWILIO_VOICE_URL                        the voice agent's webhook for incoming calls (optional)
//   TWILIO_BUNDLE_SID, TWILIO_ADDRESS_SID   optional overrides; FUTURECHAT's Ireland Local registration is built in below
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SID = Deno.env.get("TWILIO_ACCOUNT_SID");
const TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN");
const VOICE_URL = Deno.env.get("TWILIO_VOICE_URL") || "https://agent42-production.up.railway.app/twilio/incoming";
const BUNDLE_SID = Deno.env.get("TWILIO_BUNDLE_SID");
const ADDRESS_SID = Deno.env.get("TWILIO_ADDRESS_SID");
// FUTURECHAT LIMITED's Ireland Local registration (Drogheda). Twilio IDs, not secrets.
const DEFAULT_BUNDLE = "BU8787ed50daad8b77b821dba9f3ce5747";
const DEFAULT_ADDRESS = "ADedfa38aa14a48857157aa922cc185363";

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

function twilio(path: string, init: RequestInit = {}) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${SID}${path}`;
  return fetch(url, {
    ...init,
    headers: {
      Authorization: "Basic " + btoa(`${SID}:${TOKEN}`),
      "Content-Type": "application/x-www-form-urlencoded",
      ...(init.headers ?? {}),
    },
  }).then(async (r) => {
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body?.message ?? `Twilio error ${r.status}`);
    return body;
  });
}

/** 041 123 4567, 0411234567, 01 234 5678 or +353411234567 → +353411234567 */
function toE164(raw: string) {
  let n = (raw ?? "").replace(/[^0-9+]/g, "");
  if (/^0[1-9]\d{7,8}$/.test(n)) n = "+353" + n.slice(1);
  if (/^353[1-9]\d{7,8}$/.test(n)) n = "+" + n;
  if (!/^\+353[1-9]\d{7,8}$/.test(n)) throw new Error("Enter an Irish number, like 041 123 4567 or +353411234567");
  return n;
}

/** Number settings: area code (digits after +353, e.g. "41") and the regulatory bundle and address.
 *  Env vars win, then admin_settings, then FUTURECHAT's registration above. */
async function numberSettings() {
  const { data } = await db.from("admin_settings")
    .select("default_area_code, twilio_bundle_sid, twilio_address_sid").maybeSingle();
  const code = String(data?.default_area_code ?? "041").replace(/\D/g, "").replace(/^0/, "");
  const bundle = BUNDLE_SID || data?.twilio_bundle_sid || DEFAULT_BUNDLE;
  const address = ADDRESS_SID || data?.twilio_address_sid || DEFAULT_ADDRESS;
  return {
    area: /^[1-9]\d{0,2}$/.test(code) ? code : "41",
    bundle: /^BU[0-9a-f]{32}$/.test(bundle) ? bundle : "",
    address: /^AD[0-9a-f]{32}$/.test(address) ? address : "",
  };
}

/** The every-minute job: proves itself with the token kept in Vault. Only for process_pending. */
async function isCron(req: Request) {
  const t = req.headers.get("x-ansr-cron") ?? "";
  if (t.length < 20) return false;
  const { data } = await db.rpc("cron_token_ok", { p_token: t });
  return data === true;
}

async function isStaff(req: Request) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  if (token === SERVICE_KEY) return true;
  const { data } = await db.auth.getUser(token);
  if (!data.user) return false;
  const { data: p } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return p?.role === "admin";
}

async function business(id: string) {
  const { data, error } = await db.from("businesses").select("id, name").eq("id", id).maybeSingle();
  if (error || !data) throw new Error("Business not found");
  return data;
}

// Area code for the record: 01 for Dublin, otherwise the first two digits (041, 091, 021…).
const areaOf = (e164: string) => {
  const d = e164.replace(/^\+353/, "");
  return "0" + (d.startsWith("1") ? "1" : d.slice(0, 2));
};

async function record(businessId: string, e164: string, sid: string, action: string) {
  // A released number can move to another business: reuse its row rather than add a second one.
  const { data: had } = await db.from("phone_numbers").select("id, active, business_id").eq("e164", e164).maybeSingle();
  if (had?.active && had.business_id !== businessId) {
    throw new Error(`${e164} is still attached to another business. Release it there first.`);
  }
  const row = { business_id: businessId, e164, twilio_sid: sid, area_code: areaOf(e164), active: true };
  const { error } = had
    ? await db.from("phone_numbers").update(row).eq("id", had.id)
    : await db.from("phone_numbers").insert(row);
  if (error) throw new Error(error.message);
  await db.from("number_requests").upsert({ business_id: businessId, status: "assigned", error: null, updated_at: new Date().toISOString() });
  await db.from("businesses").update({ status: "live" }).eq("id", businessId).eq("status", "setting_up");
  await db.from("admin_actions").insert({ business_id: businessId, action, details: { e164, twilio_sid: sid } });
}

// If the voice server doesn't answer, Twilio uses the backup line on Supabase (ansr-fallback).
const FALLBACK_URL = `${(Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "")}/functions/v1/ansr-fallback`;

function routeCalls(params: URLSearchParams, name: string) {
  params.set("FriendlyName", `ANSR – ${name}`.slice(0, 64));
  if (VOICE_URL) {
    params.set("VoiceUrl", VOICE_URL);
    params.set("VoiceMethod", "POST");
  }
  params.set("VoiceFallbackUrl", FALLBACK_URL);
  params.set("VoiceFallbackMethod", "POST");
}

/** Puts the backup line on every active number (numbers bought before it existed). */
async function setFallbacks() {
  const { data } = await db.from("phone_numbers").select("e164, twilio_sid").eq("active", true).not("twilio_sid", "is", null);
  const done: string[] = [];
  for (const n of data ?? []) {
    const p = new URLSearchParams({ VoiceFallbackUrl: FALLBACK_URL, VoiceFallbackMethod: "POST" });
    await twilio(`/IncomingPhoneNumbers/${n.twilio_sid}.json`, { method: "POST", body: p });
    done.push(n.e164);
  }
  return { updated: done };
}

async function attachExisting(businessId: string, raw: string) {
  const b = await business(businessId);
  const e164 = toE164(raw);
  const found = await twilio(`/IncomingPhoneNumbers.json?PhoneNumber=${encodeURIComponent(e164)}`);
  const num = found.incoming_phone_numbers?.[0];
  if (!num) throw new Error(`${e164} isn't in the Twilio account`);
  const p = new URLSearchParams();
  routeCalls(p, b.name);
  await twilio(`/IncomingPhoneNumbers/${num.sid}.json`, { method: "POST", body: p });
  await record(businessId, e164, num.sid, "attach_number");
  return { e164, sid: num.sid };
}

/** Puts a number already in the Twilio account back to work for this business. */
async function reuse(businessId: string, row: { e164: string; twilio_sid: string }) {
  const b = await business(businessId);
  const p = new URLSearchParams();
  routeCalls(p, b.name);
  await twilio(`/IncomingPhoneNumbers/${row.twilio_sid}.json`, { method: "POST", body: p });
  await record(businessId, row.e164, row.twilio_sid, "reuse_number");
  return { e164: row.e164, sid: row.twilio_sid, reused: true };
}

/** Its own released number first (callers may still have it), then the longest-idle spare
 *  (released 2+ days ago, so its old callers have moved on), then a new one from Twilio. */
async function assignNumber(businessId: string) {
  const { data: own } = await db.from("phone_numbers").select("e164, twilio_sid")
    .eq("business_id", businessId).eq("active", false).not("twilio_sid", "is", null)
    .order("released_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  if (own) return await reuse(businessId, own);
  const stocked = await takeFromStock();
  if (stocked) {
    try {
      return await reuse(businessId, stocked);
    } catch (e) {
      // Couldn't attach it: put it back in stock so it isn't lost.
      await db.from("number_stock").insert({ ...stocked, area_code: areaOf(stocked.e164) });
      throw e;
    }
  }
  const twoDaysAgo = new Date(Date.now() - 2 * 86400_000).toISOString();
  const { data: spare } = await db.from("phone_numbers").select("e164, twilio_sid")
    .eq("active", false).not("twilio_sid", "is", null).lt("released_at", twoDaysAgo)
    .order("released_at", { ascending: true }).limit(1).maybeSingle();
  if (spare) return await reuse(businessId, spare);
  return await buyNew(businessId);
}

/** Takes the oldest ready number out of stock. Deleting the row is the claim, so two
 *  sign-ups at the same moment never get the same number. */
async function takeFromStock(): Promise<{ e164: string; twilio_sid: string } | null> {
  for (let i = 0; i < 3; i++) {
    const { data: row } = await db.from("number_stock").select("id, e164, twilio_sid").order("bought_at").limit(1).maybeSingle();
    if (!row) return null;
    const { data: gone } = await db.from("number_stock").delete().eq("id", row.id).select("id");
    if (gone?.length) return { e164: row.e164, twilio_sid: row.twilio_sid };
  }
  return null;
}

/** Buys up to `count` local numbers into stock. Stops early if Twilio runs out in the area. */
async function buyStock(count: number) {
  const n = Math.max(1, Math.min(50, Math.floor(count)));
  const { area, bundle, address } = await numberSettings();
  const prefix = `+353${area}`;
  const bought: string[] = [];
  let note = "";
  let failures = 0;
  while (bought.length < n && failures < 5) {
    const search = await twilio(`/AvailablePhoneNumbers/IE/Local.json?Contains=${encodeURIComponent(prefix)}&VoiceEnabled=true&PageSize=${Math.min(n - bought.length + 5, 50)}`);
    const avail = ((search.available_phone_numbers ?? []) as { phone_number: string }[]).filter((x) => x.phone_number.startsWith(prefix));
    if (!avail.length) {
      note = `Twilio has no more 0${area} numbers available right now`;
      break;
    }
    for (const pick of avail) {
      if (bought.length >= n) break;
      try {
        const p = new URLSearchParams({ PhoneNumber: pick.phone_number });
        routeCalls(p, "spare (in stock)");
        if (bundle) p.set("BundleSid", bundle);
        if (address) p.set("AddressSid", address);
        const b = await twilio(`/IncomingPhoneNumbers.json`, { method: "POST", body: p });
        const { error } = await db.from("number_stock").insert({ e164: b.phone_number, twilio_sid: b.sid, area_code: areaOf(b.phone_number) });
        if (error) throw new Error(`Bought ${b.phone_number} but couldn't save it: ${error.message}`);
        bought.push(b.phone_number);
      } catch (e) {
        note = e instanceof Error ? e.message : String(e);
        failures++;
        if (failures >= 5 || /balance|fund|insufficient/i.test(note)) break;
      }
    }
    if (/balance|fund|insufficient/i.test(note)) break;
  }
  await db.from("admin_actions").insert({ business_id: null, action: "stock_numbers", details: { requested: n, bought, note: note || null } });
  const { count: inStock } = await db.from("number_stock").select("id", { count: "exact", head: true });
  return { requested: n, bought: bought.length, numbers: bought, in_stock: inStock ?? 0, note: note || null };
}

async function buyNew(businessId: string) {
  const b = await business(businessId);
  const { area, bundle, address } = await numberSettings();
  const prefix = `+353${area}`;
  const search = await twilio(`/AvailablePhoneNumbers/IE/Local.json?Contains=${encodeURIComponent(prefix)}&VoiceEnabled=true&PageSize=20`);
  const pick = (search.available_phone_numbers ?? []).find((n: { phone_number: string }) => n.phone_number.startsWith(prefix));
  if (!pick) throw new Error(`Twilio has no 0${area} numbers available right now`);
  const p = new URLSearchParams({ PhoneNumber: pick.phone_number });
  routeCalls(p, b.name);
  if (bundle) p.set("BundleSid", bundle);
  if (address) p.set("AddressSid", address);
  const bought = await twilio(`/IncomingPhoneNumbers.json`, { method: "POST", body: p });
  await record(businessId, bought.phone_number, bought.sid, "buy_number");
  return { e164: bought.phone_number, sid: bought.sid };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const body = await req.json().catch(() => ({}));
  const cron = (body.action === "process_pending" || body.action === "set_fallbacks") && (await isCron(req));
  if (!cron && !(await isStaff(req))) return json({ error: "ANSR staff only" }, 403);
  if (!SID || !TOKEN) {
    return json({ error: "Twilio isn't connected yet: add TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN to the edge function secrets." }, 400);
  }
  try {
    if (body.action === "attach") return json(await attachExisting(body.business_id, body.number));
    if (body.action === "buy") return json(await buyNew(body.business_id));
    if (body.action === "set_fallbacks") return json(await setFallbacks());
    if (body.action === "stock") return json(await buyStock(Number(body.count ?? 0)));
    if (body.action === "stock_status") {
      const { count } = await db.from("number_stock").select("id", { count: "exact", head: true });
      return json({ in_stock: count ?? 0 });
    }
    if (body.action === "process_pending") {
      const { data: pending, error: claimErr } = await db.rpc("claim_number_requests");
      if (claimErr) throw new Error(claimErr.message);
      const results = [];
      for (const r of (pending ?? []) as { business_id: string; attempts: number | null }[]) {
        try {
          const { data: has } = await db.from("phone_numbers").select("e164").eq("business_id", r.business_id).eq("active", true).maybeSingle();
          if (has) {
            await db.from("number_requests").update({ status: "assigned", error: null, updated_at: new Date().toISOString() }).eq("business_id", r.business_id);
            continue;
          }
          results.push({ business_id: r.business_id, ...(await assignNumber(r.business_id)) });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          await db.from("number_requests").update({ status: "failed", error: msg, attempts: (r.attempts ?? 0) + 1, updated_at: new Date().toISOString() }).eq("business_id", r.business_id);
          results.push({ business_id: r.business_id, error: msg });
        }
      }
      return json({ processed: results.length, results });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 400);
  }
});
