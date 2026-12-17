// Speaks the agent's words with a Cartesia voice (e.g. the Irish "Siobhan") instead of Grok's own.
// Grok still listens, thinks and runs the tools; its words stream here as text and Cartesia turns
// them into 8 kHz μ-law, the same audio Twilio plays, so nothing needs converting.
import { randomUUID } from "node:crypto";
import WebSocket from "ws";

export type SpeakerOpts = {
  url: string; key: string; version: string; model: string; voice: string; language: string;
  log: (...a: unknown[]) => void;
  /** Base64 μ-law audio for the caller. */
  onAudio: (b64: string) => void;
  /** Cartesia stopped working: the call should go back to Grok's own voice. */
  onFail: (reason: string) => void;
};

export type Speaker = {
  /** More of the agent's words, as they're written. */
  push(text: string): void;
  /** The agent finished this reply. */
  end(): void;
  /** The caller talked over the agent: drop what's still being spoken. */
  cancel(): void;
  /** Runs `fn` once everything sent so far has been turned into audio (or at once if nothing is). */
  whenQuiet(fn: () => void): void;
  close(): void;
  readonly failed: boolean;
};

/** How words should sound. "ANSR" is said like the word "answer", never spelled out letter by
 *  letter, and the website reads as "answer my call". Only what's spoken changes; transcripts keep "ANSR". */
export function sayable(text: string): string {
  return text
    .replace(/\bansrmycall\b/gi, "answer my call")
    .replace(/\bA\.?\s?N\.?\s?S\.?\s?R\b/g, "Answer");
}

/** Where to cut a growing sentence so Cartesia can start speaking early but still sounds natural. */
export function cutPoint(buf: string): number {
  // After the last sentence or clause break that's followed by a space.
  let cut = -1;
  const re = /[.!?,;:]["')]?\s/g;
  for (let m; (m = re.exec(buf)); ) cut = m.index + m[0].length;
  if (cut > 0) return cut;
  // A long run with no punctuation: cut at the last space.
  if (buf.length > 90) {
    const sp = buf.lastIndexOf(" ");
    if (sp > 20) return sp + 1;
  }
  return -1;
}

export function cartesiaSpeaker(o: SpeakerOpts): Speaker {
  const ws = new WebSocket(`${o.url}?cartesia_version=${encodeURIComponent(o.version)}`, {
    headers: { "X-API-Key": o.key, "Cartesia-Version": o.version },
  });
  let failed = false;
  let closedByUs = false;
  let open = false;
  const waiting: string[] = []; // sent before the socket opened
  let ctx: string | null = null; // the reply being written now
  let buf = "";
  const live = new Set<string>(); // replies Cartesia hasn't finished speaking
  const cancelled = new Set<string>();
  let quiet: (() => void)[] = [];
  const openTimer = setTimeout(() => { if (!open) fail("couldn't connect within 5 seconds"); }, 5000);
  openTimer.unref();

  const send = (m: Record<string, unknown>) => {
    const s = JSON.stringify(m);
    if (open && ws.readyState === WebSocket.OPEN) ws.send(s);
    else waiting.push(s);
  };
  const isQuiet = () => failed || (!ctx && live.size === 0);
  const runQuiet = () => {
    if (!isQuiet()) return;
    const fns = quiet;
    quiet = [];
    for (const fn of fns) fn();
  };
  const generate = (id: string, transcript: string, more: boolean) => send({
    model_id: o.model, transcript: sayable(transcript), voice: { id: o.voice }, language: o.language,
    output_format: { container: "raw", encoding: "pcm_mulaw", sample_rate: 8000 },
    context_id: id, continue: more,
  });

  function fail(reason: string) {
    if (failed) return;
    failed = true;
    clearTimeout(openTimer);
    o.log("cartesia failed, back to Grok's voice:", reason);
    ctx = null; buf = ""; live.clear();
    try { ws.close(); } catch { /* already closed */ }
    o.onFail(reason);
    runQuiet();
  }

  ws.on("open", () => {
    open = true;
    clearTimeout(openTimer);
    for (const s of waiting.splice(0)) ws.send(s);
  });
  ws.on("message", (raw) => {
    let m: any;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    const id: string | undefined = m.context_id;
    if (m.type === "chunk") {
      if (id && !cancelled.has(id) && m.data) o.onAudio(m.data);
    } else if (m.type === "done") {
      if (id) { live.delete(id); cancelled.delete(id); }
      runQuiet();
    } else if (m.type === "error") {
      if (id && cancelled.has(id)) return; // errors about a reply we cancelled don't matter
      fail(`${m.title ?? "error"}: ${m.message ?? ""}`.trim());
    }
  });
  ws.on("error", (e) => fail(e.message));
  ws.on("close", () => { if (!closedByUs) fail("connection closed"); });

  return {
    get failed() { return failed; },
    push(text) {
      if (failed || !text) return;
      if (!ctx) { ctx = randomUUID(); live.add(ctx); }
      buf += text;
      const cut = cutPoint(buf);
      if (cut > 0) {
        generate(ctx, buf.slice(0, cut), true);
        buf = buf.slice(cut);
      }
    },
    end() {
      if (failed || !ctx) return;
      generate(ctx, buf, false);
      buf = "";
      ctx = null;
    },
    cancel() {
      if (failed) return;
      for (const id of live) { cancelled.add(id); send({ context_id: id, cancel: true }); }
      live.clear();
      ctx = null; buf = "";
      runQuiet();
    },
    whenQuiet(fn) {
      quiet.push(fn);
      runQuiet();
    },
    close() {
      closedByUs = true;
      clearTimeout(openTimer);
      try { ws.close(); } catch { /* already closed */ }
    },
  };
}
