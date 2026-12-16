// One live phone call: Twilio's audio stream on one side, Grok's realtime voice on the other.
// Audio passes straight through (both speak 8 kHz μ-law), so there is no re-encoding delay.
import WebSocket from "ws";
import type { Config } from "./config.ts";
import { type Speaker, cartesiaSpeaker } from "./cartesia.ts";
import { greeting, inboundInstructions, keyTerms, reminderInstructions } from "./prompt.ts";
import { DEMO_MAX_MINUTES, demoGreeting, demoInstructions, isDemo } from "./demo.ts";
import { type CallState, addLine } from "./state.ts";
import type { Context, Store } from "./store.ts";
import { sign } from "./security.ts";
import { runTool, toolDefs } from "./tools.ts";
import type { Phone } from "./twilio.ts";

/** The business's chosen ANSR voice: "male" or the Dublin female voice by default. */
export const voiceFor = (config: Pick<Config, "xaiVoiceFemale" | "xaiVoiceMale">, ctx: Context) =>
  (ctx.kbData as { voice?: string } | null)?.voice === "male" ? config.xaiVoiceMale : config.xaiVoiceFemale;

/** The Cartesia voice ID for this business, or "" to use Grok's own voice. */
export function cartesiaVoiceFor(config: Pick<Config, "cartesiaKey" | "cartesiaVoiceFemale" | "cartesiaVoiceMale">, ctx: Context) {
  if (!config.cartesiaKey || ctx.business.voice_engine !== "cartesia") return "";
  return (ctx.kbData as { voice?: string } | null)?.voice === "male" ? config.cartesiaVoiceMale : config.cartesiaVoiceFemale;
}

export type Deps = {
  config: Config; store: Store; phone: Phone; log: (...a: unknown[]) => void;
  /** Swappable website reader (tests). Defaults to the real one. */
  readSite?: (tradeId: string, url: string, items: string[]) => Promise<import("./site.ts").ReadResult>;
  /** Swappable email sender (tests). Defaults to Resend. */
  mailer?: import("./email.ts").Mailer;
};

type TwilioMsg =
  | { event: "connected" }
  | { event: "start"; start: { streamSid: string; callSid: string; customParameters?: Record<string, string> } }
  | { event: "media"; media: { payload: string; track?: string } }
  | { event: "mark"; mark: { name: string } }
  | { event: "stop" };

/**
 * Bridges an already-started Twilio stream to Grok for the given call.
 * `resumed` is true when the caller is coming back from the keypad payment step.
 */
export function bridge(twilio: WebSocket, streamSid: string, s: CallState, deps: Deps, opts: { resumed: boolean; onEnd: (reason: string) => void }) {
  const { config, log } = deps;
  const xai = new WebSocket(`${config.xaiRealtimeUrl}?model=${encodeURIComponent(config.xaiVoiceModel)}`, {
    headers: { Authorization: `Bearer ${config.xaiKey}` },
  });
  let ready = false;
  let pendingAfter: "hangup" | { payment: string } | null = null;
  let afterTimer: NodeJS.Timeout | null = null;
  let closed = false;
  let agentLine = "";
  let responding = false; // Grok is in the middle of a response
  // Callers must hear that this is an AI (EU AI Act). If they talk first or over the greeting,
  // the agent's next words are a short version of it.
  //   pending: greeting not started yet  playing: greeting on its way
  //   heard: greeting fully played  short: short version asked for
  let intro: "pending" | "playing" | "heard" | "short" = opts.resumed ? "heard" : "pending";
  let introTimer: NodeJS.Timeout | null = null;
  // Call limits and the fallback when Grok fails.
  let lastCaller = Date.now();
  let askedStillThere = false;
  let warnedLong = false;
  let fellBack = false;
  const limitMs = (s.mode === "reminder" ? config.maxReminderMinutes : isDemo(s.ctx) ? Math.min(DEMO_MAX_MINUTES, config.maxCallMinutes) : config.maxCallMinutes) * 60_000;
  const shortIntro = s.mode === "reminder"
    ? `Hi, this is ${s.ctx.business.name}'s AI receptionist, calling about your booking.`
    : `Hi, this is ${s.ctx.business.name}'s AI receptionist.`;
  const say = (text: string) => toXai({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text }] } });

  const toTwilio = (m: Record<string, unknown>) => twilio.readyState === WebSocket.OPEN && twilio.send(JSON.stringify({ ...m, streamSid }));

  // Cartesia voice (if this business uses one): Grok's words are spoken by Cartesia and Grok's own
  // audio is dropped. If Cartesia fails, the call carries on in Grok's voice.
  const cVoice = cartesiaVoiceFor(config, s.ctx);
  let speaker: Speaker | null = null;
  let spokeLine = false; // this reply's words have started going to Cartesia
  if (cVoice) {
    speaker = cartesiaSpeaker({
      url: config.cartesiaUrl, key: config.cartesiaKey, version: config.cartesiaVersion, model: config.cartesiaModel,
      voice: cVoice, language: "en", log: (...a) => log(s.callId, ...a),
      onAudio: (b64) => toTwilio({ event: "media", media: { payload: b64 } }),
      onFail: () => { speaker = null; },
    });
    log(s.callId, "voice: cartesia", cVoice);
  }
  /** Runs once the caller's audio for everything said so far has been sent. */
  const afterAudio = (fn: () => void) => (speaker ? speaker.whenQuiet(fn) : fn());
  const toXai = (m: Record<string, unknown>) => xai.readyState === WebSocket.OPEN && xai.send(JSON.stringify(m));

  /** Grok is down: inbound callers are sent to leave a voicemail; a reminder call just ends. */
  function aiDown(why: string) {
    if (fellBack || closed || s.paymentPending) return;
    fellBack = true;
    log(s.callId, "AI unavailable:", why);
    deps.store.queueNotification("ai_down", s.businessId, { reason: why, mode: s.mode }).catch(() => {});
    if (s.mode === "reminder") {
      deps.phone.hangup(s.callSid).catch((e) => log(s.callId, "hangup failed", e));
      return;
    }
    s.voicemail = true;
    const url = `${config.publicUrl}/twilio/voicemail?call=${s.callId}&t=${sign(config.secret, `vm:${s.callId}`)}`;
    deps.phone.redirect(s.callSid, url).catch((e) => log(s.callId, "voicemail redirect failed", e));
  }
  const readyTimer = setTimeout(() => { if (!ready) aiDown("not ready in time"); }, config.aiReadyTimeoutMs);
  readyTimer.unref();

  // Every 10 seconds: end calls that run too long, and lines where nobody is talking.
  const watchdog = setInterval(() => {
    if (closed || !ready || s.paymentPending || pendingAfter) return;
    const now = Date.now();
    const elapsed = now - s.startedAt;
    if (elapsed >= limitMs) {
      log(s.callId, "call limit reached, hanging up");
      deps.phone.hangup(s.callSid).catch((e) => log(s.callId, "hangup failed", e));
      return;
    }
    if (!warnedLong && elapsed >= limitMs - 60_000) {
      warnedLong = true;
      say("This call has gone on a long time. Politely wrap up within the next minute: confirm what you've noted, say goodbye and end the call.");
      if (!responding) toXai({ type: "response.create" });
      return;
    }
    if (responding) return;
    const quiet = now - lastCaller;
    if (quiet >= config.silenceHangupSec * 1000) {
      log(s.callId, "caller silent, hanging up");
      deps.phone.hangup(s.callSid).catch((e) => log(s.callId, "hangup failed", e));
    } else if (!askedStillThere && quiet >= 60_000) {
      askedStillThere = true;
      say("The caller has gone quiet for a minute. Ask if they're still there.");
      toXai({ type: "response.create" });
    }
  }, 10_000);
  watchdog.unref();

  const instructions = s.mode === "reminder" && s.reminderBooking
    ? reminderInstructions(s.ctx, s.reminderBooking)
    : isDemo(s.ctx) ? demoInstructions(s.ctx, s.callerNumber) : inboundInstructions(s.ctx, s.answering, s.callerNumber);

  function start() {
    let kickoff: string;
    if (opts.resumed) {
      const r = s.paymentResult;
      const recap = s.transcript.slice(-12).map((t) => `${t.who}: ${t.text}`).join("\n");
      kickoff = `The caller is back from the secure keypad payment. Result: ${r === "paid" ? "PAID, thank them and confirm (if they gave an email, tell them the receipt is on its way to it)" : r === "failed" ? "the card didn't go through; offer to try another card with take_payment or to pay on the day" : "payment was skipped; say that's fine, they can pay on the day"}. Then ask if there's anything else. Conversation so far:\n${recap}`;
    } else if (s.mode === "reminder") {
      kickoff = "The customer has answered. Start the reminder call now.";
    } else {
      kickoff = isDemo(s.ctx) ? demoGreeting(s.can.recorded) : greeting(s.ctx, s.can);
    }
    if (!opts.resumed) intro = "playing";
    say(kickoff);
    toXai({ type: "response.create" });
  }

  /** The person spoke before hearing the full greeting: the next reply opens with the short version. */
  function introCutShort() {
    if (intro === "heard" || intro === "short") return;
    const before = intro;
    intro = "short";
    if (introTimer) clearTimeout(introTimer);
    say(before === "pending"
      ? `The caller spoke first. Your first words must be exactly: "${shortIntro}" and then carry on as normal.`
      : `The caller started talking before hearing your greeting. Start your next reply with exactly: "${shortIntro}" and then ${s.mode === "reminder" ? "remind them of the booking and ask if they can still make it" : "answer what they said"}.`);
    // If the speech detector doesn't start a reply once they stop, start one.
    introTimer = setTimeout(() => { if (!responding && !closed) toXai({ type: "response.create" }); }, 3000);
    introTimer.unref();
  }

  // The agent asked to hang up or hand over: wait until Twilio has played its last words.
  function afterSpeech() {
    if (!pendingAfter) return;
    afterAudio(() => {
      if (!pendingAfter || closed) return;
      toTwilio({ event: "mark", mark: { name: "after" } });
      afterTimer = setTimeout(doAfter, 12_000); // in case the mark never comes back
      afterTimer.unref();
    });
  }
  async function doAfter() {
    if (afterTimer) clearTimeout(afterTimer);
    const what = pendingAfter;
    pendingAfter = null;
    if (!what) return;
    try {
      if (what === "hangup") await deps.phone.hangup(s.callSid);
      else await deps.phone.redirect(s.callSid, what.payment);
    } catch (e) {
      log(s.callId, "after-speech action failed", e);
      if (what !== "hangup") {
        s.paymentPending = false;
        toXai({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "The keypad payment couldn't be started. Apologise and say they can pay on the day." }] } });
        toXai({ type: "response.create" });
      }
    }
  }

  xai.on("message", async (raw) => {
    let m: any;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    switch (m.type) {
      case "conversation.created":
        toXai({
          type: "session.update",
          session: {
            instructions,
            voice: voiceFor(config, s.ctx),
            turn_detection: { type: "server_vad" },
            audio: {
              input: { format: { type: "audio/pcmu" }, transcription: { model: "grok-transcribe" } },
              output: { format: { type: "audio/pcmu" } },
            },
            tools: toolDefs(s),
          },
        });
        break;
      case "session.updated":
        if (!ready) {
          ready = true;
          start();
          // Helps the speech recogniser with this business's words (suit, not silk). Sent on its own:
          // if xAI ever rejects it, the call carries on with the instructions above.
          const terms = keyTerms(s.ctx);
          if (terms.length) {
            toXai({ type: "session.update", session: { audio: { input: { format: { type: "audio/pcmu" }, transcription: { model: "grok-transcribe", language_hint: "en", keyterms: terms } } } } });
          }
        }
        break;
      case "response.output_audio.delta":
      case "response.audio.delta":
        if (m.delta && !speaker) toTwilio({ event: "media", media: { payload: m.delta } });
        break;
      case "input_audio_buffer.speech_started":
        lastCaller = Date.now();
        askedStillThere = false;
        toTwilio({ event: "clear" }); // caller talks over the agent: stop playing
        speaker?.cancel();
        spokeLine = false;
        introCutShort();
        break;
      case "response.output_audio_transcript.delta":
        agentLine += m.delta ?? "";
        if (speaker && m.delta) { speaker.push(m.delta); spokeLine = true; }
        break;
      case "response.output_audio_transcript.done": {
        const text = (m.transcript ?? agentLine).trim();
        if (speaker) {
          if (!spokeLine && text) speaker.push(text);
          speaker.end();
        }
        spokeLine = false;
        agentLine = "";
        if (text) addLine(s, "Agent", text);
        break;
      }
      case "conversation.item.input_audio_transcription.completed":
        if (m.transcript?.trim()) { addLine(s, "Caller", m.transcript); lastCaller = Date.now(); }
        break;
      case "response.output_item.done":
        if (m.item?.type === "function_call") await onTool(m.item.name, m.item.call_id, m.item.arguments);
        break;
      case "response.created":
        responding = true;
        if (intro === "short" && introTimer) { clearTimeout(introTimer); introTimer = null; }
        break;
      case "response.done":
        responding = false;
        speaker?.end();
        spokeLine = false;
        // Twilio echoes this mark once the greeting has finished playing to the caller.
        if (intro === "playing") afterAudio(() => { if (intro === "playing") toTwilio({ event: "mark", mark: { name: "greeting" } }); });
        if (pendingAfter) afterSpeech();
        break;
      case "error":
        log(s.callId, "xai error", m.error?.message ?? m);
        break;
    }
  });

  async function onTool(name: string, callId: string, rawArgs: string) {
    let args: Record<string, any> = {};
    try { args = JSON.parse(rawArgs || "{}"); } catch { /* keep empty */ }
    let output: unknown;
    let after;
    try {
      ({ output, after } = await runTool(s, name, args, { store: deps.store, config }));
    } catch (e) {
      log(s.callId, `tool ${name} failed`, e);
      output = { error: "That didn't work. Take a message instead." };
    }
    log(s.callId, "tool", name, JSON.stringify(args).slice(0, 300));
    toXai({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: JSON.stringify(output) } });
    if (after?.hangup || after?.payment) {
      pendingAfter = after.hangup ? "hangup" : { payment: after.payment!.url };
      // The response may already have finished while the tool ran.
      if (!responding) afterSpeech();
      return;
    }
    toXai({ type: "response.create" });
  }

  xai.on("close", () => { if (!closed) { log(s.callId, "xai closed"); aiDown("connection closed"); } });
  xai.on("error", (e) => { log(s.callId, "xai socket error", e.message); aiDown("connection error"); });

  // Audio and marks from Twilio.
  const onTwilio = (raw: WebSocket.RawData) => {
    let m: TwilioMsg;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    if (m.event === "media" && ready && (m.media.track ?? "inbound") === "inbound") {
      toXai({ type: "input_audio_buffer.append", audio: m.media.payload });
    } else if (m.event === "mark" && m.mark.name === "after") {
      void doAfter();
    } else if (m.event === "mark" && m.mark.name === "greeting") {
      if (intro === "playing") intro = "heard";
    } else if (m.event === "stop") {
      finish("stop");
    }
  };
  twilio.on("message", onTwilio);
  twilio.on("close", () => finish("twilio closed"));

  function finish(reason: string) {
    if (closed) return;
    closed = true;
    if (afterTimer) clearTimeout(afterTimer);
    if (introTimer) clearTimeout(introTimer);
    clearTimeout(readyTimer);
    clearInterval(watchdog);
    twilio.off("message", onTwilio);
    speaker?.close();
    try { xai.close(); } catch { /* already closed */ }
    opts.onEnd(reason);
  }
  return { finish };
}
