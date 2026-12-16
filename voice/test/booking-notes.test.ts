import assert from "node:assert/strict";
import { test } from "node:test";
import { copyDetailsToBooking } from "../src/finish.ts";
import { abilities } from "../src/prompt.ts";
import type { CallState } from "../src/state.ts";
import { runTool } from "../src/tools.ts";
import { utcToLocal } from "../src/time.ts";
import { baseContext, memoryStore } from "./helpers.ts";

function callState(ctx = baseContext()): CallState {
  return {
    callId: "call-1", callSid: "CA1", mode: "inbound", businessId: ctx.business.id, ctx, can: abilities(ctx), answering: "full",
    callerNumber: "+353871234567", callerName: null, startedAt: Date.now(), outcome: null, urgent: false, details: {}, notes: [],
    transcript: [], reminderId: null, reminderBooking: null, reminderDone: false, paymentPending: false, paymentResult: null, finished: false,
  } as CallState;
}

test("add_to_booking: a fault mentioned after booking lands on the booking", async () => {
  const ctx = baseContext();
  const mem = memoryStore(ctx);
  const s = callState(ctx);
  const deps = { store: mem.store, config: {} as any };
  const day = utcToLocal(new Date(Date.now() + 2 * 86400_000)).slice(0, 10);
  const r = await runTool(s, "book_appointment", { customer_name: "Ted", service: "Full service", start: `${day}T11:30`, details: { Reg: "211-B-1369" } }, deps);
  assert.equal((r.output as any).ok, true);
  const add = await runTool(s, "add_to_booking", { note: "Engine revs on its own at lights.", details: { Mileage: "180k" } }, deps);
  assert.equal((add.output as any).ok, true);
  const b = [...mem.bookings.values()][0];
  assert.equal(b.details.notes, "Engine revs on its own at lights.");
  assert.equal(b.details.Reg, "211-B-1369");
  assert.equal(b.details.Mileage, "180k");
});

test("add_to_booking: nothing booked yet is refused", async () => {
  const mem = memoryStore(baseContext());
  const out = await runTool(callState(), "add_to_booking", { note: "x" }, { store: mem.store, config: {} as any });
  assert.match(String((out.output as any).error), /No booking/);
});

test("copyDetailsToBooking: call details join the booking, same label in another case kept once", async () => {
  const mem = memoryStore(baseContext());
  const id = await mem.store.insertBooking({ business_id: "biz-1", customer_name: "Ted", starts_at: new Date().toISOString(), status: "confirmed", details: { Reg: "211-B-1369", Make: "VW Golf" } } as any);
  await copyDetailsToBooking(id, { reg: "211 b 1369", Symptoms: "Revs high at idle", Booking: "Full service, Thu", Make: "Golf" }, mem.store, () => {});
  const d = mem.bookings.get(id)!.details;
  assert.deepEqual(d, { Reg: "211-B-1369", Make: "VW Golf", Symptoms: "Revs high at idle" });
});

test("mergeDetails keeps one of each label, the call's own first", async () => {
  const { mergeDetails } = await import("../src/finish.ts");
  assert.deepEqual(mergeDetails({ Reg: "211-B-1369", Symptoms: "Revs" }, { reg: "211 B1369", symptoms: "revs", Fuel: "Diesel" }),
    { Reg: "211-B-1369", Symptoms: "Revs", Fuel: "Diesel" });
});
