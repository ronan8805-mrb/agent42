// What we know about one live call. Kept in memory while the call runs, including across
// the short hand-over to the keypad payment step, then written to the `calls` row.
import type { Abilities } from "./prompt.ts";
import type { Answering, Context } from "./store.ts";

export type Mode = "inbound" | "reminder";
export type Outcome = "booked" | "order" | "urgent" | "message" | "quote" | "answered" | "declined" | "missed";

export type CallState = {
  callId: string;
  callSid: string;
  mode: Mode;
  businessId: string;
  ctx: Context;
  can: Abilities;
  answering: Answering;
  callerNumber: string | null;
  callerName: string | null;
  startedAt: number;
  outcome: Outcome | null;
  urgent: boolean;
  details: Record<string, string>;
  notes: string[];
  transcript: { who: "Caller" | "Agent"; text: string }[];
  reminderId: string | null;
  reminderBooking: { id: string; customer_name: string; service: string | null; starts_at: string; notes?: string } | null;
  reminderDone: boolean;
  /** Set while the caller is on the keypad payment step; the call is not finished. */
  paymentPending: boolean;
  paymentResult: string | null;
  finished: boolean;
  /** The caller's email, if they asked for a booking confirmation (spelled back and confirmed). */
  callerEmail?: string | null;
  /** The last booking made on this call, for the confirmation email. */
  booked?: { id?: string; service: string; start: string; pending: boolean } | null;
  /** Grok failed, so the caller was sent to leave a voicemail. */
  voicemail?: boolean;
  /** A reminder call reached an answering machine. */
  machine?: boolean;
};

/** Adds a transcript line. The speech recogniser can send the same sentence again as it grows
 *  ("Hey, can I" then "Hey, can I order some clothes"), so a longer version replaces the shorter one. */
export function addLine(s: Pick<CallState, "transcript">, who: "Caller" | "Agent", text: string) {
  const t = text.trim();
  if (!t) return;
  const last = s.transcript[s.transcript.length - 1];
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  if (last && last.who === who && (norm(t).startsWith(norm(last.text)) || norm(t) === norm(last.text))) {
    last.text = t;
    return;
  }
  s.transcript.push({ who, text: t });
}

const live = new Map<string, CallState>();
export const calls = {
  get: (id: string) => live.get(id),
  set: (s: CallState) => void live.set(s.callId, s),
  drop: (id: string) => void live.delete(id),
  size: () => live.size,
};

/** Outcome ranking: a call that did several things is saved as the most important one. */
const RANK: Outcome[] = ["urgent", "booked", "order", "quote", "message", "declined", "answered", "missed"];
export function setOutcome(s: CallState, o: Outcome) {
  if (!s.outcome || RANK.indexOf(o) < RANK.indexOf(s.outcome)) s.outcome = o;
}

export function transcriptText(s: CallState) {
  return s.transcript.map((t) => `${t.who}: ${t.text}`).join("\n");
}
