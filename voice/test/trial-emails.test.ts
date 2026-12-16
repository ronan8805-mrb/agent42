import assert from "node:assert/strict";
import { test } from "node:test";
import { finishCall } from "../src/finish.ts";
import { alertFor, irishTime, type Brief, type Notification } from "../src/notify.ts";
import { abilities } from "../src/prompt.ts";
import type { CallState } from "../src/state.ts";
import { baseContext, memoryStore } from "./helpers.ts";

const brief: Brief = { name: "F r workz", trade: "garage", plan: "trial", ownerName: "Frankie Ryan", ownerEmail: "f@example.com", ownerMobile: "0871234567", number: "+353412140673" };
const note = (kind: string, details: Record<string, unknown>): Notification => ({ id: "n1", kind, business_id: "biz-1", details, created_at: new Date().toISOString(), attempts: 0 });

test("irishTime shows Irish local time", () => {
  assert.equal(irishTime("2026-12-17T11:30:00Z"), "Thu 17 Dec, 11:30");
  assert.equal(irishTime("2026-07-01T10:00:00Z"), "Wed 1 Jul, 11:00");
  assert.equal(irishTime(null), "");
});

test("first call email: what ANSR did, the booking, and the plans link on a trial", () => {
  const a = alertFor(note("first_call", { summary: "Ted booked a full service.", plan: "trial", booked_for: "2026-12-17T11:30:00Z", trial_ends_at: "2026-12-17T09:00:00Z" }), brief)!;
  assert.match(a.owner!.subject, /first call for F r workz/);
  assert.match(a.owner!.text, /^Hi Frankie,/);
  assert.match(a.owner!.text, /"Ted booked a full service\."/);
  assert.match(a.owner!.text, /Booked in for Thu 17 Dec, 11:30\./);
  assert.match(a.owner!.text, /trial runs until Thu 17 Dec, 09:00/);
  assert.match(a.owner!.text, /app\/billing/);
  assert.match(a.owner!.text, /setup#setup-call/);
});

test("first call email on a paid plan has no trial or plans lines", () => {
  const a = alertFor(note("first_call", { summary: "A question about prices.", plan: "pro" }), brief)!;
  assert.doesNotMatch(a.owner!.text, /trial|billing/);
});

test("trial ending email: when it ends, minutes left, and the plans", () => {
  const a = alertFor(note("trial_ending", { ends_at: "2026-12-17T09:00:00Z", minutes_left: 42 }), brief)!;
  assert.equal(a.owner!.subject, "Your ANSR free trial ends soon");
  assert.match(a.owner!.text, /ends soon: Thu 17 Dec, 09:00, or when your last 42 free minutes are used/);
  assert.match(a.owner!.text, /Starter €99/);
  assert.ok(a.ownerPush && a.push);
});

test("number ready email offers the free setup call", () => {
  const a = alertFor(note("number_ready", { e164: "+353412140673" }), brief)!;
  assert.match(a.owner!.text, /free 10-minute setup call/);
});

test("finishCall queues the first-call email once, and not for a call nobody spoke on", async () => {
  const ctx = baseContext();
  const mem = memoryStore(ctx);
  const deps = { store: mem.store, config: {} as any, log: () => {}, mail: null, push: null };
  const make = (spoke: boolean): CallState => ({
    callId: "c" + Math.random(), callSid: "CA", mode: "inbound", businessId: ctx.business.id, ctx, can: abilities(ctx), answering: "full",
    callerNumber: "+353871234567", callerName: "Ted", startedAt: Date.now(), outcome: null, urgent: false, details: {}, notes: ["Asked about prices"],
    transcript: spoke ? [{ who: "Caller", text: "Hi" }] : [], reminderId: null, reminderBooking: null, reminderDone: false, paymentPending: false, paymentResult: null, finished: false,
  } as unknown as CallState);
  await finishCall(make(false), deps);
  assert.equal(mem.queued.filter((q) => q.kind === "first_call").length, 0);
  await finishCall(make(true), deps);
  await finishCall(make(true), deps);
  assert.equal(mem.queued.filter((q) => q.kind === "first_call").length, 1);
});
