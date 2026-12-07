// ANSR staff only: attach Irish national 076 numbers from Twilio to businesses.
//
// POST JSON, with the staff member's Supabase session token (Authorization: Bearer …),
// or the service role key for scheduled runs:
//   { "action": "attach", "business_id": "…", "number": "076 123 4567" }  attach a number already in the Twilio account
//   { "action": "buy", "business_id": "…" }                              buy a new 076 number and attach it
//   { "action": "process_pending" }                                      buy for every paid account waiting for a number
//
// Secrets (Supabase → Edge Functions → Secrets):
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN   required
//   TWILIO_VOICE_URL                        the voice agent's webhook for incoming calls (optional)
//   TWILIO_BUNDLE_SID, TWILIO_ADDRESS_SID   Irish regulatory bundle and address, if Twilio requires them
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
const VOICE_URL = Deno.env.get("TWILIO_VOICE_URL");
const BUNDLE_SID = Deno.env.get("TWILIO_BUNDLE_SID");
const ADDRESS_SID = Deno.env.get("TWILIO_ADDRESS_SID");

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

/** 076 123 4567, 0761234567 or +353761234567 → +353761234567 */
function toE164(raw: string) {
  let n = (raw ?? "").replace(/[^0-9+]/g, "");
  if (/^076\d{7}$/.test(n)) n = "+353" + n.slice(1);
  if (/^35376\d{7}$/.test(n)) n = "+" + n;
  if (!/^\+35376\d{7}$/.test(n)) throw new Error("ANSR numbers are Irish national 076 numbers (+35376XXXXXXX)");
  return n;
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

async function record(businessId: string, e164: string, sid: string, action: string) {
  const { error } = await db.from("phone_numbers").insert({ business_id: businessId, e164, twilio_sid: sid, area_code: "076" });
  if (error) throw new Error(error.message);
  await db.from("number_requests").upsert({ business_id: businessId, status: "assigned", error: null, updated_at: new Date().toISOString() });
  await db.from("businesses").update({ status: "live" }).eq("id", businessId).eq("status", "setting_up");
  await db.from("admin_actions").insert({ business_id: businessId, action, details: { e164, twilio_sid: sid } });
}

function routeCalls(params: URLSearchParams, name: string) {
  params.set("FriendlyName", `ANSR – ${name}`.slice(0, 64));
  if (VOICE_URL) {
    params.set("VoiceUrl", VOICE_URL);
    params.set("VoiceMethod", "POST");
  }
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

async function buyNew(businessId: string) {
  const b = await business(businessId);
  const search = await twilio(`/AvailablePhoneNumbers/IE/National.json?Contains=${encodeURIComponent("+35376")}&VoiceEnabled=true&PageSize=5`);
  const pick = (search.available_phone_numbers ?? []).find((n: { phone_number: string }) => n.phone_number.startsWith("+35376"));
  if (!pick) throw new Error("Twilio has no 076 numbers available right now");
  const p = new URLSearchParams({ PhoneNumber: pick.phone_number });
  routeCalls(p, b.name);
  if (BUNDLE_SID) p.set("BundleSid", BUNDLE_SID);
  if (ADDRESS_SID) p.set("AddressSid", ADDRESS_SID);
  const bought = await twilio(`/IncomingPhoneNumbers.json`, { method: "POST", body: p });
  await record(businessId, bought.phone_number, bought.sid, "buy_number");
  return { e164: bought.phone_number, sid: bought.sid };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!(await isStaff(req))) return json({ error: "ANSR staff only" }, 403);
  if (!SID || !TOKEN) {
    return json({ error: "Twilio isn't connected yet: add TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN to the edge function secrets." }, 400);
  }
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === "attach") return json(await attachExisting(body.business_id, body.number));
    if (body.action === "buy") return json(await buyNew(body.business_id));
    if (body.action === "process_pending") {
      const { data: pending } = await db.from("number_requests").select("business_id, attempts").eq("status", "pending").limit(20);
      const results = [];
      for (const r of pending ?? []) {
        try {
          results.push({ business_id: r.business_id, ...(await buyNew(r.business_id)) });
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
