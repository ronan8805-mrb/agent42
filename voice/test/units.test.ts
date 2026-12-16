import assert from "node:assert/strict";
import { test } from "node:test";
import { abilities, greeting, inboundInstructions, knowledgeText, reminderInstructions } from "../src/prompt.ts";
import { twilioSignature } from "../src/security.ts";
import { localDay, localToUtc, toE164, utcToLocal } from "../src/time.ts";
import { baseContext } from "./helpers.ts";
import { cleanEmail } from "../src/tools.ts";

test("Twilio signature matches Twilio's own documented example", () => {
  const p = new URLSearchParams({ CallSid: "CA1234567890ABCDE", Caller: "+12349013030", Digits: "1234", From: "+12349013030", To: "+18005551212" });
  assert.equal(twilioSignature("12345", "https://mycompany.com/myapp.php?foo=1&bar=2", p), "0/KCTR6DLpKmkAf8muzZqo1nDgQ=");
});

test("Irish time: winter and summer", () => {
  assert.equal(localToUtc("2026-12-10T14:30").toISOString(), "2026-12-10T14:30:00.000Z"); // GMT
  assert.equal(localToUtc("2026-07-10T14:30").toISOString(), "2026-07-10T13:30:00.000Z"); // IST
  assert.equal(utcToLocal("2026-07-10T13:30:00Z"), "2026-07-10T14:30");
  const d = localDay("2026-07-10");
  assert.equal(d.from.toISOString(), "2026-07-09T23:00:00.000Z");
  assert.equal(d.to.toISOString(), "2026-07-10T23:00:00.000Z");
});

test("phone numbers become E.164", () => {
  assert.equal(toE164("087 123 4567"), "+353871234567");
  assert.equal(toE164("00353 87 123 4567"), "+353871234567");
  assert.equal(toE164("+44 20 7946 0000"), "+442079460000");
  assert.equal(toE164(""), null);
});

test("plan decides what the agent can do", () => {
  assert.deepEqual(abilities(baseContext({ plan: "starter", chosen_plan: "starter" })), { confirmBookings: false, recorded: false, reminders: false, payments: null });
  assert.equal(abilities(baseContext({ plan: "trial", chosen_plan: "pro" })).confirmBookings, true);
  assert.equal(abilities(baseContext({ plan: "trial", chosen_plan: "starter" })).recorded, true); // the trial always shows Pro
  assert.equal(abilities(baseContext({ plan: "trial", chosen_plan: "elite" })).reminders, false);
  const elite = abilities(baseContext({ plan: "elite" }, { payments: { charges_enabled: true, mode: "deposit", deposit_cents: 1500 } }));
  assert.deepEqual(elite.payments, { mode: "deposit", depositCents: 1500 });
  // Payments only once Stripe is ready.
  assert.equal(abilities(baseContext({ plan: "elite" }, { payments: { charges_enabled: false, mode: "deposit", deposit_cents: 1500 } })).payments, null);
});

test("knowledge text: only what the business filled in; prices can be switched off", () => {
  const ctx = baseContext();
  const k = knowledgeText(ctx);
  assert.match(k, /Opening hours: Mon–Fri 9am–5pm/);
  assert.match(k, /Check-up & clean: €65/);
  assert.doesNotMatch(k, /Business phone number:/); // empty field left out
  const off = knowledgeText(baseContext({}, { pricesOn: false }));
  assert.match(off, /do not give prices/);
  assert.doesNotMatch(off, /€65/);
});

test("instructions never name the software behind ANSR as something to say", () => {
  const ins = inboundInstructions(baseContext(), "full", "+353871234567");
  assert.match(ins, /Never name the companies or software behind you/);
  assert.match(ins, /AI receptionist/);
  assert.doesNotMatch(ins, /you're the receptionist for the business/);
  assert.match(ins, /calls may be recorded/);
  assert.match(ins, /\+353871234567/);
});

test("receipt emails are cleaned up or refused", () => {
  assert.equal(cleanEmail(" John.Smith @ Gmail.com "), "john.smith@gmail.com");
  assert.equal(cleanEmail("mary(at)eir(dot)ie"), "mary@eir.ie");
  assert.equal(cleanEmail("not an email"), null);
  assert.equal(cleanEmail("a@b"), null);
  assert.equal(cleanEmail(42), null);
});

test("callers are told they're talking to an AI (EU AI Act)", () => {
  const ctx = baseContext();
  const g = greeting(ctx, abilities(ctx));
  assert.match(g, /Hello, this is Bright Smile Dental, I'm their AI receptionist, how can I help you\?/);
  const r = reminderInstructions(ctx, { customer_name: "Mary", service: "Check-up", starts_at: "2026-12-20T10:00:00Z" });
  assert.match(r, /Bright Smile Dental's AI receptionist, calling about your booking/);
  assert.doesNotMatch(r, /Never mention AI/);
});

test("each business gets the Dublin voice it picked (female by default)", async () => {
  const { voiceFor } = await import("../src/session.ts");
  const cfg = { xaiVoiceFemale: "voice-dublin-f", xaiVoiceMale: "voice-dublin-m" };
  assert.equal(voiceFor(cfg, baseContext()), "voice-dublin-f");
  const male = baseContext();
  male.kbData = { ...(male.kbData ?? {}), voice: "male" };
  assert.equal(voiceFor(cfg, male), "voice-dublin-m");
});

test("Cartesia text is cut at natural breaks so speech starts early", async () => {
  const { cutPoint } = await import("../src/cartesia.ts");
  assert.equal(cutPoint("Hello there"), -1);
  assert.equal(cutPoint("Hello, this is Mr Bubbles, how"), "Hello, this is Mr Bubbles, ".length);
  assert.equal(cutPoint("It's €65. Shall I"), "It's €65. ".length);
  assert.equal(cutPoint("€6.50 each"), -1); // a decimal point is not a sentence end
  const long = "word ".repeat(25);
  assert.equal(cutPoint(long.trim()), long.trim().lastIndexOf(" ") + 1);
});

test("old recordings are deleted from Twilio once past the business's retention, young ones kept", async () => {
  const { deleteExpiredRecordings } = await import("../src/recordings-cleanup.ts");
  const now = new Date("2026-12-15T12:00:00Z");
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400_000);
  const deleted: string[] = [];
  const cleared: string[] = [];
  const calls: Record<string, { callId: string; startedAt: string; retentionDays: number }> = {
    RE_old: { callId: "c1", startedAt: daysAgo(95).toISOString(), retentionDays: 90 },
    RE_kept_longer: { callId: "c2", startedAt: daysAgo(95).toISOString(), retentionDays: 365 },
    RE_recent: { callId: "c3", startedAt: daysAgo(40).toISOString(), retentionDays: 90 },
  };
  const phone = {
    async listRecordingsBefore() {
      return [
        { sid: "RE_old", created: daysAgo(95) }, { sid: "RE_kept_longer", created: daysAgo(95) },
        { sid: "RE_recent", created: daysAgo(40) }, { sid: "RE_orphan", created: daysAgo(31) }, { sid: "RE_new_orphan", created: daysAgo(5) },
      ];
    },
    async deleteRecording(sid: string) { deleted.push(sid); },
  } as any;
  const store = {
    async recordingCall(sid: string) { return calls[sid] ?? null; },
    async updateCall(id: string, patch: Record<string, unknown>) { if (patch.recording_url === null) cleared.push(id); },
  } as any;
  const n = await deleteExpiredRecordings({ store, phone, log: () => {} }, now);
  assert.equal(n, 2);
  assert.deepEqual(deleted.sort(), ["RE_old", "RE_orphan"]);
  assert.deepEqual(cleared, ["c1"]);
});

test("call emails: summary to the owner, URGENT subject, caller confirmation, reminders only when cancelled or moved", async () => {
  const { sendCallEmails } = await import("../src/finish.ts");
  const { baseContext } = await import("./helpers.ts");
  const sent: any[] = [];
  const mail = async (m: any) => { sent.push(m); };
  const store = { async ownerEmails() { return ["owner@biz.ie"]; } } as any;
  const base = (over: any) => ({
    callId: "c1", businessId: "biz-1", mode: "inbound", ctx: baseContext(), callerNumber: "+353871234567",
    urgent: false, notes: [], details: {}, callerEmail: null, booked: null, ...over,
  }) as any;
  const saved = { summary: "Mary booked a check-up.", outcome: "booked", callerName: "Mary Byrne", details: { Booking: "Check-up, Tuesday 10am" } };

  await sendCallEmails(base({ callerEmail: "mary@gmail.com", booked: { service: "Check-up & clean", start: "2026-12-22T10:00:00Z", pending: false } }), saved, { store, log: () => {}, mail });
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[0].to, ["owner@biz.ie"]);
  assert.equal(sent[0].subject, "Booked: Mary Byrne");
  assert.match(sent[0].html, /Mary booked a check-up\./);
  assert.deepEqual(sent[1].to, ["mary@gmail.com"]);
  assert.equal(sent[1].replyTo, "owner@biz.ie");
  assert.equal(sent[1].fromName, "Bright Smile Dental");
  assert.match(sent[1].subject, /^Booking confirmed: Check-up & clean/);

  sent.length = 0;
  await sendCallEmails(base({ urgent: true }), { ...saved, outcome: "urgent", callerName: null }, { store, log: () => {}, mail });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].subject, "URGENT: +353871234567 needs you now");

  sent.length = 0;
  await sendCallEmails(base({ mode: "reminder", notes: ["Reminder call: confirmed."] }), saved, { store, log: () => {}, mail });
  assert.equal(sent.length, 0);
  await sendCallEmails(base({ mode: "reminder", notes: ["Reminder call: cancelled (can't make it)."] }), saved, { store, log: () => {}, mail });
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /^Reminder call: Mary Byrne/);

  // Names with HTML are escaped.
  sent.length = 0;
  await sendCallEmails(base({}), { ...saved, summary: "<script>x</script>" }, { store, log: () => {}, mail });
  assert.ok(!sent[0].html.includes("<script>"));

  // A failing mailer never throws.
  await sendCallEmails(base({}), saved, { store, log: () => {}, mail: async () => { throw new Error("down"); } });
});

test("staff alerts: new trial and number problems push to staff phones and email; number ready emails the owner", async () => {
  const { sendNotifications, alertFor } = await import("../src/notify.ts");
  const { testConfig } = await import("./helpers.ts");
  const now = new Date().toISOString();
  const queue = [
    { id: "n1", kind: "trial_started", business_id: "b1", details: { plan: "trial", chosen_plan: "pro" }, created_at: now, attempts: 0 },
    { id: "n2", kind: "number_failed", business_id: "b1", details: { error: "Twilio has no 041 numbers", attempts: 1 }, created_at: now, attempts: 0 },
    { id: "n3", kind: "number_ready", business_id: "b1", details: { e164: "+353412140673" }, created_at: now, attempts: 0 },
    { id: "old", kind: "trial_started", business_id: "b1", details: {}, created_at: new Date(Date.now() - 2 * 86400_000).toISOString(), attempts: 0 },
  ];
  const marked: string[] = [];
  const words: Record<string, any> = {};
  const store = {
    async pendingNotifications() { return queue; },
    async markNotification(id: string, r: any) { if (r.sent) { marked.push(id); words[id] = r.staff; } },
    async businessBrief() { return { name: "Mr Bubbles Express", trade: "laundry", plan: "trial", ownerName: "Ronan Buckley", ownerEmail: "ronan@example.com", ownerMobile: "087 123 4567", number: null }; },
    async staffContacts() { return { subs: [{ endpoint: "https://push/1", p256dh: "k", auth: "a" }, { endpoint: "https://push/gone", p256dh: "k", auth: "a" }] }; },
    async deletePushSubscription(e: string) { deleted.push(e); },
    async memberPushSubs() { return []; },
  } as any;
  const deleted: string[] = [];
  const pushed: any[] = [];
  const mails: any[] = [];
  const push = async (s: any, p: any) => { if (s.endpoint.endsWith("gone")) throw Object.assign(new Error("gone"), { statusCode: 410 }); pushed.push(p); };
  const n = await sendNotifications({ store, config: testConfig(0, "ws://x"), log: () => {}, mail: async (m: any) => { mails.push(m); }, push });
  assert.equal(n, 3);
  assert.deepEqual(marked.sort(), ["n1", "n2", "n3", "old"]);
  // The staff alert's words are kept for master control's bell.
  assert.deepEqual(words.n1, { title: "🆕 New trial: Mr Bubbles Express", body: pushed[0].body, url: "/admin" });
  assert.equal(pushed[0].title, "🆕 New trial: Mr Bubbles Express");
  assert.match(pushed[0].body, /Laundry/);
  assert.match(pushed[1].title, /^⚠️ Number problem/);
  assert.deepEqual(deleted, ["https://push/gone"]); // unsubscribed phones are removed
  assert.deepEqual(mails[0].to, ["admin@example.com"]);
  const owner = mails.find((m) => m.to[0] === "ronan@example.com");
  assert.equal(owner.subject, "Your ANSR number is ready: 041 214 0673");
  assert.match(owner.text, /\*\*61\*0412140673#/);
  assert.equal(alertFor({ id: "x", kind: "unknown", business_id: null, details: {}, created_at: now, attempts: 0 }, null), null);
});

test("suspension alerts: owner is told at the start, with 24 hours left, and when the number goes", async () => {
  const { alertFor } = await import("../src/notify.ts");
  const now = new Date().toISOString();
  const brief = { name: "Fr workz", trade: "garage", plan: "pro", ownerName: "Frankie Byrne", ownerEmail: "f@example.com", ownerMobile: null, number: "+353412140673" };
  const n = (kind: string, details: Record<string, unknown> = {}) => ({ id: kind, kind, business_id: "b1", details, created_at: now, attempts: 0 });
  const s = alertFor(n("suspended"), brief)!;
  assert.equal(s.owner!.subject, "ANSR has stopped answering for Fr workz");
  assert.match(s.owner!.text, /^Hi Frankie,/);
  assert.match(s.owner!.text, /within 72 hours, your number 041 214 0673 will be released/);
  assert.match(s.push!.title, /suspended/);
  const w = alertFor(n("suspension_warning"), brief)!;
  assert.equal(w.owner!.subject, "24 hours left to keep your ANSR number 041 214 0673");
  // Once released the brief has no active number: the number comes from the alert itself.
  const r = alertFor(n("number_released", { e164: "+353412140673" }), { ...brief, number: null })!;
  assert.equal(r.owner!.subject, "Your ANSR number 041 214 0673 has been released");
  assert.match(r.owner!.text, /##002#/);
});

test("call alerts: every answered call buzzes the business, hang-ups don't", async () => {
  const { callPush } = await import("../src/finish.ts");
  const base = { callId: "c1", mode: "inbound", callerNumber: "+353871234567", urgent: false, notes: [], transcript: [{ who: "Caller", text: "Hi" }] } as any;
  assert.equal(callPush({ ...base, urgent: true }, { summary: "Burst pipe", outcome: "urgent", callerName: "Mary" })!.title, "🚨 Urgent: Mary needs you now");
  assert.equal(callPush(base, { summary: "Cut Friday 3pm", outcome: "booked", callerName: null })!.title, "📅 New booking: 087 123 4567");
  assert.equal(callPush(base, { summary: "Call back please", outcome: "message", callerName: "Tom" })!.title, "📝 New message: Tom");
  assert.equal(callPush(base, { summary: "Asked opening hours", outcome: "answered", callerName: "Tom" })!.title, "📞 Call answered: Tom");
  assert.equal(callPush({ ...base, transcript: [] }, { summary: "Hung up", outcome: "missed", callerName: null }), null);
  assert.equal(callPush(base, { summary: "x".repeat(300), outcome: "answered", callerName: "Tom" })!.body.length, 158);
  assert.equal(callPush({ ...base, mode: "reminder" }, { summary: "Confirmed", outcome: "answered", callerName: "Tom" }), null);
  assert.match(callPush({ ...base, mode: "reminder", notes: ["Reminder call: cancelled"] }, { summary: "Cancelled", outcome: "answered", callerName: "Tom" })!.title, /Reminder call/);
});

test("business alerts go to the business's phones; staff-only ones don't", async () => {
  const { sendNotifications } = await import("../src/notify.ts");
  const { testConfig } = await import("./helpers.ts");
  const now = new Date().toISOString();
  const queue = [
    { id: "a", kind: "low_credit", business_id: "b1", details: { balance_cents: 480 }, created_at: now, attempts: 0 },
    { id: "b", kind: "payment_received", business_id: "b1", details: { amount_cents: 5000, caller: "Mary" }, created_at: now, attempts: 0 },
    { id: "c", kind: "enquiry", business_id: null, details: { name: "Joe", company: "Joe's Garage", message: "How much?" }, created_at: now, attempts: 0 },
    { id: "d", kind: "trial_expired", business_id: "b1", details: { used: 12 }, created_at: now, attempts: 0 },
  ];
  const store = {
    async pendingNotifications() { return queue; },
    async markNotification() {},
    async businessBrief() { return { name: "Fr workz", trade: "garage", plan: "pro", ownerName: "Frankie", ownerEmail: "f@example.com", ownerMobile: null, number: null }; },
    async staffContacts() { return { subs: [{ endpoint: "https://push/staff", p256dh: "k", auth: "a" }] }; },
    async memberPushSubs() { return [{ endpoint: "https://push/owner", p256dh: "k", auth: "a" }]; },
    async deletePushSubscription() {},
  } as any;
  const pushed: { to: string; title: string }[] = [];
  const mails: any[] = [];
  await sendNotifications({ store, config: testConfig(0, "ws://x"), log: () => {}, mail: async (m: any) => { mails.push(m); }, push: async (s: any, p: any) => { pushed.push({ to: s.endpoint.split("/").pop(), title: p.title }); } });
  const owner = pushed.filter((p) => p.to === "owner").map((p) => p.title);
  const staff = pushed.filter((p) => p.to === "staff").map((p) => p.title);
  assert.deepEqual(owner, ["⚠️ Credit low: €4.80 left", "💶 Payment received: €50.00", "⛔ Your free trial has ended"]);
  assert.deepEqual(staff, ["💶 Card payment: Fr workz €50.00", "✉️ New enquiry: Joe, Joe's Garage", "⌛ Trial ended unpaid: Fr workz"]);
  assert.ok(mails.some((m) => m.to[0] === "f@example.com" && /credit is low/.test(m.subject)));
});
