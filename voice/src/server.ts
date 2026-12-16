// HTTP + WebSocket server: Twilio's webhooks, the live audio stream, and recording playback.
import { irishTime } from "./notify.ts";
import http from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { finishCall, settleUnansweredReminder } from "./finish.ts";
import { abilities } from "./prompt.ts";
import { checkSigned, sign, validTwilio, xmlEscape } from "./security.ts";
import { readSite } from "./site.ts";
import { bridge, type Deps } from "./session.ts";
import { type CallState, calls, transcriptText } from "./state.ts";
import { resendMailer } from "./email.ts";
import { defaultPusher, pushToAll } from "./notify.ts";
import { spoken, toE164 } from "./time.ts";

const PAYMENT_WAIT_MS = 8 * 60_000;
const VOICEMAIL_KEEP_MS = 15 * 60_000;

export function createServer(deps: Deps) {
  const { config, store, phone, log } = deps;

  const twiml = (inner: string) => `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`;
  const say = (t: string) => `<Say voice="Polly.Amy" language="en-GB">${xmlEscape(t)}</Say>`;
  const stream = (callId: string) =>
    `<Connect><Stream url="${xmlEscape(`${config.wsUrl}/media`)}">` +
    `<Parameter name="call" value="${callId}"/><Parameter name="t" value="${sign(config.secret, `media:${callId}`)}"/>` +
    `</Stream></Connect>`;

  function newState(base: Partial<CallState> & Pick<CallState, "callId" | "callSid" | "mode" | "businessId" | "ctx" | "answering">): CallState {
    return {
      callerNumber: null, callerName: null, startedAt: Date.now(), outcome: null, urgent: false, details: {}, notes: [],
      transcript: [], reminderId: null, reminderBooking: null, reminderDone: false, paymentPending: false, paymentResult: null,
      finished: false, can: abilities(base.ctx), ...base,
    };
  }

  // ------------------------------------------------------------------ incoming call
  async function incoming(p: URLSearchParams): Promise<string> {
    const to = toE164(p.get("To"));
    const from = toE164(p.get("From"));
    const callSid = p.get("CallSid") ?? "";
    const num = to ? await store.numberByE164(to) : null;
    log("incoming call to", to ?? p.get("To"), num ? "" : "(number not attached to any business)");
    if (!num) return twiml(say("Sorry, this number is not in service.") + "<Hangup/>");
    const [ctx, answering] = await Promise.all([store.context(num.business_id), store.canAnswer(num.business_id)]);
    if (!ctx) return twiml(say("Sorry, this number is not in service.") + "<Hangup/>");
    if (answering === "off") return twiml(say(`Sorry, ${ctx.business.name} can't take calls on this line right now. Please try again later.`) + "<Hangup/>");
    const callId = await store.createCall({
      business_id: num.business_id, phone_number_id: num.id, caller_number: from ?? p.get("From") ?? "unknown",
      started_at: new Date().toISOString(), duration_sec: 0, twilio_call_sid: callSid, details: {},
    });
    calls.set(newState({ callId, callSid, mode: "inbound", businessId: num.business_id, ctx, answering, callerNumber: from }));
    log(callId, "incoming", ctx.business.name, answering);
    return twiml(stream(callId));
  }

  // ------------------------------------------------------------------ back from the keypad payment
  function resume(q: URLSearchParams): string {
    const callId = q.get("call") ?? "";
    const s = calls.get(callId);
    if (!s || !checkSigned(config.secret, `resume:${callId}`, q.get("t"))) return twiml(say("Thanks for calling. Goodbye.") + "<Hangup/>");
    s.paymentPending = false;
    s.paymentResult = q.get("payment");
    return twiml(stream(callId));
  }

  // ------------------------------------------------------------------ reminder call answered
  function reminderAnswered(q: URLSearchParams, p: URLSearchParams): string {
    const callId = q.get("call") ?? "";
    const s = calls.get(callId);
    if (!s || !checkSigned(config.secret, `reminder:${callId}`, q.get("t"))) return twiml("<Hangup/>");
    const answeredBy = p.get("AnsweredBy") ?? "";
    if (answeredBy.startsWith("machine") || answeredBy === "fax") {
      // Voicemail: a short message, nothing personal, then hang up.
      s.machine = true;
      const when = s.reminderBooking ? ` on ${spoken(s.reminderBooking.starts_at)}` : "";
      log(callId, "reminder reached voicemail");
      return twiml(say(`Hi, this is ${s.ctx.business.name}'s AI receptionist, calling with a reminder about your booking${when}. If you need to change it, please call ${s.ctx.business.name}. Goodbye.`) + "<Hangup/>");
    }
    return twiml(stream(callId));
  }

  async function reminderStatus(q: URLSearchParams, p: URLSearchParams) {
    const callId = q.get("call") ?? "";
    const s = calls.get(callId);
    if (!s || !checkSigned(config.secret, `reminder:${callId}`, q.get("t"))) return;
    const status = p.get("CallStatus");
    if (status === "completed" && s.machine) {
      // Reached voicemail and left the short message: no conversation, no retry.
      s.finished = true;
      calls.drop(callId);
      await store.updateCall(callId, { outcome: "message", duration_sec: Number(p.get("CallDuration") ?? "0") || 0, summary: "Reminder call reached voicemail. A short reminder message was left." });
      await store.billCall(callId).catch(() => null);
      if (s.reminderId) await store.updateReminder(s.reminderId, { status: "no_answer", outcome_note: "Reached voicemail: left a short reminder message", call_id: callId });
      return;
    }
    if (status === "completed") return; // the media stream's end handles answered calls
    // Not answered, busy or failed: no conversation happened.
    s.finished = true;
    calls.drop(callId);
    await store.updateCall(callId, { outcome: "missed", duration_sec: 0, summary: `Reminder call not answered (${status}).` });
    await store.billCall(callId).catch(() => null);
    if (s.reminderId) await settleUnansweredReminder(s.reminderId, s.businessId, store, "no_answer", callId, Number(q.get("a") ?? "9"));
  }

  // ------------------------------------------------------------------ voicemail when the AI is down
  // Calls sent here are kept for a while after the stream ends, for the recording callback.
  const voicemails = new Map<string, CallState>();
  function voicemail(q: URLSearchParams): string {
    const callId = q.get("call") ?? "";
    if (!checkSigned(config.secret, `vm:${callId}`, q.get("t"))) return twiml("<Hangup/>");
    const s = calls.get(callId) ?? voicemails.get(callId);
    const name = s?.ctx.business.name ?? "the business";
    const t = sign(config.secret, `vm:${callId}`);
    return twiml(
      say(`Sorry, ${name}'s receptionist can't take your call right now. Please leave your name, number and a short message after the tone, and they'll call you back.`) +
      `<Record maxLength="120" timeout="5" playBeep="true" trim="trim-silence"` +
      ` action="${xmlEscape(`${config.publicUrl}/twilio/voicemail-done?call=${callId}&t=${t}`)}"` +
      ` recordingStatusCallback="${xmlEscape(`${config.publicUrl}/twilio/voicemail-saved?call=${callId}&t=${t}`)}" recordingStatusCallbackMethod="POST"/>` +
      "<Hangup/>",
    );
  }

  async function voicemailSaved(q: URLSearchParams, p: URLSearchParams) {
    const callId = q.get("call") ?? "";
    const sid = p.get("RecordingSid");
    if (!sid || !checkSigned(config.secret, `vm:${callId}`, q.get("t"))) return;
    const secs = Number(p.get("RecordingDuration") ?? "0") || 0;
    const s = voicemails.get(callId) ?? calls.get(callId);
    const url = `${config.publicUrl}/recordings/${sid}.mp3`; // played through short-lived links (see /recordings/link)
    if (secs < 2) return; // they hung up without speaking
    await store.updateCall(callId, { recording_url: url, outcome: "message", summary: `Voicemail (${secs} seconds) left while ANSR's receptionist was unavailable. Play the recording to hear it.` });
    log(callId, "voicemail saved", secs, "s");
    const from = s?.callerNumber ?? "an unknown number";
    if (s) {
      const push = await defaultPusher(store).catch(() => null);
      const subs = push ? await store.memberPushSubs(s.businessId).catch(() => []) : [];
      if (push && subs.length) await pushToAll(subs, { title: `🎙️ Voicemail from ${from}`, body: `${secs} seconds. Tap to listen.`, url: "/app/calls", tag: `call-${callId}` }, push, store, log);
    }
    const mail = resendMailer(config);
    if (!s || !mail) return;
    try {
      const owners = await store.ownerEmails(s.businessId);
      if (!owners.length) return;
      const text = `${s.ctx.business.name} has a new voicemail from ${from} (${secs} seconds).\n\nANSR's receptionist couldn't answer this call, so the caller left a message. Listen to it on your dashboard: https://ansrmycall.com/app/calls\n\nANSR`;
      await mail({ to: owners, subject: `Voicemail from ${from}`, text, html: text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>"), fromName: "ANSR" });
    } catch (e) {
      log(callId, "voicemail email failed", (e as Error).message);
    }
  }

  // ------------------------------------------------------------------ recordings (Pro and Elite)
  async function recordingDone(q: URLSearchParams, p: URLSearchParams) {
    const callId = q.get("call") ?? "";
    const sid = p.get("RecordingSid");
    if (!sid || !checkSigned(config.secret, `rec:${callId}`, q.get("t"))) return;
    const url = `${config.publicUrl}/recordings/${sid}.mp3`; // played through short-lived links (see /recordings/link)
    await store.updateCall(callId, { recording_url: url });
  }

  // ------------------------------------------------------------------ website reader (called by the knowledge base page)
  const lastRead = new Map<string, number[]>();
  const siteRead = deps.readSite ?? ((t: string, url: string, items: string[]) => readSite(config, t, url, items));
  async function websiteRead(req: http.IncomingMessage): Promise<[number, unknown]> {
    const token = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
    let body: { business_id?: string; url?: string; trade?: string; items?: unknown; weekly?: boolean };
    try { body = JSON.parse(await readBody(req)); } catch { return [400, { error: "Bad request" }]; }
    const businessId = String(body.business_id ?? "");
    if (!(await store.canEditBusiness(token, businessId))) return [403, { error: "Please sign in again." }];
    const url = String(body.url ?? "").trim().slice(0, 300);
    if (!url) return [400, { error: "Type your website address first." }];
    // Each read costs money: at most one every 20 seconds and 20 a day per business.
    const now = Date.now();
    const recent = (lastRead.get(businessId) ?? []).filter((t) => now - t < 86400_000);
    if (recent.length && now - recent[recent.length - 1] < 20_000) return [429, { error: "Still reading. Give it a moment." }];
    if (recent.length >= 20) return [429, { error: "That's the most reads for today. Try again tomorrow." }];
    lastRead.set(businessId, [...recent, now]);
    const ctx = await store.context(businessId);
    const trade = typeof body.trade === "string" && /^[a-z0-9_-]{1,40}$/.test(body.trade) ? body.trade : ctx?.business.trade ?? "";
    const items = (Array.isArray(body.items) ? body.items : []).map((x) => String(x ?? "").slice(0, 100)).filter(Boolean).slice(0, 400);
    // Reading takes a minute or two, so it runs in the background; the page watches business_websites.
    await store.saveWebsite({ business_id: businessId, url, status: "reading", error: null });
    const started = Date.now();
    void (async () => {
      try {
        const r = await siteRead(trade, url, items);
        await store.saveWebsite({
          business_id: businessId, url: r.url, weekly: body.weekly !== false, status: "ok", error: null,
          facts: r.extracted.facts, extracted: r.extracted, pages: r.pageList, pages_read: r.pages, pdfs_read: r.pdfs,
          read_at: new Date().toISOString(),
        });
        log("site read", businessId, r.url, `${r.pages} pages, ${r.pdfs} pdfs, ${r.extracted.prices.length} prices, ${Math.round((Date.now() - started) / 1000)}s`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        log("site read failed", businessId, url, msg, `${Math.round((Date.now() - started) / 1000)}s`);
        const friendly = /reading service|abort|timeout/i.test(msg) ? "Reading your website took too long. Please try again in a minute." : msg;
        await store.saveWebsite({ business_id: businessId, url, status: "failed", error: friendly.slice(0, 300) }).catch(() => null);
      }
    })();
    return [202, { ok: true, started: true }];
  }

  // ------------------------------------------------------------------ HTTP
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url ?? "/", config.publicUrl);
    if (u.pathname === "/support/enquiry-reply") {
      // Staff answer a website enquiry from master control: emailed to the person, kept on file.
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
      if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return; }
      const send = (status: number, out: unknown) => res.writeHead(status, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify(out));
      try {
        const staff = await store.staffUser(String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, ""));
        if (!staff) return void send(403, { error: "ANSR staff only" });
        const body = JSON.parse((await readBody(req)) || "{}") as { message_id?: string; body?: string };
        const text = String(body.body ?? "").trim().slice(0, 5000);
        const enq = await store.enquiry(String(body.message_id ?? ""));
        if (!enq || !text) return void send(400, { error: "Write a reply first." });
        const mail = deps.mailer ?? resendMailer(config);
        if (!mail) return void send(503, { error: "Email isn't set up on the server." });
        const first = enq.name.split(/\s+/)[0] || "there";
        const quoted = enq.message.split("\n").map((l) => `> ${l}`).join("\n");
        const esc = (x: string) => x.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
        await mail({
          to: [enq.email],
          subject: "Re: your message to ANSR",
          text: `Hi ${first},\n\n${text}\n\nANSR support\nansrmycall.com\n\n---\nYou wrote:\n${quoted}`,
          html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#18181b">${esc(`Hi ${first},`)}<br><br>${esc(text).replace(/\n/g, "<br>")}<br><br>ANSR support<br><a href="https://ansrmycall.com">ansrmycall.com</a><hr style="border:none;border-top:1px solid #e4e4e7;margin:18px 0"><div style="color:#71717a;font-size:13px">You wrote:<br>${esc(enq.message).replace(/\n/g, "<br>")}</div></div>`,
          replyTo: config.supportEmail,
          fromName: "ANSR Support",
        });
        // The email has gone: a failure to file it mustn't look like a failed send.
        const saved = await store.saveEnquiryReply(enq.id, text, staff).then(() => true, (e) => { log("enquiry reply not saved", e); return false; });
        send(200, { ok: true, saved });
      } catch (e) {
        log("enquiry reply", e);
        if (!res.headersSent) send(500, { error: "Couldn't send. Try again." });
      }
      return;
    }
    if (u.pathname === "/support/setup-call-reply") {
      // Staff accept a free setup call from master control: the time and their message are emailed to the person.
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
      if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return; }
      const send = (status: number, out: unknown) => res.writeHead(status, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify(out));
      try {
        const staff = await store.staffUser(String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, ""));
        if (!staff) return void send(403, { error: "ANSR staff only" });
        const body = JSON.parse((await readBody(req)) || "{}") as { id?: string; body?: string; scheduled_for?: string };
        const text = String(body.body ?? "").trim().slice(0, 5000);
        const at = new Date(String(body.scheduled_for ?? ""));
        const row = await store.setupCall(String(body.id ?? ""));
        if (!row) return void send(404, { error: "Setup call not found." });
        if (!text) return void send(400, { error: "Write a message first." });
        if (Number.isNaN(at.getTime())) return void send(400, { error: "Pick the time you'll ring." });
        const patch = { status: "accepted", reply: text, scheduled_for: at.toISOString(), accepted_at: new Date().toISOString() };
        if (!row.email) {
          await store.updateSetupCall(row.id, patch);
          return void send(200, { ok: true, emailed: false });
        }
        const mail = deps.mailer ?? resendMailer(config);
        if (!mail) return void send(503, { error: "Email isn't set up on the server." });
        const first = row.name.split(/\s+/)[0] || "there";
        const esc = (x: string) => x.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
        await mail({
          to: [row.email],
          subject: `Your free ANSR setup call: ${irishTime(at.toISOString())}`,
          text: `Hi ${first},\n\n${text}\n\nANSR support\nansrmycall.com`,
          html: `<div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.55;color:#18181b">${esc(`Hi ${first},`)}<br><br>${esc(text).replace(/\n/g, "<br>")}<br><br>ANSR support<br><a href="https://ansrmycall.com">ansrmycall.com</a></div>`,
          replyTo: config.supportEmail,
          fromName: "ANSR Support",
        });
        // The email has gone: a failure to file it mustn't look like a failed send.
        const saved = await store.updateSetupCall(row.id, patch).then(() => true, (e) => { log("setup call not saved", e); return false; });
        send(200, { ok: true, emailed: true, saved });
      } catch (e) {
        log("setup call reply", e);
        if (!res.headersSent) send(500, { error: "Couldn't send. Try again." });
      }
      return;
    }
    if (u.pathname === "/recordings/link") {
      // The dashboard asks for a playback link with the signed-in person's session token.
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
      if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return; }
      try {
        const token = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
        const body = JSON.parse((await readBody(req)) || "{}") as { call_id?: string };
        const row = await store.callRecording(String(body.call_id ?? ""));
        const sid = row?.recording_url?.match(/\/recordings\/(RE[0-9a-f]{32})\.mp3/i)?.[1];
        if (!row || !sid || !(await store.canEditBusiness(token, row.business_id))) {
          res.writeHead(404, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify({ error: "Recording not found" }));
          return;
        }
        const e = Math.floor(Date.now() / 1000) + 3600;
        const path = `/recordings/${sid}.mp3?e=${e}&t=${sign(config.secret, `play:${sid}:${e}`)}`;
        res.writeHead(200, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify({ path }));
      } catch (e) {
        log("recording link", e);
        if (!res.headersSent) res.writeHead(500, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify({ error: "Try again" }));
      }
      return;
    }
    if (u.pathname === "/site/read") {
      // Called from the browser with the customer's own session token (no cookies), so any origin is fine.
      const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
      if (req.method === "OPTIONS") { res.writeHead(204, cors).end(); return; }
      if (req.method !== "POST") { res.writeHead(405, cors).end(); return; }
      try {
        const [status, out] = await websiteRead(req);
        res.writeHead(status, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify(out));
      } catch (e) {
        log("site read", e);
        if (!res.headersSent) res.writeHead(500, { ...cors, "Content-Type": "application/json" }).end(JSON.stringify({ error: "Something went wrong. Please try again." }));
      }
      return;
    }
    try {
      if (req.method === "GET" && u.pathname === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ ok: true, liveCalls: calls.size() }));
        return;
      }
      if (req.method === "GET" && u.pathname.startsWith("/recordings/")) {
        const sid = u.pathname.slice("/recordings/".length).replace(/\.mp3$/, "");
        // Playback links last an hour (audit #17): t signs the recording and the expiry time e.
        const e = Number(u.searchParams.get("e") ?? "0");
        const fresh = Number.isFinite(e) && e * 1000 > Date.now() && e * 1000 < Date.now() + 2 * 3600_000;
        if (!/^RE[0-9a-f]{32}$/i.test(sid) || !fresh || !checkSigned(config.secret, `play:${sid}:${e}`, u.searchParams.get("t"))) {
          res.writeHead(404).end();
          return;
        }
        const r = await phone.fetchRecording(`https://api.twilio.com/2010-04-01/Accounts/${config.twilioSid}/Recordings/${sid}`);
        if (!r.ok || !r.body) { res.writeHead(404).end(); return; }
        res.writeHead(200, { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600" });
        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      if (req.method !== "POST" || !u.pathname.startsWith("/twilio/")) { res.writeHead(404).end(); return; }

      // Every Twilio webhook must carry Twilio's signature for this exact URL.
      const body = await readBody(req);
      const params = new URLSearchParams(body);
      const signedUrl = config.publicUrl + u.pathname + u.search;
      if (!validTwilio(config.twilioToken, signedUrl, params, req.headers["x-twilio-signature"] as string | undefined)) {
        // Usually PUBLIC_URL doesn't match the webhook address set on the number in Twilio.
        log("twilio webhook refused: bad signature", u.pathname, "signed for", signedUrl, "host", req.headers.host ?? "");
        res.writeHead(403).end("Forbidden");
        return;
      }
      let xml = "";
      switch (u.pathname) {
        case "/twilio/incoming": xml = await incoming(params); break;
        case "/twilio/resume": xml = resume(u.searchParams); break;
        case "/twilio/reminder": xml = reminderAnswered(u.searchParams, params); break;
        case "/twilio/voicemail": xml = voicemail(u.searchParams); break;
        case "/twilio/voicemail-done": xml = twiml(say("Thanks, your message has been passed on. Goodbye.") + "<Hangup/>"); break;
        case "/twilio/voicemail-saved": await voicemailSaved(u.searchParams, params); break;
        case "/twilio/reminder-status": await reminderStatus(u.searchParams, params); break;
        case "/twilio/recording": await recordingDone(u.searchParams, params); break;
        default: res.writeHead(404).end(); return;
      }
      if (xml) res.writeHead(200, { "Content-Type": "text/xml" }).end(xml);
      else res.writeHead(204).end();
    } catch (e) {
      log("http", u.pathname, e);
      if (!res.headersSent) {
        res.writeHead(200, { "Content-Type": "text/xml" })
          .end(twiml(say("Sorry, we're having trouble taking your call. Please try again in a few minutes.") + "<Hangup/>"));
      }
    }
  });

  // ------------------------------------------------------------------ live audio
  const wss = new WebSocketServer({ noServer: true });
  server.on("upgrade", (req, socket, head) => {
    if (new URL(req.url ?? "/", config.publicUrl).pathname !== "/media") { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => onMedia(ws));
  });

  function onMedia(ws: WebSocket) {
    const first = (raw: WebSocket.RawData) => {
      let m: any;
      try { m = JSON.parse(raw.toString()); } catch { return; }
      if (m.event === "connected") return;
      if (m.event !== "start") return;
      ws.off("message", first);
      const callId = m.start?.customParameters?.call ?? "";
      const s = calls.get(callId);
      if (!s || !checkSigned(config.secret, `media:${callId}`, m.start?.customParameters?.t)) { ws.close(); return; }
      const resumed = s.paymentResult !== null || s.transcript.length > 0;
      if (s.can.recorded && !resumed && s.mode === "inbound") {
        phone.startRecording(s.callSid, `${config.publicUrl}/twilio/recording?call=${callId}&t=${sign(config.secret, `rec:${callId}`)}`)
          .catch((e) => log(callId, "recording not started", e.message));
      }
      // Staff can watch the conversation live in admin: the transcript so far, every 4 seconds.
      let shown = -1;
      const live = setInterval(() => {
        const n = s.transcript.reduce((a, t) => a + t.text.length, 0);
        if (n === shown) return;
        shown = n;
        store.updateCall(callId, { live_transcript: transcriptText(s).slice(-4000) }).catch(() => {});
      }, 4000);
      live.unref();
      bridge(ws, m.start.streamSid, s, deps, {
        resumed,
        onEnd: (reason) => {
          clearInterval(live);
          log(callId, "stream ended:", reason, s.paymentPending ? "(on payment step)" : "");
          if (s.paymentPending) {
            // Back soon from the keypad step; if not, save the call as it stands.
            setTimeout(() => { if (calls.get(callId) && s.paymentPending) void done(s); }, PAYMENT_WAIT_MS).unref();
            return;
          }
          void done(s);
        },
      });
    };
    ws.on("message", first);
  }

  async function done(s: CallState) {
    calls.drop(s.callId);
    if (s.voicemail) {
      voicemails.set(s.callId, s);
      setTimeout(() => voicemails.delete(s.callId), VOICEMAIL_KEEP_MS).unref();
    }
    await finishCall(s, { store, config, log });
  }

  return { server, newState };
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 1_000_000) { reject(new Error("too big")); req.destroy(); }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}
