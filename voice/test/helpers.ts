// Test doubles: an in-memory Supabase, a pretend Twilio, and a scripted pretend Grok.
import { WebSocketServer, type WebSocket } from "ws";
import type { Config } from "../src/config.ts";
import type { BookingRow, Context, DueReminder, Store, WebsiteRow } from "../src/store.ts";
import type { Phone } from "../src/twilio.ts";

export function memoryStore(ctx: Context, opts: { answering?: "full" | "messages_only" | "off"; callOut?: boolean } = {}) {
  const calls = new Map<string, Record<string, any>>();
  const bookings = new Map<string, BookingRow & { business_id: string; [k: string]: any }>();
  const payments: Record<string, any>[] = [];
  const enquiryReplies: { id: string; body: string }[] = [];
  const reminders = new Map<string, Record<string, any>>();
  const billed: string[] = [];
  const memberSubs: { endpoint: string; p256dh: string; auth: string }[] = [];
  const queued: { kind: string; business_id: string | null; details: Record<string, unknown> }[] = [];
  let firstCallClaimed = false;
  const setupCalls: any[] = [];
  const marked: any[] = [];
  const websites = new Map<string, WebsiteRow>();
  const id = () => crypto.randomUUID(); // unique across tests, like real database ids
  const store: Store = {
    async numberByE164(e164) { return e164 === "+353419000001" ? { id: "num-1", business_id: ctx.business.id } : null; },
    async businessNumber() { return { id: "num-1", e164: "+353419000001" }; },
    async canAnswer() { return opts.answering ?? "full"; },
    async canCallOut() { return opts.callOut ?? true; },
    async context() { return ctx; },
    async createCall(row) { const i = id(); calls.set(i, { ...row }); return i; },
    async updateCall(i, patch) { Object.assign(calls.get(i)!, patch); },
    async billCall(i) { billed.push(i); return "included"; },
    async bookingsBetween(_b, from, to) {
      return [...bookings.values()].filter((b) => b.status !== "cancelled" && new Date(b.starts_at) >= new Date(from.getTime() - 12 * 3600_000) && new Date(b.starts_at) < to);
    },
    async googleBusy() { return []; },
    async insertBooking(row) { const i = id(); bookings.set(i, { id: i, ...(row as any) }); return i; },
    async upcomingBookingsFor(_b, phone) { return [...bookings.values()].filter((b) => b.customer_phone === phone && b.status !== "cancelled"); },
    async booking(i) { return bookings.get(i) ?? null; },
    async updateBooking(i, patch) { Object.assign(bookings.get(i)!, patch); },
    async createCallPayment(args) { payments.push(args); return "11111111-1111-4111-8111-111111111111"; },
    async claimDueReminders(): Promise<DueReminder[]> {
      const due = [...reminders.values()].filter((r) => r.status === "queued");
      for (const r of due) { r.status = "calling"; r.attempts += 1; }
      return due.map((r) => ({ id: r.id, business_id: r.business_id, booking_id: r.booking_id, customer_phone: r.customer_phone, attempts: r.attempts }));
    },
    async updateReminder(i, patch) { Object.assign(reminders.get(i)!, patch); },
    async canEditBusiness(token, businessId) { return token === "owner-token" && businessId === ctx.business.id; },
    async staffUser(token) { return token === "staff-token" ? "staff-1" : null; },
    async enquiry(i) { return i === "11111111-0000-4000-8000-000000000001" ? { id: i, name: "Aoife", email: "aoife@example.ie", message: "Can't sign up" } : null; },
    async saveEnquiryReply(i, body) { enquiryReplies.push({ id: i, body }); },
    async callRecording(i) { const c = calls.get(i); return c ? { business_id: ctx.business.id, recording_url: c.recording_url ?? null } : null; },
    async website(b) { return websites.get(b) ?? null; },
    async saveWebsite(row) { websites.set(row.business_id, { ...websites.get(row.business_id), ...row }); },
    async websitesDue() { return []; },
    async recordingCall() { return null; },
    async ownerEmails() { return ["owner@example.com"]; },
    async pendingNotifications() { return []; },
    async markNotification(id: string, r: any) { marked.push({ id, ...r }); },
    async businessBrief() { return null; },
    async staffContacts() { return { subs: [] }; },
    async deletePushSubscription() {},
    async memberPushSubs() { return memberSubs; },
    async queueNotification(kind: string, business_id: string | null, details: Record<string, unknown>) { queued.push({ kind, business_id, details }); },
    async insertSetupCall(row: any) { setupCalls.push({ id: `sc-${setupCalls.length + 1}`, status: "new", ...row }); },
    async setupCall(id: string) { return setupCalls.find((x) => x.id === id) ?? null; },
    async updateSetupCall(id: string, patch: Record<string, unknown>) { Object.assign(setupCalls.find((x) => x.id === id) ?? {}, patch); },
    async claimFirstCall(_businessId: string) { if (firstCallClaimed) return null; firstCallClaimed = true; return { plan: ctx.business.plan ?? "trial", trialEndsAt: null }; },
    async pushKeys() { return null; },
  };
  return { store, calls, bookings, payments, reminders, billed, websites, memberSubs, queued, enquiryReplies, setupCalls, marked };
}

export function fakePhone() {
  const done: { what: string; args: unknown[] }[] = [];
  const phone: Phone = {
    async redirect(...a) { done.push({ what: "redirect", args: a }); },
    async hangup(...a) { done.push({ what: "hangup", args: a }); },
    async startRecording(...a) { done.push({ what: "record", args: a }); },
    async dial(a) { done.push({ what: "dial", args: [a] }); return "CA-reminder"; },
    async fetchRecording() { return new Response("mp3"); },
    async listRecordingsBefore() { return []; },
    async deleteRecording(sid) { done.push({ what: "deleteRecording", args: [sid] }); },
  };
  return { phone, done };
}

export const baseContext = (over: Partial<Context["business"]> = {}, more: Partial<Context> = {}): Context => ({
  business: { id: "biz-1", name: "Bright Smile Dental", trade: "dental", plan: "pro", chosen_plan: "pro", status: "live", website: null, business_phone: null, ...over },
  kbData: {
    biz: { name: "Bright Smile Dental", hours: "Mon–Fri 9am–5pm", address: "1 Main St, Drogheda" },
    data: { dental: [{ title: "Check-ups", items: [{ name: "Check-up & clean", price: "€65" }, { name: "Whitening", price: "" }] }] },
  },
  pricesOn: true,
  calendar: "ansr",
  googleConnected: false,
  payments: null,
  ...more,
});

export function testConfig(port: number, xaiUrl: string): Config {
  return {
    port, publicUrl: `http://127.0.0.1:${port}`, wsUrl: `ws://127.0.0.1:${port}`, secret: "test-secret",
    supabaseUrl: "https://example.supabase.co", supabaseServiceKey: "svc",
    twilioSid: "AC123", twilioToken: "twilio-token",
    xaiKey: "xai-test", xaiRealtimeUrl: xaiUrl, xaiVoiceModel: "grok-voice-latest", xaiVoice: "eve", xaiVoiceFemale: "voice-dublin-f", xaiVoiceMale: "voice-dublin-m", xaiTextModel: "grok-4.7", xaiSiteModel: "grok-4.3",
    cartesiaKey: "", cartesiaUrl: "ws://127.0.0.1:1", cartesiaVersion: "2026-08-14", cartesiaModel: "sonic-3.6", cartesiaVoiceFemale: "siobhan-id", cartesiaVoiceMale: "",
    resendKey: "", emailFrom: "no-reply@ansrmycall.com", adminEmails: ["admin@example.com"], supportEmail: "support@example.com",
    timezone: "Europe/Dublin", reminders: false, reminderPollMs: 60_000,
    maxCallMinutes: 30, maxReminderMinutes: 8, silenceHangupSec: 120, aiReadyTimeoutMs: 8000,
  };
}

/** A pretend Grok realtime server. `script` reacts to each client event. */
export function fakeXai(script: (m: any, send: (x: any) => void, ws: WebSocket) => void) {
  const wss = new WebSocketServer({ port: 0 });
  const seen: any[] = [];
  wss.on("connection", (ws, req) => {
    seen.push({ type: "_auth", auth: req.headers.authorization, url: req.url });
    const send = (x: any) => ws.send(JSON.stringify(x));
    send({ type: "conversation.created", conversation: { id: "conv_1" } });
    ws.on("message", (raw) => {
      const m = JSON.parse(raw.toString());
      seen.push(m);
      script(m, send, ws);
    });
  });
  const port = (wss.address() as { port: number }).port;
  return { url: `ws://127.0.0.1:${port}`, seen, close: () => wss.close() };
}

/** A pretend Cartesia TTS server: answers each finished reply with audio chunks, then done. */
export function fakeCartesia(opts: { holdDone?: boolean } = {}) {
  const wss = new WebSocketServer({ port: 0 });
  const seen: any[] = [];
  const heldDone: (() => void)[] = [];
  wss.on("connection", (ws, req) => {
    seen.push({ type: "_conn", key: req.headers["x-api-key"], url: req.url });
    ws.on("message", (raw) => {
      const m = JSON.parse(raw.toString());
      seen.push(m);
      if (m.cancel) return;
      ws.send(JSON.stringify({ type: "chunk", context_id: m.context_id, data: "SIOBHAN:" + m.transcript, done: false }));
      if (m.continue === false) {
        const done = () => ws.send(JSON.stringify({ type: "done", context_id: m.context_id, done: true }));
        if (opts.holdDone) heldDone.push(done); else done();
      }
    });
  });
  const port = (wss.address() as { port: number }).port;
  return { url: `ws://127.0.0.1:${port}`, seen, releaseDone: () => heldDone.splice(0).forEach((f) => f()), close: () => wss.close() };
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Generous: CI machines are slower than a laptop, and a short limit made tests fail at random.
export async function until(fn: () => boolean, ms = 10000) {
  const end = Date.now() + ms;
  while (!fn()) { if (Date.now() > end) throw new Error("timed out waiting"); await wait(10); }
}
