// When a call ends: write a summary, save the call, bill it, and settle any reminder.
import type { Config } from "./config.ts";
import { type CallState, transcriptText } from "./state.ts";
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

export async function finishCall(s: CallState, deps: { store: Store; config: Config; log: (...a: unknown[]) => void }) {
  if (s.finished) return;
  s.finished = true;
  const { store, config, log } = deps;
  const callerSpoke = s.transcript.some((t) => t.who === "Caller");
  const sum = await summarise(s, config);
  const details: Record<string, string> = { ...(sum.details ?? {}), ...s.details };
  const outcome = s.outcome ?? (s.mode === "reminder" ? (s.reminderDone ? "answered" : "missed") : callerSpoke ? "answered" : "missed");
  try {
    await store.updateCall(s.callId, {
      duration_sec: Math.max(0, Math.round((Date.now() - s.startedAt) / 1000)),
      outcome,
      urgent: s.urgent,
      summary: (s.urgent && s.notes[0] ? `${s.notes[0]} ` : "") + sum.summary,
      caller_name: s.callerName ?? sum.caller_name ?? null,
      details,
      transcript: transcriptText(s) || null,
      language: sum.language ?? null,
    });
    const billed = await store.billCall(s.callId);
    log(s.callId, "call saved", outcome, "billed:", billed);
  } catch (e) {
    log(s.callId, "saving the call failed", e);
  }
  if (s.mode === "reminder" && s.reminderId && !s.reminderDone) {
    await settleUnansweredReminder(s.reminderId, s.ctx.business.id, store, callerSpoke ? "failed" : "no_answer", s.callId);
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
