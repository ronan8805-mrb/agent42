import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import WebSocket from "ws";
import { sign, twilioSignature } from "../src/security.ts";
import { createServer } from "../src/server.ts";
import { startReminderLoop } from "../src/reminders.ts";
import { calls } from "../src/state.ts";
import { localToUtc, utcToLocal } from "../src/time.ts";
import { baseContext, fakePhone, fakeXai, memoryStore, testConfig, until, wait } from "./helpers.ts";

// The text-model summary is skipped in tests: every outside fetch fails fast.
const realFetch = globalThis.fetch;
before(() => { globalThis.fetch = (async () => new Response("no", { status: 500 })) as typeof fetch; });
after(() => { globalThis.fetch = realFetch; });

async function post(base: string, path: string, params: Record<string, string>, token = "twilio-token", badSig = false) {
  const body = new URLSearchParams(params);
  const sig = badSig ? "nope" : twilioSignature(token, base + path, body);
  return realFetch(base + path, { method: "POST", headers: { "x-twilio-signature": sig, "Content-Type": "application/x-www-form-urlencoded" }, body });
}

async function startServer(ctxOver: Parameters<typeof baseContext>[0], script: Parameters<typeof fakeXai>[0], more = {}, storeOpts = {}) {
  const xai = fakeXai(script);
  const mem = memoryStore(baseContext(ctxOver, more), storeOpts);
  const tel = fakePhone();
  const logs: unknown[][] = [];
  // Port first, then config that knows it.
  const probe = (await import("node:net")).createServer();
  await new Promise<void>((r) => probe.listen(0, r));
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((r) => probe.close(() => r()));
  const config = testConfig(port, xai.url);
  const { server, newState } = createServer({ config, store: mem.store, phone: tel.phone, log: (...a) => logs.push(a) });
  await new Promise<void>((r) => server.listen(port, r));
  const deps = { config, store: mem.store, phone: tel.phone, log: (...a: unknown[]) => logs.push(a) };
  return { base: config.publicUrl, ws: config.wsUrl, xai, mem, tel, logs, deps, newState, close: () => { server.close(); xai.close(); } };
}

/** Opens the media stream the way Twilio does, from the TwiML. */
async function connectStream(wsBase: string, twiml: string) {
  const call = /name="call" value="([^"]+)"/.exec(twiml)![1];
  const t = /name="t" value="([^"]+)"/.exec(twiml)![1];
  const ws = new WebSocket(`${wsBase}/media`);
  const got: any[] = [];
  ws.on("message", (raw) => got.push(JSON.parse(raw.toString())));
  await new Promise((r) => ws.on("open", r));
  ws.send(JSON.stringify({ event: "connected" }));
  ws.send(JSON.stringify({ event: "start", start: { streamSid: "MZ1", callSid: "CA1", customParameters: { call, t } } }));
  return { ws, got, call };
}

test("Twilio webhooks without a valid signature are refused", async () => {
  const srv = await startServer({}, () => {});
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353871234567", CallSid: "CA1" }, "twilio-token", true);
    assert.equal(r.status, 403);
  } finally { srv.close(); }
});

test("unknown number is told it's not in service", async () => {
  const srv = await startServer({}, () => {});
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419999999", From: "+353871234567", CallSid: "CA1" });
    assert.match(await r.text(), /not in service/);
    assert.equal(srv.mem.calls.size, 0);
  } finally { srv.close(); }
});

test("paused business gets a polite message, no call saved", async () => {
  const srv = await startServer({}, () => {}, {}, { answering: "off" });
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353871234567", CallSid: "CA1" });
    assert.match(await r.text(), /can&apos;t take calls/);
    assert.equal(srv.mem.calls.size, 0);
  } finally { srv.close(); }
});

test("full call: greets, books from the live calendar, hangs up, saves and bills", async () => {
  const day = utcToLocal(new Date(Date.now() + 3 * 86400_000)).slice(0, 10);
  let step = 0;
  const srv = await startServer({}, (m, send) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create" && step === 0) {
      step = 1;
      send({ type: "response.output_audio.delta", delta: "AGENT_AUDIO" });
      send({ type: "response.output_audio_transcript.done", transcript: "Bright Smile Dental, how can I help? Calls may be recorded." });
      send({ type: "response.done" });
    }
    if (m.type === "input_audio_buffer.append" && step === 1) {
      step = 2;
      send({ type: "input_audio_buffer.speech_started" });
      send({ type: "conversation.item.input_audio_transcription.completed", transcript: `Can I book a check-up on ${day} at 10?` });
      send({ type: "response.output_item.done", item: { type: "function_call", name: "check_availability", call_id: "f1", arguments: JSON.stringify({ date: day }) } });
    }
    if (m.type === "conversation.item.create" && m.item?.call_id === "f1") {
      step = 3;
      send({ type: "response.output_item.done", item: { type: "function_call", name: "book_appointment", call_id: "f2",
        arguments: JSON.stringify({ customer_name: "Mary Byrne", service: "Check-up & clean", start: `${day}T10:00`, duration_minutes: 30 }) } });
    }
    if (m.type === "conversation.item.create" && m.item?.call_id === "f2") {
      send({ type: "response.output_audio_transcript.done", transcript: "You're booked in. Goodbye!" });
      send({ type: "response.output_item.done", item: { type: "function_call", name: "end_call", call_id: "f3", arguments: "{}" } });
      send({ type: "response.done" });
    }
  });
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "0871234567", CallSid: "CA1" });
    const xml = await r.text();
    assert.match(xml, /<Connect><Stream url="ws:\/\/127\.0\.0\.1:\d+\/media">/);
    const { ws, got, call } = await connectStream(srv.ws, xml);

    // Agent's audio reaches the caller.
    await until(() => got.some((g) => g.event === "media" && g.media.payload === "AGENT_AUDIO"));
    // Caller speaks.
    ws.send(JSON.stringify({ event: "media", media: { track: "inbound", payload: "CALLER_AUDIO" } }));
    await until(() => got.some((g) => g.event === "clear"));
    await until(() => srv.mem.bookings.size === 1);
    // The caller talked before the greeting finished playing: the next reply opens with the short AI intro.
    assert.ok(srv.xai.seen.some((m) => m.type === "conversation.item.create" && /exactly: "Hi, this is Bright Smile Dental's AI receptionist\."/.test(m.item?.content?.[0]?.text ?? "")));
    const b = [...srv.mem.bookings.values()][0];
    assert.equal(b.customer_name, "Mary Byrne");
    assert.equal(b.customer_phone, "+353871234567"); // the caller's number, made E.164
    assert.equal(b.status, "confirmed"); // Pro books straight in
    assert.equal(b.starts_at, localToUtc(`${day}T10:00`).toISOString());
    assert.equal(b.call_id, call);

    // Hang-up waits for Twilio to finish playing (mark), then ends the call.
    await until(() => got.some((g) => g.event === "mark"));
    ws.send(JSON.stringify({ event: "mark", mark: { name: "after" } }));
    await until(() => srv.tel.done.some((d) => d.what === "hangup"));
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.includes(call));

    const row = srv.mem.calls.get(call)!;
    assert.equal(row.outcome, "booked");
    assert.equal(row.caller_number, "+353871234567");
    assert.match(row.transcript, /Caller: Can I book a check-up/);
    assert.match(row.summary, /Booked: Check-up & clean for Mary Byrne/);
    assert.ok(srv.tel.done.some((d) => d.what === "record")); // Pro calls are recorded
    // The agent was given this business's live knowledge, not a template.
    const upd = srv.xai.seen.find((m) => m.type === "session.update");
    assert.match(upd.session.instructions, /Bright Smile Dental/);
    assert.match(upd.session.instructions, /Check-up & clean: €65/);
    assert.match(upd.session.instructions, /Whitening: no set price/);
    assert.equal(upd.session.audio.input.format.type, "audio/pcmu");
    assert.equal(srv.xai.seen[0].auth, "Bearer xai-test");
    assert.equal(calls.get(call), undefined); // cleaned up
    ws.close();
  } finally { srv.close(); }
});

test("double booking is refused", async () => {
  const day = utcToLocal(new Date(Date.now() + 2 * 86400_000)).slice(0, 10);
  let n = 0;
  const outputs: any[] = [];
  const srv = await startServer({}, (m, send) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create" && n === 0) {
      n = 1;
      const args = (name: string) => JSON.stringify({ customer_name: name, service: "Check-up & clean", start: `${day}T11:00` });
      send({ type: "response.output_item.done", item: { type: "function_call", name: "book_appointment", call_id: "a", arguments: args("Ann") } });
      setTimeout(() => send({ type: "response.output_item.done", item: { type: "function_call", name: "book_appointment", call_id: "b", arguments: args("Bob") } }), 100);
    }
    if (m.type === "conversation.item.create" && m.item?.type === "function_call_output") outputs.push(JSON.parse(m.item.output));
  });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353861111111", CallSid: "CA2" })).text();
    const { ws } = await connectStream(srv.ws, xml);
    await until(() => outputs.length === 2);
    assert.equal(outputs[0].ok, true);
    assert.match(outputs[1].error, /already taken/);
    assert.equal(srv.mem.bookings.size, 1);
    ws.close();
  } finally { srv.close(); }
});

test("Starter and CVRT bookings are requests for staff to confirm", async () => {
  const day = utcToLocal(new Date(Date.now() + 2 * 86400_000)).slice(0, 10);
  for (const over of [{ plan: "starter" as const, chosen_plan: "starter" as const }, { trade: "cvrt" }]) {
    let sent = false;
    const srv = await startServer(over, (m, send) => {
      if (m.type === "session.update") send({ type: "session.updated" });
      if (m.type === "response.create" && !sent) {
        sent = true;
        send({ type: "response.output_item.done", item: { type: "function_call", name: "book_appointment", call_id: "a",
          arguments: JSON.stringify({ customer_name: "Pat", service: "Test", start: `${day}T09:00` }) } });
      }
    });
    try {
      const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353861111111", CallSid: "CA3" })).text();
      const { ws } = await connectStream(srv.ws, xml);
      await until(() => srv.mem.bookings.size === 1);
      assert.equal([...srv.mem.bookings.values()][0].status, "pending");
      ws.close();
    } finally { srv.close(); }
  }
});

test("urgent call shows on the dashboard straight away", async () => {
  let sent = false;
  const srv = await startServer({ trade: "lock" }, (m, send) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create" && !sent) {
      sent = true;
      send({ type: "response.output_item.done", item: { type: "function_call", name: "flag_urgent", call_id: "u",
        arguments: JSON.stringify({ reason: "Locked out with a baby inside", caller_name: "Sinead" }) } });
    }
  });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353861111111", CallSid: "CA4" })).text();
    const { ws, call } = await connectStream(srv.ws, xml);
    await until(() => srv.mem.calls.get(call)?.urgent === true);
    assert.equal(srv.mem.calls.get(call)!.outcome, "urgent");
    assert.equal(srv.mem.calls.get(call)!.summary, "Locked out with a baby inside");
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.includes(call));
    assert.equal(srv.mem.calls.get(call)!.outcome, "urgent");
    ws.close();
  } finally { srv.close(); }
});

test("messages-only mode: no booking tools are offered", async () => {
  const srv = await startServer({}, (m, send) => { if (m.type === "session.update") send({ type: "session.updated" }); }, {}, { answering: "messages_only" });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353861111111", CallSid: "CA5" })).text();
    const { ws } = await connectStream(srv.ws, xml);
    await until(() => srv.xai.seen.some((m) => m.type === "session.update"));
    const upd = srv.xai.seen.find((m) => m.type === "session.update");
    const names = upd.session.tools.map((t: any) => t.name);
    assert.ok(names.includes("take_message"));
    assert.ok(!names.includes("book_appointment"));
    assert.match(upd.session.instructions, /ONLY take messages/);
    ws.close();
  } finally { srv.close(); }
});

test("Elite payment: hands the call to the keypad step, then picks it back up", async () => {
  let phase = 0;
  const srv = await startServer({ plan: "elite", chosen_plan: "elite" }, (m, send) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create" && phase === 0) {
      phase = 1;
      send({ type: "response.output_audio_transcript.done", transcript: "I'll put you through to secure card entry now." });
      send({ type: "response.output_item.done", item: { type: "function_call", name: "take_payment", call_id: "p", arguments: JSON.stringify({ kind: "deposit", description: "Deposit", email: "Mary.Ryan @ Gmail.com" }) } });
      send({ type: "response.done" });
    }
  }, { payments: { charges_enabled: true, mode: "deposit", deposit_cents: 2000 } });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353861111111", CallSid: "CA6" })).text();
    const first = await connectStream(srv.ws, xml);
    await until(() => first.got.some((g) => g.event === "mark"));
    assert.equal(srv.mem.payments[0].p_amount_cents, 2000); // amount from settings, not from the call
    assert.equal(srv.mem.payments[0].p_caller_email, "mary.ryan@gmail.com"); // receipt email, cleaned up
    first.ws.send(JSON.stringify({ event: "mark", mark: { name: "after" } }));
    await until(() => srv.tel.done.some((d) => d.what === "redirect"));
    const redirect = srv.tel.done.find((d) => d.what === "redirect")!;
    assert.equal(redirect.args[1], "https://example.supabase.co/functions/v1/phone-pay?step=start&p=11111111-1111-4111-8111-111111111111");
    // Twilio stops the stream for the keypad step: the call must NOT be saved yet.
    first.ws.send(JSON.stringify({ event: "stop" }));
    await wait(100);
    assert.equal(srv.mem.billed.length, 0);

    // phone-pay sends Twilio back to resume_url with ?payment=paid
    const resumeUrl = new URL(srv.mem.payments[0].p_resume_url);
    resumeUrl.searchParams.set("payment", "paid");
    const path = resumeUrl.pathname + resumeUrl.search;
    const xml2 = await (await post(srv.base, path, { CallSid: "CA6" })).text();
    assert.match(xml2, /<Connect><Stream/);
    const second = await connectStream(srv.ws, xml2);
    await until(() => srv.xai.seen.filter((m) => m.type === "conversation.item.create" && m.item?.type === "message").some((m) => /PAID/.test(m.item.content[0].text)));
    second.ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.length === 1);
    first.ws.close(); second.ws.close();
  } finally { srv.close(); }
});

test("media stream with a forged token is closed", async () => {
  const srv = await startServer({}, () => {});
  try {
    const ws = new WebSocket(`${srv.ws}/media`);
    await new Promise((r) => ws.on("open", r));
    const closed = new Promise((r) => ws.on("close", r));
    ws.send(JSON.stringify({ event: "start", start: { streamSid: "MZ", callSid: "CA", customParameters: { call: "x", t: sign("wrong", "media:x") } } }));
    await closed;
  } finally { srv.close(); }
});

test("Elite reminder call: rings from the business number and records the answer", async () => {
  let sent = false;
  const srv = await startServer({ plan: "elite", chosen_plan: "elite" }, (m, send) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create" && !sent) {
      sent = true;
      send({ type: "response.output_item.done", item: { type: "function_call", name: "reminder_result", call_id: "r", arguments: JSON.stringify({ result: "confirmed" }) } });
    }
  });
  try {
    const start = new Date(Date.now() + 26 * 3600_000).toISOString();
    const bid = await srv.mem.store.insertBooking({ business_id: "biz-1", customer_name: "Mary", customer_phone: "+353871234567", service: "Check-up", starts_at: start, status: "confirmed" });
    srv.mem.reminders.set("rem-1", { id: "rem-1", business_id: "biz-1", booking_id: bid, customer_phone: "+353871234567", status: "queued", attempts: 0 });
    const loop = startReminderLoop(srv.deps, srv.newState);
    await loop.tick();
    loop.stop();
    const dial = srv.tel.done.find((d) => d.what === "dial")!.args[0] as any;
    assert.equal(dial.from, "+353419000001");
    assert.equal(dial.to, "+353871234567");
    const u = new URL(dial.url);
    const xml = await (await post(srv.base, u.pathname + u.search, { CallSid: "CA-reminder", CallStatus: "in-progress" })).text();
    const { ws, call } = await connectStream(srv.ws, xml);
    await until(() => srv.mem.reminders.get("rem-1")!.status === "confirmed");
    assert.equal(srv.mem.reminders.get("rem-1")!.call_id, call);
    const upd = srv.xai.seen.find((m) => m.type === "session.update");
    assert.match(upd.session.instructions, /reminder call/);
    assert.ok(upd.session.tools.some((t: any) => t.name === "reminder_result"));
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.includes(call));
    ws.close();
  } finally { srv.close(); }
});

test("Elite reminder call: skipped when there are no reminder minutes or credit left", async () => {
  const srv = await startServer({ plan: "elite", chosen_plan: "elite" }, () => {}, {}, { callOut: false });
  try {
    const start = new Date(Date.now() + 26 * 3600_000).toISOString();
    const bid = await srv.mem.store.insertBooking({ business_id: "biz-1", customer_name: "Ann", customer_phone: "+353871234567", service: "Check-up", starts_at: start, status: "confirmed" });
    srv.mem.reminders.set("rem-2", { id: "rem-2", business_id: "biz-1", booking_id: bid, customer_phone: "+353871234567", status: "queued", attempts: 0 });
    const loop = startReminderLoop(srv.deps, srv.newState);
    await loop.tick();
    loop.stop();
    assert.equal(srv.mem.reminders.get("rem-2")!.status, "skipped");
    assert.match(srv.mem.reminders.get("rem-2")!.outcome_note, /top up/);
    assert.equal(srv.tel.done.filter((d) => d.what === "dial").length, 0);
  } finally { srv.close(); }
});

test("Elite reminder call is saved as an outbound call", async () => {
  const srv = await startServer({ plan: "elite", chosen_plan: "elite" }, () => {});
  try {
    const start = new Date(Date.now() + 26 * 3600_000).toISOString();
    const bid = await srv.mem.store.insertBooking({ business_id: "biz-1", customer_name: "Ann", customer_phone: "+353871234567", service: "Check-up", starts_at: start, status: "confirmed" });
    srv.mem.reminders.set("rem-3", { id: "rem-3", business_id: "biz-1", booking_id: bid, customer_phone: "+353871234567", status: "queued", attempts: 0 });
    const loop = startReminderLoop(srv.deps, srv.newState);
    await loop.tick();
    loop.stop();
    const row = [...srv.mem.calls.values()].find((c) => c.caller_number === "+353871234567")!;
    assert.equal(row.direction, "outbound");
  } finally { srv.close(); }
});
