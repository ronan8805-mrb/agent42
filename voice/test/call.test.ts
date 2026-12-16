import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import WebSocket from "ws";
import { sign, twilioSignature } from "../src/security.ts";
import { createServer } from "../src/server.ts";
import { startReminderLoop } from "../src/reminders.ts";
import { calls } from "../src/state.ts";
import { localToUtc, utcToLocal } from "../src/time.ts";
import { baseContext, fakeCartesia, fakePhone, fakeXai, memoryStore, testConfig, until, wait } from "./helpers.ts";

// The text-model summary is skipped in tests: every outside fetch fails fast.
const realFetch = globalThis.fetch;
before(() => { globalThis.fetch = (async () => new Response("no", { status: 500 })) as typeof fetch; });
after(() => { globalThis.fetch = realFetch; });

async function post(base: string, path: string, params: Record<string, string>, token = "twilio-token", badSig = false) {
  const body = new URLSearchParams(params);
  const sig = badSig ? "nope" : twilioSignature(token, base + path, body);
  return realFetch(base + path, { method: "POST", headers: { "x-twilio-signature": sig, "Content-Type": "application/x-www-form-urlencoded" }, body });
}

async function startServer(ctxOver: Parameters<typeof baseContext>[0], script: Parameters<typeof fakeXai>[0], more = {}, storeOpts = {}, configOver: Record<string, unknown> = {}) {
  const xai = fakeXai(script);
  const mem = memoryStore(baseContext(ctxOver, more), storeOpts);
  const tel = fakePhone();
  const logs: unknown[][] = [];
  // Port first, then config that knows it.
  const probe = (await import("node:net")).createServer();
  await new Promise<void>((r) => probe.listen(0, r));
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((r) => probe.close(() => r()));
  const config = { ...testConfig(port, xai.url), ...configOver };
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
    await until(() => got.some((g) => g.event === "mark" && g.mark?.name === "after")); // not the greeting's mark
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
    await until(() => first.got.some((g) => g.event === "mark" && g.mark?.name === "after"));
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

/** Grok script for a short call: greets, then says goodbye and hangs up when the caller speaks. */
const greetThenBye = (m: any, send: (x: any) => void) => {
  if (m.type === "session.update" && m.session?.instructions) send({ type: "session.updated" });
  if (m.type === "response.create" && !greetThenBye.greeted) {
    greetThenBye.greeted = true;
    send({ type: "response.created" });
    send({ type: "response.output_audio.delta", delta: "GROK_AUDIO" });
    send({ type: "response.output_audio_transcript.delta", delta: "Hello, this is Bright Smile Dental, " });
    send({ type: "response.output_audio_transcript.delta", delta: "I'm their AI receptionist, how can I help you?" });
    send({ type: "response.output_audio_transcript.done", transcript: "Hello, this is Bright Smile Dental, I'm their AI receptionist, how can I help you?" });
    send({ type: "response.done" });
  }
  if (m.type === "input_audio_buffer.append" && !greetThenBye.bye) {
    greetThenBye.bye = true;
    send({ type: "response.created" });
    send({ type: "response.output_audio_transcript.done", transcript: "No problem. Goodbye!" });
    send({ type: "response.output_item.done", item: { type: "function_call", name: "end_call", call_id: "e1", arguments: "{}" } });
    send({ type: "response.done" });
  }
};
greetThenBye.greeted = false; greetThenBye.bye = false;

test("Cartesia voice: Siobhan speaks the agent's words, Grok's audio is dropped, hang-up waits for her", async () => {
  greetThenBye.greeted = false; greetThenBye.bye = false;
  const cart = fakeCartesia({ holdDone: true });
  const srv = await startServer({ voice_engine: "cartesia" }, greetThenBye, {}, {}, { cartesiaKey: "cart-key", cartesiaUrl: cart.url });
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "0871234567", CallSid: "CA1" });
    const { ws, got } = await connectStream(srv.ws, await r.text());
    await until(() => got.some((g) => g.event === "media" && String(g.media.payload).startsWith("SIOBHAN:")));
    assert.equal(cart.seen[0].key, "cart-key");
    assert.match(cart.seen[0].url, /cartesia_version=2026-08-14/);
    const first = cart.seen.find((m) => m.transcript);
    assert.equal(first.voice.id, "siobhan-id");
    assert.deepEqual(first.output_format, { container: "raw", encoding: "pcm_mulaw", sample_rate: 8000 });
    // Sent in pieces as Grok writes, the first piece before the sentence is finished.
    assert.equal(first.transcript, "Hello, this is Bright Smile Dental, ");
    assert.equal(first.continue, true);
    assert.ok(!got.some((g) => g.event === "media" && g.media.payload === "GROK_AUDIO"), "Grok's own audio must not reach the caller");

    // Greeting mark only once Siobhan has finished the greeting.
    await wait(100);
    assert.ok(!got.some((g) => g.event === "mark" && g.mark.name === "greeting"));
    cart.releaseDone();
    await until(() => got.some((g) => g.event === "mark" && g.mark.name === "greeting"));

    // Caller speaks; the agent says goodbye and hangs up, but only after Siobhan's goodbye is out.
    ws.send(JSON.stringify({ event: "media", media: { track: "inbound", payload: "CALLER" } }));
    await until(() => got.some((g) => g.event === "media" && g.media.payload === "SIOBHAN:Goodbye!"));
    await wait(100);
    assert.ok(!got.some((g) => g.event === "mark" && g.mark.name === "after"));
    cart.releaseDone();
    await until(() => got.some((g) => g.event === "mark" && g.mark.name === "after"));
    ws.send(JSON.stringify({ event: "mark", mark: { name: "after" } }));
    await until(() => srv.tel.done.some((d) => d.what === "hangup"));
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.length > 0);
    ws.close();
  } finally { srv.close(); cart.close(); }
});

test("Cartesia down: the call carries on in Grok's own voice", async () => {
  greetThenBye.greeted = false; greetThenBye.bye = false;
  // Nothing listens on this address, so the Cartesia connection fails straight away.
  const srv = await startServer({ voice_engine: "cartesia" }, greetThenBye, {}, {}, { cartesiaKey: "cart-key", cartesiaUrl: "ws://127.0.0.1:9" });
  try {
    await wait(200); // let the failed connection be noticed before Grok speaks
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "0871234567", CallSid: "CA1" });
    const { ws, got } = await connectStream(srv.ws, await r.text());
    await until(() => got.some((g) => g.event === "media" && g.media.payload === "GROK_AUDIO"));
    await until(() => got.some((g) => g.event === "mark" && g.mark.name === "greeting"));
    assert.ok(srv.logs.some((l) => /cartesia failed/.test(l.join(" "))));
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.length > 0);
    ws.close();
  } finally { srv.close(); }
});

test("businesses not switched to Cartesia keep Grok's voice even with a key set", async () => {
  greetThenBye.greeted = false; greetThenBye.bye = false;
  const cart = fakeCartesia();
  const srv = await startServer({}, greetThenBye, {}, {}, { cartesiaKey: "cart-key", cartesiaUrl: cart.url });
  try {
    const r = await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "0871234567", CallSid: "CA1" });
    const { ws, got } = await connectStream(srv.ws, await r.text());
    await until(() => got.some((g) => g.event === "media" && g.media.payload === "GROK_AUDIO"));
    assert.equal(cart.seen.length, 0);
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.length > 0);
    ws.close();
  } finally { srv.close(); cart.close(); }
});

test("Grok not ready: the caller is sent to leave a voicemail, which is saved on the call", async () => {
  const srv = await startServer({}, () => {}, {}, {}, { aiReadyTimeoutMs: 150 });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353871234567", CallSid: "CA1" })).text();
    const { ws, call } = await connectStream(srv.ws, xml);
    await until(() => srv.tel.done.some((d) => d.what === "redirect"));
    const vmUrl = new URL(srv.tel.done.find((d) => d.what === "redirect")!.args[1] as string);
    assert.equal(vmUrl.pathname, "/twilio/voicemail");
    await until(() => srv.mem.queued.some((q) => q.kind === "ai_down")); // staff are alerted
    const vm = await (await post(srv.base, vmUrl.pathname + vmUrl.search, { CallSid: "CA1" })).text();
    assert.match(vm, /can&apos;t take your call right now/);
    assert.match(vm, /<Record /);
    ws.send(JSON.stringify({ event: "stop" }));
    await until(() => srv.mem.billed.includes(call));
    assert.match(srv.mem.calls.get(call)!.summary, /voicemail/);
    const saved = new URL(/recordingStatusCallback="([^"]+)"/.exec(vm)![1].replace(/&amp;/g, "&"));
    await post(srv.base, saved.pathname + saved.search, { RecordingSid: "RE123", RecordingDuration: "14" });
    const row = srv.mem.calls.get(call)!;
    assert.equal(row.outcome, "message");
    assert.match(row.recording_url, /\/recordings\/RE123\.mp3$/); // no lasting token in the saved link
    // A forged voicemail callback is ignored.
    await post(srv.base, `/twilio/voicemail-saved?call=${call}&t=nope`, { RecordingSid: "RE999", RecordingDuration: "9" });
    assert.match(srv.mem.calls.get(call)!.recording_url, /RE123/);
    ws.close();
  } finally { srv.close(); }
});

test("Grok drops mid-call: the caller is sent to voicemail", async () => {
  const srv = await startServer({}, (m, send, ws) => {
    if (m.type === "session.update") send({ type: "session.updated" });
    if (m.type === "response.create") ws.close();
  });
  try {
    const xml = await (await post(srv.base, "/twilio/incoming", { To: "+353419000001", From: "+353871234567", CallSid: "CA1" })).text();
    const { ws } = await connectStream(srv.ws, xml);
    await until(() => srv.tel.done.some((d) => d.what === "redirect" && /\/twilio\/voicemail/.test(String(d.args[1]))));
    ws.close();
  } finally { srv.close(); }
});

test("reminder call that reaches voicemail leaves a short message and isn't retried", async () => {
  const srv = await startServer({ plan: "elite", chosen_plan: "elite" }, () => {});
  try {
    const start = new Date(Date.now() + 26 * 3600_000).toISOString();
    const bid = await srv.mem.store.insertBooking({ business_id: "biz-1", customer_name: "Mary", customer_phone: "+353871234567", service: "Check-up", starts_at: start, status: "confirmed" });
    srv.mem.reminders.set("rem-vm", { id: "rem-vm", business_id: "biz-1", booking_id: bid, customer_phone: "+353871234567", status: "queued", attempts: 0 });
    const loop = startReminderLoop(srv.deps, srv.newState);
    await loop.tick();
    loop.stop();
    const dial = srv.tel.done.find((d) => d.what === "dial")!.args[0] as any;
    const u = new URL(dial.url);
    const xml = await (await post(srv.base, u.pathname + u.search, { CallSid: "CA-reminder", CallStatus: "in-progress", AnsweredBy: "machine_end_beep" })).text();
    assert.match(xml, /reminder about your booking/);
    assert.match(xml, /<Hangup\/>/);
    assert.doesNotMatch(xml, /<Stream/);
    assert.doesNotMatch(xml, /Mary/); // nothing personal on a voicemail
    const s = new URL(dial.statusCallback);
    await post(srv.base, s.pathname + s.search, { CallSid: "CA-reminder", CallStatus: "completed", CallDuration: "21" });
    const rem = srv.mem.reminders.get("rem-vm")!;
    assert.equal(rem.status, "no_answer");
    assert.match(rem.outcome_note, /voicemail/);
    const call = rem.call_id as string;
    assert.equal(srv.mem.calls.get(call)!.duration_sec, 21);
    assert.ok(srv.mem.billed.includes(call));
  } finally { srv.close(); }
});

test("recordings play only through short-lived links the business asks for", async () => {
  const srv = await startServer({}, () => {});
  try {
    const sid = "RE" + "a".repeat(32);
    srv.mem.calls.set("11111111-2222-4333-8444-555555555555", { recording_url: `${srv.base}/recordings/${sid}.mp3` } as never);
    const ask = (token: string) =>
      realFetch(`${srv.base}/recordings/link`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ call_id: "11111111-2222-4333-8444-555555555555" }) });
    assert.equal((await ask("someone-else")).status, 404); // not their business
    const r = await ask("owner-token");
    assert.equal(r.status, 200);
    const { path } = (await r.json()) as { path: string };
    assert.match(path, new RegExp(`^/recordings/${sid}\\.mp3\\?e=\\d+&t=`));
    assert.equal((await realFetch(srv.base + path)).status, 200);
    // The old never-expiring form, and an expired link, no longer play.
    assert.equal((await realFetch(`${srv.base}/recordings/${sid}.mp3?t=${sign("x", `play:${sid}`)}`)).status, 404);
    const old = Math.floor(Date.now() / 1000) - 10;
    assert.equal((await realFetch(`${srv.base}/recordings/${sid}.mp3?e=${old}&t=${sign(srv.deps.config.secret, `play:${sid}:${old}`)}`)).status, 404);
  } finally { srv.close(); }
});

test("staff answer a website enquiry by email from master control", async () => {
  const sent: any[] = [];
  const xai = fakeXai(() => {});
  const mem = memoryStore(baseContext({}), {});
  const tel = fakePhone();
  const probe = (await import("node:net")).createServer();
  await new Promise<void>((r) => probe.listen(0, r));
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((r) => probe.close(() => r()));
  const config = testConfig(port, xai.url);
  const { server } = createServer({ config, store: mem.store, phone: tel.phone, log: () => {}, mailer: async (m) => { sent.push(m); } });
  await new Promise<void>((r) => server.listen(port, r));
  try {
    const reply = (token: string, body: object) =>
      realFetch(`${config.publicUrl}/support/enquiry-reply`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    assert.equal((await reply("owner-token", { message_id: "11111111-0000-4000-8000-000000000001", body: "Hi" })).status, 403); // staff only
    const r = await reply("staff-token", { message_id: "11111111-0000-4000-8000-000000000001", body: "Try signing up again now, it's fixed." });
    assert.equal(r.status, 200);
    assert.deepEqual(sent[0].to, ["aoife@example.ie"]);
    assert.equal(sent[0].replyTo, "support@example.com"); // their reply lands in our inbox
    assert.match(sent[0].text, /^Hi Aoife,\n\nTry signing up again now/);
    assert.match(sent[0].text, /You wrote:\n> Can't sign up/);
    assert.deepEqual(mem.enquiryReplies, [{ id: "11111111-0000-4000-8000-000000000001", body: "Try signing up again now, it's fixed." }]);
  } finally { server.close(); xai.close(); }
});

test("staff accept a free setup call: the time and message are emailed to the person", async () => {
  const sent: any[] = [];
  const xai = fakeXai(() => {});
  const mem = memoryStore(baseContext({}), {});
  await mem.store.insertSetupCall({ name: "Mary Byrne", phone: "+353871234567", email: "mary@example.ie", preferred: "Tomorrow, 10am to 11am", source: "website" });
  const tel = fakePhone();
  const probe = (await import("node:net")).createServer();
  await new Promise<void>((r) => probe.listen(0, r));
  const port = (probe.address() as { port: number }).port;
  await new Promise<void>((r) => probe.close(() => r()));
  const config = testConfig(port, xai.url);
  const { server } = createServer({ config, store: mem.store, phone: tel.phone, log: () => {}, mailer: async (m) => { sent.push(m); } });
  await new Promise<void>((r) => server.listen(port, r));
  try {
    const accept = (token: string, body: object) =>
      realFetch(`${config.publicUrl}/support/setup-call-reply`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    assert.equal((await accept("owner-token", { id: "sc-1", body: "Hi", scheduled_for: "2026-12-17T10:00:00Z" })).status, 403);
    assert.equal((await accept("staff-token", { id: "sc-1", body: "", scheduled_for: "2026-12-17T10:00:00Z" })).status, 400);
    const r = await accept("staff-token", { id: "sc-1", body: "We'll ring you on 087 123 4567 at 10am tomorrow.", scheduled_for: "2026-12-17T10:00:00Z" });
    assert.equal(r.status, 200);
    assert.deepEqual(sent[0].to, ["mary@example.ie"]);
    assert.equal(sent[0].subject, "Your free ANSR setup call: Thu 17 Dec, 10:00");
    assert.match(sent[0].text, /^Hi Mary,\n\nWe'll ring you/);
    assert.equal(mem.setupCalls[0].status, "accepted");
    assert.equal(mem.setupCalls[0].scheduled_for, "2026-12-17T10:00:00.000Z");
  } finally { server.close(); xai.close(); }
});
