// ANSR: Google Calendar for a business.
//
// POST { action: "start" }            (signed in) → { url } to Google's "Allow" screen
// GET  ?code=…&state=…                 Google sends the person back here; we save the
//                                      connection and send them on to the dashboard
// POST { action: "status" }           (signed in) → { connected, email }
// POST { action: "disconnect" }       (signed in) → forget the calendar
// POST { action: "sync_booking", booking_id }   (from the database trigger) →
//                                      add / update / remove that booking's event
// POST { action: "busy", business_id, from, to } (service key only) → busy times,
//                                      for the voice agent to avoid double bookings
//
// Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET.
// In Google Cloud the redirect URI must be exactly:
//   https://ansrmycall.com/api/calendar/google/callback
// (that page on the website forwards Google's reply here).
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// Server keys allowed to ask for busy times: the legacy service role key and the
// new secret keys (sb_secret_…), which replace it in 2027.
const SERVER_KEYS = new Set<string>([SERVICE_KEY]);
try {
  for (const k of Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}") as Record<string, string>)) if (k) SERVER_KEYS.add(k);
} catch { /* no new keys set */ }
// The voice server sends its key in x-ansr-server-key (Supabase's gateway may rewrite Authorization).
const isServer = (req: Request) =>
  SERVER_KEYS.has(req.headers.get("x-ansr-server-key") ?? "") ||
  SERVER_KEYS.has((req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""));
const CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") ?? "";
const CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "";
// Google returns to our own site, which passes the reply on to this function.
const REDIRECT = "https://ansrmycall.com/api/calendar/google/callback";
const SITE = "https://ansrmycall.com";
const TZ = "Europe/Dublin";
const SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy",
].join(" ");

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-ansr-server-key",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const back = (q: string) => Response.redirect(`${SITE}/app/calendar?${q}`, 302);

// ---------- signed state so Google's reply can't be forged
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(text: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(CLIENT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))));
}
async function makeState(businessId: string) {
  const body = `${businessId}.${Date.now()}`;
  return `${body}.${await hmac(body)}`;
}
async function readState(state: string): Promise<string | null> {
  const [bid, ts, sig] = state.split(".");
  if (!bid || !ts || !sig) return null;
  if (Date.now() - Number(ts) > 30 * 60 * 1000) return null; // 30 minutes to tap Allow
  return (await hmac(`${bid}.${ts}`)) === sig ? bid : null;
}

// ---------- who is calling
async function businessOfCaller(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: m } = await db
    .from("business_members")
    .select("business_id, role")
    .eq("user_id", data.user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return m?.business_id ?? null;
}

// ---------- Google helpers
async function accessToken(businessId: string): Promise<{ token: string; calendar: string } | null> {
  const { data: c } = await db.from("calendar_connections").select("refresh_token, calendar_id").eq("business_id", businessId).maybeSingle();
  if (!c?.refresh_token) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, refresh_token: c.refresh_token, grant_type: "refresh_token" }),
  });
  const t = await r.json();
  if (!r.ok) {
    await db.from("calendar_connections").update({ last_error: t.error === "invalid_grant" ? "Google access was removed. Connect again." : String(t.error_description ?? t.error) }).eq("business_id", businessId);
    return null;
  }
  return { token: t.access_token, calendar: c.calendar_id || "primary" };
}

async function gcal(token: string, path: string, method = "GET", body?: unknown) {
  const r = await fetch(`https://www.googleapis.com/calendar/v3/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data };
}

function eventFor(b: Record<string, any>) {
  const start = new Date(b.starts_at);
  const end = b.ends_at ? new Date(b.ends_at) : new Date(start.getTime() + 60 * 60 * 1000);
  const lines = [
    b.customer_phone ? `Phone: ${b.customer_phone}` : null,
    ...Object.entries(b.details ?? {})
      .filter(([, v]) => v !== null && v !== "" && typeof v !== "object")
      .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`),
    "",
    "Booked by ANSR · ansrmycall.com/app",
  ].filter((x) => x !== null);
  return {
    summary: `${b.service || "Booking"} – ${b.customer_name}`,
    description: lines.join("\n"),
    start: { dateTime: start.toISOString(), timeZone: TZ },
    end: { dateTime: end.toISOString(), timeZone: TZ },
    extendedProperties: { private: { ansr_booking: b.id } },
    reminders: { useDefault: true },
  };
}

async function syncBooking(bookingId: string) {
  const { data: b } = await db.from("bookings").select("*").eq("id", bookingId).maybeSingle();
  if (!b) return { skipped: "no booking" };
  const g = await accessToken(b.business_id);
  if (!g) return { skipped: "no calendar" };
  const cal = encodeURIComponent(g.calendar);

  if (b.status === "cancelled") {
    if (b.google_event_id) await gcal(g.token, `calendars/${cal}/events/${encodeURIComponent(b.google_event_id)}`, "DELETE");
    await db.from("bookings").update({ google_event_id: null }).eq("id", b.id);
    return { removed: true };
  }

  const ev = eventFor(b);
  let r = b.google_event_id
    ? await gcal(g.token, `calendars/${cal}/events/${encodeURIComponent(b.google_event_id)}`, "PATCH", ev)
    : { ok: false, status: 404, data: null };
  if (!r.ok && r.status === 404) r = await gcal(g.token, `calendars/${cal}/events`, "POST", ev);
  if (!r.ok) {
    await db.from("calendar_connections").update({ last_error: `Couldn't add a booking (${r.status})` }).eq("business_id", b.business_id);
    return { error: r.status };
  }
  await db.from("bookings").update({ google_event_id: r.data.id, calendar: "google" }).eq("id", b.id);
  await db.from("calendar_connections").update({ last_error: null, last_synced_at: new Date().toISOString() }).eq("business_id", b.business_id);
  return { event: r.data.id };
}

// ---------- server
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const notSetUp = !CLIENT_ID || !CLIENT_SECRET;

  // Google sends the person back here after "Allow" (or "Cancel").
  if (req.method === "GET") {
    const u = new URL(req.url);
    if (u.searchParams.get("error")) return back("calendar=cancelled");
    const code = u.searchParams.get("code");
    const bid = await readState(u.searchParams.get("state") ?? "");
    if (!code || !bid || notSetUp) return back("calendar=failed");
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, redirect_uri: REDIRECT, grant_type: "authorization_code" }),
    });
    const t = await r.json();
    if (!r.ok || !t.refresh_token) return back("calendar=failed");
    let email: string | null = null;
    try {
      email = JSON.parse(atob(t.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email ?? null;
    } catch {
      /* email is only for display */
    }
    await db.from("calendar_connections").upsert({
      business_id: bid,
      provider: "google",
      account_email: email,
      refresh_token: t.refresh_token,
      calendar_id: "primary",
      connected_at: new Date().toISOString(),
      last_error: null,
    });
    // Put the bookings ANSR already has for the coming weeks into the calendar too.
    const { data: upcoming } = await db
      .from("bookings")
      .select("id")
      .eq("business_id", bid)
      .neq("status", "cancelled")
      .gte("starts_at", new Date().toISOString())
      .limit(100);
    for (const b of upcoming ?? []) await syncBooking(b.id);
    return back("calendar=connected");
  }

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await req.json().catch(() => ({}));

  switch (body.action) {
    case "start": {
      if (notSetUp) return json({ error: "Google Calendar isn't switched on yet." }, 503);
      const bid = await businessOfCaller(req);
      if (!bid) return json({ error: "Please log in again." }, 401);
      const p = new URLSearchParams({
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT,
        response_type: "code",
        scope: SCOPES,
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state: await makeState(bid),
      });
      return json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${p}` });
    }
    case "status": {
      const bid = await businessOfCaller(req);
      if (!bid) return json({ error: "Please log in again." }, 401);
      const { data } = await db.from("calendar_connections").select("provider, account_email, last_error, last_synced_at").eq("business_id", bid).maybeSingle();
      return json({ available: !notSetUp, connected: !!data, provider: data?.provider ?? null, email: data?.account_email ?? null, error: data?.last_error ?? null });
    }
    case "disconnect": {
      const bid = await businessOfCaller(req);
      if (!bid) return json({ error: "Please log in again." }, 401);
      const { data: c } = await db.from("calendar_connections").select("refresh_token").eq("business_id", bid).maybeSingle();
      if (c?.refresh_token) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(c.refresh_token)}`, { method: "POST" }).catch(() => null);
      await db.from("calendar_connections").delete().eq("business_id", bid);
      return json({ disconnected: true });
    }
    case "sync_booking": {
      // Safe to call from anywhere: it only copies an existing booking into its own business's calendar.
      if (notSetUp || typeof body.booking_id !== "string") return json({ skipped: true });
      return json(await syncBooking(body.booking_id));
    }
    case "busy": {
      if (!isServer(req)) return json({ error: "Not allowed" }, 403);
      const g = await accessToken(body.business_id);
      if (!g) return json({ busy: [] });
      const r = await gcal(g.token, "freeBusy", "POST", { timeMin: body.from, timeMax: body.to, timeZone: TZ, items: [{ id: g.calendar }] });
      return json({ busy: r.data?.calendars?.[g.calendar]?.busy ?? [] });
    }
    default:
      return json({ error: "Unknown action" }, 400);
  }
});
