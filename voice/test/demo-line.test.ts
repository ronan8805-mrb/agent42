import assert from "node:assert/strict";
import { test } from "node:test";
import { demoGreeting, demoInstructions, supportStatus } from "../src/demo.ts";
import { finishCall } from "../src/finish.ts";
import { alertFor } from "../src/notify.ts";
import { abilities, keyTerms } from "../src/prompt.ts";
import type { CallState } from "../src/state.ts";
import { runTool, toolDefs } from "../src/tools.ts";
import { baseContext, memoryStore } from "./helpers.ts";

const demoCtx = () => baseContext({ name: "ANSR", trade: "ansr", plan: "elite", chosen_plan: "elite", internal: true } as any);
const state = (ctx = demoCtx(), callerNumber: string | null = "+353871234567"): CallState => ({
  callId: "c-demo", callSid: "CA", mode: "inbound", businessId: ctx.business.id, ctx, can: abilities(ctx), answering: "full",
  callerNumber, callerName: null, startedAt: Date.now() - 3 * 60_000, outcome: null, urgent: false, details: {}, notes: [],
  transcript: [{ who: "Caller", text: "What does it cost?" }], reminderId: null, reminderBooking: null, reminderDone: false, paymentPending: false, paymentResult: null, finished: false,
} as unknown as CallState);

test("support hours: weekdays 9am to 9pm Irish time", () => {
  assert.equal(supportStatus(new Date("2026-12-16T14:00:00Z")).open, true); // Wed 2pm
  assert.equal(supportStatus(new Date("2026-12-16T20:45:00Z")).open, false); // Wed 8:45pm: too late to promise within the hour
  assert.match(supportStatus(new Date("2026-12-16T22:00:00Z")).words, /tomorrow morning at 9/); // Wed 10pm
  assert.match(supportStatus(new Date("2026-12-18T22:00:00Z")).words, /Monday morning at 9/); // Fri 10pm
  assert.match(supportStatus(new Date("2026-12-19T12:00:00Z")).words, /Monday morning at 9/); // Sat
  assert.match(supportStatus(new Date("2026-12-17T07:30:00Z")).words, /this morning at 9/); // Thu 7:30am
});

test("demo prompt: ANSR facts, the trade demo, and the callback on the caller's number", () => {
  const p = demoInstructions(demoCtx(), "+353871234567");
  assert.match(p, /ANSR's own AI receptionist/);
  assert.match(p, /Should our support ring you on the number you're ringing from\?/);
  assert.match(p, /Starter, 99 euro a month, 100 minutes/);
  assert.match(p, /24 hours or 60 minutes/);
  assert.match(p, /Pretend you're a customer ringing your business/);
  assert.match(p, /thumbs/);
  assert.match(demoInstructions(demoCtx(), null), /number is hidden/);
  assert.match(demoGreeting(true), /calls may be recorded/);
  assert.doesNotThrow(() => keyTerms(demoCtx()));
});

test("demo line only offers the setup call and hanging up", async () => {
  const s = state();
  assert.deepEqual(toolDefs(s).map((t) => t.name), ["request_setup_call", "end_call"]);
  const mem = memoryStore(s.ctx);
  const r = await runTool(s, "book_appointment", { customer_name: "x", service: "y", start: "2026-12-20T10:00" }, { store: mem.store, config: {} as any });
  assert.match(String((r.output as any).error), /isn't available/);
});

test("request_setup_call books a ring-back on the caller's own number", async () => {
  const s = state();
  const mem = memoryStore(s.ctx);
  const deps = { store: mem.store, config: {} as any };
  assert.match(String(((await runTool(s, "request_setup_call", { when: "now" }, deps)).output as any).error), /name/);
  const r = await runTool(s, "request_setup_call", { name: "Mary", trade: "dentist", when: "within the hour" }, deps);
  assert.equal((r.output as any).ok, true);
  const q = mem.queued.find((x) => x.kind === "setup_call")!;
  assert.equal(q.details.phone, "+353871234567");
  assert.equal(q.details.when, "within the hour");
  assert.equal(q.details.Trade, "dentist");
  const hidden = state(demoCtx(), null);
  assert.match(String(((await runTool(hidden, "request_setup_call", { name: "Joe", when: "now" }, deps)).output as any).error), /hidden/);
  await runTool(hidden, "request_setup_call", { name: "Joe", when: "now", callback_number: "087 765 4321" }, deps);
  assert.equal(mem.queued.filter((x) => x.kind === "setup_call")[1].details.phone, "+353877654321");
});

test("a demo call isn't billed, and becomes a lead for staff", async () => {
  const s = state();
  const mem = memoryStore(s.ctx);
  await finishCall(s, { store: mem.store, config: {} as any, log: () => {}, mail: null, push: null });
  assert.equal(mem.billed.length, 0);
  assert.equal(mem.queued.filter((q) => q.kind === "demo_call").length, 1);
  assert.equal(mem.queued.filter((q) => q.kind === "first_call").length, 0);
});

test("staff alerts for setup calls and demo calls", () => {
  const n = (kind: string, details: Record<string, unknown>) => ({ id: "n", kind, business_id: "b", details, created_at: "", attempts: 0 });
  const a = alertFor(n("setup_call", { name: "Mary", phone: "+353871234567", when: "within the hour", source: "Demo line", Trade: "dentist" }), null)!;
  assert.equal(a.push!.title, "📞 Setup call wanted: Mary");
  assert.match(a.push!.body, /087 123 4567 · within the hour · Demo line/);
  assert.match(a.email!.text, /Trade: dentist/);
  const d = alertFor(n("demo_call", { caller: "Mary", number: "+353871234567", summary: "Asked about prices.", details: { Trade: "dentist" }, minutes: 3 }), null)!;
  assert.match(d.push!.title, /Demo line: Mary · 087 123 4567/);
  assert.match(d.email!.text, /Trade: dentist/);
});

test("a customer who sets their trade to ansr doesn't get the demo line", () => {
  const ctx = baseContext({ trade: "ansr" } as any);
  assert.notDeepEqual(toolDefs(state(ctx)).map((t) => t.name), ["request_setup_call", "end_call"]);
});
