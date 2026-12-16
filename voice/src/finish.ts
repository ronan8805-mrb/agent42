// When a call ends: write a summary, save the call, bill it, and settle any reminder.
import { isDemo } from "./demo.ts";
import type { Config } from "./config.ts";
import { type Mailer, businessEmail, callerConfirmation, resendMailer, wantsBusinessEmail } from "./email.ts";
import { type CallState, transcriptText } from "./state.ts";
import { type Push, type Pusher, defaultPusher, pushToAll } from "./notify.ts";
import type { Store } from "./store.ts";

type Summary = { summary: string; caller_name?: string | null; details?: Record<string, string>; language?: string | null };

/** A short dashboard summary, written by Grok's text model from the transcript. Falls back to the notes. */
export async function summarise(s: CallState, config: Config): Promise<Summary> {
  const fallback: Summary = {
    summary: s.notes.length ? s.notes.join(" ") : s.transcript.length ? "Caller spoke with ANSR; no message left." : "Caller hung up before speaking.",
  };
  const text = transcriptText(s);
  if (!text.trim()) return fallback;
  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.xaiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.xaiTextModel,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You summarise phone calls for a small business owner's dashboard. Reply with JSON only: " +
              '{"summary": one or two plain sentences saying who called, what they wanted and what was agreed, ' +
              '"caller_name": the caller\'s name or null, "details": up to 6 short label→value facts worth keeping (reg, address, service, budget...) or {}, ' +
              '"language": the caller\'s language as an ISO code}. Use only what is in the transcript.',
          },
          { role: "user", content: `Notes from the call: ${s.notes.join(" ") || "none"}\n\nTranscript:\n${text.slice(-12000)}` },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return fallback;
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = JSON.parse(j.choices?.[0]?.message?.content ?? "{}") as Summary;
    if (!parsed.summary) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

/** The call's own details first, then the summary's, keeping one of each label whatever its
 *  case or spacing ("Reg" and "reg", "Symptoms" and "symptoms"). */
export function mergeDetails(first: Record<string, string>, then: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const seen = new Set<string>();
  for (const src of [first, then]) {
    for (const [k, v] of Object.entries(src)) {
      const key = k.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (v == null || !String(v).trim() || seen.has(key)) continue;
      seen.add(key);
      out[k] = String(v);
    }
  }
  return out;
}

export async function finishCall(s: CallState, deps: { store: Store; config: Config; log: (...a: unknown[]) => void; mail?: Mailer | null; push?: Pusher | null }) {
  if (s.finished) return;
  s.finished = true;
  const { store, config, log } = deps;
  const callerSpoke = s.transcript.some((t) => t.who === "Caller");
  const demo = s.mode === "inbound" && isDemo(s.ctx);
  const sum: Summary = s.voicemail
    ? { summary: "ANSR's receptionist was unavailable, so the caller was asked to leave a voicemail. If they did, it appears here." }
    : await summarise(s, config);
  const details = mergeDetails(s.details, sum.details ?? {});
  const outcome = s.outcome ?? (s.mode === "reminder" ? (s.reminderDone ? "answered" : "missed") : callerSpoke ? "answered" : "missed");
  const summary = (s.urgent && s.notes[0] ? `${s.notes[0]} ` : "") + sum.summary;
  const callerName = s.callerName ?? sum.caller_name ?? null;
  try {
    await store.updateCall(s.callId, {
      duration_sec: Math.max(0, Math.round((Date.now() - s.startedAt) / 1000)),
      outcome,
      urgent: s.urgent,
      summary,
      caller_name: callerName,
      details,
      transcript: transcriptText(s) || null,
      live_transcript: null,
      language: sum.language ?? null,
    });
    // ANSR's own demo line is never billed.
    const billed = demo ? "not billed (demo line)" : await store.billCall(s.callId);
    log(s.callId, "call saved", outcome, "billed:", billed);
  } catch (e) {
    log(s.callId, "saving the call failed", e);
  }
  if (s.booked?.id) await copyDetailsToBooking(s.booked.id, details, store, (...a) => log(s.callId, ...a));
  // Every demo-line call is a lead: tell ANSR staff who rang and what they wanted.
  if (demo && callerSpoke) {
    await store.queueNotification("demo_call", s.businessId, { caller: callerName, number: s.callerNumber, summary, details, minutes: Math.round((Date.now() - s.startedAt) / 60_000) })
      .catch((e) => log(s.callId, "demo lead", (e as Error).message));
  }
  // The business's first real call: one "here's what ANSR did" email (a trial's best moment to pick a plan).
  if (!demo && s.mode === "inbound" && callerSpoke && !s.voicemail) {
    try {
      const first = await store.claimFirstCall(s.businessId);
      if (first) {
        await store.queueNotification("first_call", s.businessId, {
          summary, outcome, caller: callerName, booked_for: s.booked?.start ?? null, plan: first.plan, trial_ends_at: first.trialEndsAt,
        });
      }
    } catch (e) {
      log(s.callId, "first call email", (e as Error).message);
    }
  }
  // A voicemail is emailed when its recording arrives, not now.
  if (!s.voicemail) {
    await sendCallEmails(s, { summary, outcome, callerName, details }, { ...deps, mail: deps.mail === undefined ? resendMailer(config) : deps.mail });
    await sendCallPush(s, { summary, outcome, callerName }, deps);
  }
  if (s.mode === "reminder" && s.reminderId && !s.reminderDone) {
    await settleUnansweredReminder(s.reminderId, s.ctx.business.id, store, callerSpoke ? "failed" : "no_answer", s.callId);
  }
}

// Labels that describe the call or the booking itself, not the job: never copied onto the booking.
const SKIP = new Set(["booking", "booking id", "appointment", "price", "call back on", "callback number", "service"]);

/** Anything the caller mentioned on the call (faults, symptoms, requests) is copied onto the booking
 *  made on that call, so the owner sees it with the appointment. Labels already on the booking win;
 *  the same label in a different case ("Reg"/"reg") is kept once. Never throws. */
export async function copyDetailsToBooking(bookingId: string, details: Record<string, string>, store: Store, log: (...a: unknown[]) => void) {
  try {
    const b = await store.booking(bookingId);
    if (!b) return;
    const have = { ...((b.details as Record<string, string> | null) ?? {}) };
    const seen = new Set(Object.keys(have).map((k) => k.toLowerCase().replace(/[^a-z]/g, "")));
    let added = 0;
    for (const [k, v] of Object.entries(details)) {
      const key = k.toLowerCase().replace(/[^a-z]/g, "");
      if (!v || SKIP.has(k.toLowerCase()) || seen.has(key)) continue;
      have[k.slice(0, 40)] = String(v).slice(0, 200);
      seen.add(key);
      added++;
    }
    if (added) {
      await store.updateBooking(b.id, { details: have });
      log("booking details added", added);
    }
  } catch (e) {
    log("copying details to the booking failed", (e as Error).message);
  }
}

/** One retry an hour later; after that the reminder stays as not answered. */
export async function settleUnansweredReminder(reminderId: string, _businessId: string, store: Store, status: "no_answer" | "failed", callId: string | null, attempts?: number) {
  if (attempts !== undefined && attempts < 2) {
    await store.updateReminder(reminderId, { status: "queued", due_at: new Date(Date.now() + 3600_000).toISOString(), outcome_note: "No answer, trying again in an hour", call_id: callId });
  } else {
    await store.updateReminder(reminderId, { status, outcome_note: status === "no_answer" ? "No answer" : "Call ended without an answer", call_id: callId });
  }
}

/** The business's call summary, and the caller's booking confirmation if they asked for one. Never throws. */
export async function sendCallEmails(
  s: CallState,
  saved: { summary: string; outcome: string; callerName: string | null; details: Record<string, string> },
  deps: { store: Store; log: (...a: unknown[]) => void; mail: Mailer | null },
) {
  const { store, log, mail } = deps;
  if (!mail) return;
  let owners: string[] = [];
  try { owners = await store.ownerEmails(s.businessId); } catch (e) { log(s.callId, "owner emails", (e as Error).message); }
  if (owners.length && wantsBusinessEmail(s, saved.outcome)) {
    try { await mail({ to: owners, ...businessEmail(s, saved) }); log(s.callId, "call email sent"); }
    catch (e) { log(s.callId, "call email failed", (e as Error).message); }
  }
  if (s.callerEmail && s.booked) {
    try {
      await mail({ to: [s.callerEmail], replyTo: owners[0], ...callerConfirmation(s, { service: s.booked.service, start: new Date(s.booked.start), pending: s.booked.pending }) });
      log(s.callId, "booking confirmation sent");
    } catch (e) { log(s.callId, "booking confirmation failed", (e as Error).message); }
  }
}

const prettyNumber = (e164: string | null) => {
  if (!e164) return "";
  const d = e164.replace(/^\+353/, "0");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
};

/** The phone alert for a finished call, or null when there's nothing to act on (a hang-up). */
export function callPush(s: CallState, saved: { summary: string; outcome: string; callerName: string | null }): Push | null {
  const callerSpoke = s.transcript.some((t) => t.who === "Caller");
  if (s.mode === "reminder" ? !wantsBusinessEmail(s, saved.outcome) : !callerSpoke) return null;
  const who = saved.callerName || prettyNumber(s.callerNumber) || "Unknown caller";
  const body = saved.summary.length > 160 ? saved.summary.slice(0, 157) + "…" : saved.summary;
  const title = s.mode === "reminder" ? `🔔 Reminder call: ${who}`
    : s.urgent || saved.outcome === "urgent" ? `🚨 Urgent: ${who} needs you now`
    : saved.outcome === "booked" ? `📅 New booking: ${who}`
    : saved.outcome === "order" ? `🛒 New order: ${who}`
    : saved.outcome === "quote" ? `💬 Quote request: ${who}`
    : saved.outcome === "message" ? `📝 New message: ${who}`
    : `📞 Call answered: ${who}`;
  return { title, body, url: "/app/calls", tag: `call-${s.callId}` };
}

/** Buzzes the phones of the business's own people. Never throws. */
export async function sendCallPush(
  s: CallState,
  saved: { summary: string; outcome: string; callerName: string | null },
  deps: { store: Store; log: (...a: unknown[]) => void; push?: Pusher | null },
) {
  try {
    const p = callPush(s, saved);
    if (!p) return;
    const push = deps.push === undefined ? await defaultPusher(deps.store) : deps.push;
    if (!push) return;
    const subs = await deps.store.memberPushSubs(s.businessId);
    if (subs.length) await pushToAll(subs, p, push, deps.store, deps.log);
  } catch (e) {
    deps.log(s.callId, "call alert failed", (e as Error).message);
  }
}
