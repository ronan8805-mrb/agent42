// ANSR: the backup line, and voice-server outage alerts. Runs on Supabase, so it keeps
// working when the voice server (Railway) is down.
//
// 1. Twilio "fallback URL" on every ANSR number (audit #12). If the voice server doesn't
//    answer, Twilio comes here instead: the caller hears a short apology in an Irish voice,
//    is put through to the business's own phone, and if nobody answers can leave a
//    voicemail. The call, the voicemail and alerts are saved as usual.
// 2. Outage alerts (audit #9). The ansr-voice-health job pings the voice server every
//    minute; after two misses in a row it calls ?step=down here (and ?step=up when it's
//    back), which buzzes every staff phone with alerts on.
//
// Secrets used: TWILIO_AUTH_TOKEN (checks Twilio really sent the request). The phone-alert
// keys come from the database (Vault). Supabase provides SUPABASE_URL / SERVICE_ROLE_KEY.
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN") ?? "";
const PUBLIC_BASE = `${SUPABASE_URL.replace(/\/$/, "")}/functions/v1/ansr-fallback`;
const VOICE_URL = "https://agent42-production.up.railway.app";

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${body}</Response>`, { headers: { "Content-Type": "text/xml" } });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const say = (text: string) => `<Say voice="Polly.Niamh" language="en-IE">${esc(text)}</Say>`;

/** Twilio's signature: base64(HMAC-SHA1(token, url + sorted key+value pairs)). */
async function fromTwilio(req: Request, url: string, params: URLSearchParams) {
  const sig = req.headers.get("x-twilio-signature") ?? "";
  if (!TOKEN || !sig) return false;
  const keys = [...new Set(params.keys())].sort();
  const data = url + keys.map((k) => k + params.getAll(k).join("")).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(TOKEN), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  const want = btoa(String.fromCharCode(...mac));
  if (want.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

async function isCron(req: Request) {
  const t = req.headers.get("x-ansr-cron") ?? "";
  if (t.length < 20) return false;
  const { data } = await db.rpc("cron_token_ok", { p_token: t });
  return data === true;
}

// ---------------------------------------------------------------- phone alerts
let pushReady: boolean | null = null;
async function setupPush() {
  if (pushReady !== null) return pushReady;
  const [{ data: pub }, { data: priv }] = await Promise.all([db.rpc("push_vapid_public"), db.rpc("push_vapid_private")]);
  pushReady = !!(pub && priv);
  if (pushReady) webpush.setVapidDetails("mailto:ronan.ansr@gmail.com", String(pub), String(priv));
  return pushReady;
}
async function pushTo(userIds: string[], msg: { title: string; body: string; url: string; tag?: string }) {
  if (!userIds.length || !(await setupPush().catch(() => false))) return;
  const { data: subs } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", userIds);
  await Promise.all(
    (subs ?? []).map((s) =>
      webpush
        .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 3600 })
        .catch(async (e: { statusCode?: number }) => {
          if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        }),
    ),
  );
}
async function staffIds() {
  const { data } = await db.from("profiles").select("id").eq("role", "admin");
  return (data ?? []).map((r) => r.id as string);
}
async function memberIds(businessId: string) {
  const { data } = await db.from("business_members").select("user_id").eq("business_id", businessId);
  return (data ?? []).map((r) => r.user_id as string);
}

// ---------------------------------------------------------------- the backup line
const toE164 = (n: string) => {
  const d = n.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d;
  if (d.startsWith("00")) return "+" + d.slice(2);
  if (d.startsWith("0")) return "+353" + d.slice(1);
  return d;
};

function voicemail(callId: string) {
  return (
    say("Please leave your name, your number and a short message after the tone, and they'll call you back.") +
    `<Record maxLength="120" playBeep="true" timeout="6" action="${esc(`${PUBLIC_BASE}?step=done&call=${callId}`)}"` +
    ` recordingStatusCallback="${esc(`${PUBLIC_BASE}?step=saved&call=${callId}`)}" recordingStatusCallbackMethod="POST"/>` +
    say("We didn't catch a message. Goodbye.")
  );
}

async function incoming(p: URLSearchParams) {
  const to = p.get("To") ?? "";
  const from = p.get("From") ?? "unknown";
  const { data: num } = await db.from("phone_numbers").select("id, business_id").eq("e164", to).eq("active", true).maybeSingle();
  if (!num) return xml(say("Sorry, this number isn't in service right now. Goodbye.") + "<Hangup/>");
  const { data: biz } = await db.from("businesses").select("name, business_phone").eq("id", num.business_id).maybeSingle();
  const name = biz?.name ?? "the business";
  const { data: call } = await db
    .from("calls")
    .insert({
      business_id: num.business_id,
      phone_number_id: num.id,
      caller_number: from,
      twilio_call_sid: p.get("CallSid"),
      outcome: "message",
      summary: "ANSR's receptionist was briefly offline, so this call went to the backup line.",
      details: { backup_line: true },
    })
    .select("id")
    .single();
  const callId = call?.id ?? "";
  void pushTo(await staffIds(), { title: "⚠️ Backup line used", body: `${name}: a call came in while the voice server didn't answer.`, url: "/admin", tag: "voice-down" });
  const forward = biz?.business_phone ? toE164(biz.business_phone) : "";
  const intro = say(`Hello, you've reached ${name}. Sorry, our receptionist can't take your call just now.`);
  if (/^\+\d{9,15}$/.test(forward) && forward !== to) {
    return xml(
      intro +
        say("Putting you through now.") +
        `<Dial timeout="25" callerId="${esc(to)}" action="${esc(`${PUBLIC_BASE}?step=dial&call=${callId}`)}"><Number>${esc(forward)}</Number></Dial>`,
    );
  }
  return xml(intro + voicemail(callId));
}

async function afterDial(p: URLSearchParams, callId: string) {
  if (p.get("DialCallStatus") === "completed") {
    if (callId) {
      await db.from("calls").update({
        outcome: "answered",
        duration_sec: Number(p.get("DialCallDuration") ?? "0") || 0,
        summary: "ANSR's receptionist was briefly offline, so the call was put through to your phone and answered.",
      }).eq("id", callId);
    }
    return xml("<Hangup/>");
  }
  return xml(voicemail(callId));
}

async function saved(p: URLSearchParams, callId: string) {
  const sid = p.get("RecordingSid") ?? "";
  const secs = Number(p.get("RecordingDuration") ?? "0") || 0;
  if (!callId || !/^RE[0-9a-f]{32}$/i.test(sid) || secs < 2) return new Response("ok");
  const { data: call } = await db
    .from("calls")
    .update({
      recording_url: `${VOICE_URL}/recordings/${sid}.mp3`,
      duration_sec: secs,
      summary: `Voicemail (${secs} seconds) left on the backup line while ANSR's receptionist was offline. Play the recording to hear it.`,
    })
    .eq("id", callId)
    .select("business_id, caller_number")
    .maybeSingle();
  if (call) {
    await pushTo(await memberIds(call.business_id), {
      title: `🎙️ Voicemail from ${call.caller_number}`,
      body: `${secs} seconds. Tap to listen.`,
      url: "/app/calls",
      tag: `call-${callId}`,
    });
    // The owner's email goes out from the voice server's queue once it's back.
    await db.from("admin_notifications").insert({ kind: "fallback_voicemail", business_id: call.business_id, details: { from: call.caller_number, secs } });
  }
  return new Response("ok");
}

// ---------------------------------------------------------------- server
Deno.serve(async (req) => {
  const u = new URL(req.url);
  const step = u.searchParams.get("step") ?? "start";
  if (req.method !== "POST") return new Response("POST only", { status: 405 });

  if (step === "down" || step === "up") {
    if (!(await isCron(req))) return new Response("Not allowed", { status: 403 });
    await pushTo(
      await staffIds(),
      step === "down"
        ? { title: "🚨 Voice server not answering", body: "Calls are going to the backup line (put through to each business, then voicemail). Check Railway.", url: "/admin", tag: "voice-down" }
        : { title: "✅ Voice server back", body: "ANSR is answering calls again.", url: "/admin", tag: "voice-down" },
    );
    return Response.json({ ok: true });
  }

  const raw = await req.text();
  const params = new URLSearchParams(raw);
  if (!(await fromTwilio(req, PUBLIC_BASE + u.search, params))) return new Response("Forbidden", { status: 403 });
  const callId = /^[0-9a-f-]{36}$/i.test(u.searchParams.get("call") ?? "") ? u.searchParams.get("call")! : "";
  try {
    if (step === "start") return await incoming(params);
    if (step === "dial") return await afterDial(params, callId);
    if (step === "done") return xml(say("Thank you. Goodbye.") + "<Hangup/>");
    if (step === "saved") return await saved(params, callId);
  } catch (e) {
    console.error("fallback", step, e);
    if (step === "saved") return new Response("ok");
    return xml(say("Sorry, we can't take your call right now. Please try again shortly.") + "<Hangup/>");
  }
  return new Response("Unknown step", { status: 400 });
});
