// Cold outreach from ANSR's own Gmail (ronan.ansr@gmail.com), run by this server.
//
// 1. Drafts: every queued email in the outreach_emails table is put into the Gmail account's
//    Drafts folder (with the brochure attached), so it can be read, edited or deleted on a phone.
// 2. Sending: on weekdays, OUTREACH_PER_DAY emails go out between 09:30 and 16:45 Irish time, in
//    bursts of uneven size at random times, never the same pattern twice. Each send takes the
//    draft as it is now (edits kept), sends it through Gmail and removes the draft. Gmail puts a
//    copy in Sent as normal.
// 3. If the draft has gone: it's marked sent when it's already in Sent (sent by hand), otherwise
//    skipped (deleted on purpose).
//
// Gmail signs in with an app password (OUTREACH_GMAIL_APP_PASSWORD). Without one nothing runs.
import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ImapFlow } from "imapflow";
import MailComposer from "nodemailer/lib/mail-composer/index.js";
import nodemailer, { type Transporter } from "nodemailer";
import type { Config } from "./config.ts";
import { localToUtc, utcToLocal } from "./time.ts";

export type OutreachConfig = {
  user: string; password: string; fromName: string; perDay: number;
  /** Days with no sending, "YYYY-MM-DD..YYYY-MM-DD" ranges or single days, comma separated. */
  pause: string;
};

export function outreachConfig(): OutreachConfig | null {
  const password = (process.env.OUTREACH_GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "");
  if (!password || process.env.OUTREACH === "off") return null;
  return {
    user: process.env.OUTREACH_GMAIL_USER || "ronan.ansr@gmail.com",
    password,
    fromName: process.env.OUTREACH_FROM_NAME || "Ronan Buckley",
    perDay: Math.max(1, Math.min(150, Number(process.env.OUTREACH_PER_DAY || "40"))),
    pause: process.env.OUTREACH_PAUSE ?? "2026-12-23..2027-01-04,2027-02-01,2027-03-17,2027-03-29,2027-05-03,2027-06-07,2027-08-02,2027-10-25",
  };
}

type Row = { id: number; to_email: string; subject: string; body: string; status: string; drafted_at: string | null };
type Day = { day: string; slots: string[]; next_index: number };

const BROCHURE = new URL("../assets/ANSR-Brochure.pdf", import.meta.url);
const WINDOW_START = "09:30";
const WINDOW_END = "16:45";

// ---------- the day's random send times ----------

/** Splits n sends into bursts of 1-10 at random times inside [start, end] (ms). Pure, for tests. */
export function planSlots(n: number, start: number, end: number, rnd: () => number = Math.random): number[] {
  if (n <= 0) return [];
  const sizes: number[] = [];
  let left = n;
  while (left > 0) {
    const s = Math.min(left, 1 + Math.floor(rnd() * 10));
    sizes.push(s);
    left -= s;
  }
  const min = 60_000;
  // Each burst lasts 2-25 minutes; sends inside it are spread unevenly.
  const bursts = sizes.map((s) => ({ s, len: s === 1 ? 0 : (2 + rnd() * 23) * min }));
  const busy = bursts.reduce((a, b) => a + b.len, 0);
  const free = Math.max(0, end - start - busy);
  // Uneven gaps between bursts (and before the first), scaled to fill the window.
  const weights = bursts.map(() => 0.2 + rnd() * 1.8);
  const wsum = weights.reduce((a, b) => a + b, 0) + 0.3 + rnd(); // leave some room at the end
  const out: number[] = [];
  let t = start;
  bursts.forEach((b, i) => {
    t += (weights[i] / wsum) * free;
    const offs = Array.from({ length: b.s }, (_, k) => (k === 0 ? 0 : rnd() * b.len)).sort((x, y) => x - y);
    for (const o of offs) out.push(Math.round(t + o + rnd() * 40_000));
    t += b.len;
  });
  return out.map((x) => Math.min(x, end)).sort((a, b) => a - b);
}

export function isPaused(day: string, pause: string): boolean {
  for (const part of pause.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [a, b] = part.split("..");
    if (b ? day >= a && day <= b : day === a) return true;
  }
  return false;
}

function weekday(day: string): number {
  return new Date(`${day}T12:00:00Z`).getUTCDay(); // 0 Sunday .. 6 Saturday
}

// ---------- Gmail ----------

function imap(c: OutreachConfig) {
  return new ImapFlow({ host: "imap.gmail.com", port: 993, secure: true, auth: { user: c.user, pass: c.password }, logger: false });
}

async function withImap<T>(c: OutreachConfig, fn: (cl: ImapFlow, boxes: { drafts: string; sent: string }) => Promise<T>): Promise<T> {
  const cl = imap(c);
  await cl.connect();
  try {
    const list = await cl.list();
    const drafts = list.find((b) => b.specialUse === "\\Drafts")?.path ?? "[Gmail]/Drafts";
    const sent = list.find((b) => b.specialUse === "\\Sent")?.path ?? "[Gmail]/Sent Mail";
    return await fn(cl, { drafts, sent });
  } finally {
    await cl.logout().catch(() => null);
  }
}

export async function composeDraft(c: OutreachConfig, row: Pick<Row, "to_email" | "subject" | "body">, brochure: Buffer): Promise<Buffer> {
  const mail = new MailComposer({
    from: { name: c.fromName, address: c.user },
    to: row.to_email,
    subject: row.subject,
    text: row.body,
    attachments: [{ filename: "ANSR Brochure.pdf", content: brochure, contentType: "application/pdf" }],
  });
  return await mail.compile().build();
}

/** Every address in the draft's To, Cc and Bcc headers. */
export function recipients(raw: Buffer): string[] {
  const text = raw.toString("latin1");
  const split = text.search(/\r?\n\r?\n/);
  const head = split >= 0 ? text.slice(0, split) : text;
  const out = new Set<string>();
  for (const line of head.split(/\r?\n(?![ \t])/)) {
    if (!/^(to|cc|bcc):/i.test(line)) continue;
    for (const m of line.matchAll(/[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) out.add(m[0].toLowerCase());
  }
  return [...out];
}

/** Takes a draft's raw message and gets it ready to send now: fresh Date and Message-ID, no Bcc. */
export function readyToSend(raw: Buffer, user: string): Buffer {
  const text = raw.toString("latin1");
  const split = text.search(/\r?\n\r?\n/);
  const head = split >= 0 ? text.slice(0, split) : text;
  const rest = split >= 0 ? text.slice(split) : "";
  const lines = head.split(/\r?\n(?![ \t])/).filter((l) => !/^(date|message-id|bcc|x-gm-[\w-]+):/i.test(l));
  const domain = user.split("@")[1] || "gmail.com";
  const id = `<${Date.now().toString(36)}.${Math.random().toString(36).slice(2)}@${domain}>`;
  lines.unshift(`Date: ${new Date().toUTCString().replace("GMT", "+0000")}`, `Message-ID: ${id}`);
  return Buffer.from(lines.join("\r\n") + rest, "latin1");
}

// ---------- the loop ----------

export function startOutreachLoop(config: Config, log: (...a: unknown[]) => void) {
  const c = outreachConfig();
  if (!c) {
    log("outreach: off (no OUTREACH_GMAIL_APP_PASSWORD)");
    return null;
  }
  const db = createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } });
  const brochure = readFileSync(BROCHURE);
  const smtp = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: c.user, pass: c.password } });
  let busy = false;
  let stoppedUntil = 0; // after a Gmail limit or sign-in problem, wait before trying again

  const tick = async () => {
    if (busy || Date.now() < stoppedUntil) return;
    busy = true;
    try {
      await makeDrafts(db, c, brochure, log);
      await sendDue(db, c, smtp, log);
    } catch (e) {
      const msg = String((e as Error).message ?? e);
      log("outreach error:", msg);
      if (/auth|credentials|535|534|quota|limit|5\.4\.5|5\.7\.0/i.test(msg)) stoppedUntil = Date.now() + 60 * 60_000;
    } finally {
      busy = false;
    }
  };
  const first = setTimeout(tick, 30_000);
  const every = setInterval(tick, 30_000);
  log(`outreach: on, ${c.perDay} a weekday from ${c.user}`);
  return { stop: () => { clearTimeout(first); clearInterval(every); } };
}

/** Puts queued emails into Gmail Drafts, 40 at a time. Rows are claimed first so two servers can't both draft one. */
async function makeDrafts(db: SupabaseClient, c: OutreachConfig, brochure: Buffer, log: (...a: unknown[]) => void) {
  // Rows left half-done by a restart go back in line. Sending ones are safe to retry: the Sent check stops repeats.
  const stale = new Date(Date.now() - 15 * 60_000).toISOString();
  await db.from("outreach_emails").update({ status: "queued" }).eq("status", "drafting").lt("updated_at", stale);
  await db.from("outreach_emails").update({ status: "drafted" }).eq("status", "sending").lt("updated_at", stale);
  const { data: queued } = await db.from("outreach_emails").select("id").eq("status", "queued").order("seq").limit(40);
  if (!queued?.length) return;
  await withImap(c, async (cl, boxes) => {
    for (const q of queued) {
      const { data: claimed } = await db.from("outreach_emails").update({ status: "drafting" })
        .eq("id", q.id).eq("status", "queued").select("id,to_email,subject,body,drafted_at").maybeSingle();
      if (!claimed) continue;
      try {
        // Already emailed from this account (by hand, from a draft or not): never draft it again.
        if (await inSent(cl, boxes.sent, claimed.to_email, null)) {
          await deleteDrafts(cl, boxes.drafts, claimed.to_email);
          await db.from("outreach_emails").update({ status: "sent_by_hand", sent_by: "hand", sent_at: new Date().toISOString() }).eq("id", q.id);
          continue;
        }
        // A refreshed email replaces its old draft.
        if (claimed.drafted_at) await deleteDrafts(cl, boxes.drafts, claimed.to_email);
        const raw = await composeDraft(c, claimed as Row, brochure);
        await cl.append(boxes.drafts, raw, ["\\Draft", "\\Seen"]);
        await db.from("outreach_emails").update({ status: "drafted", drafted_at: new Date().toISOString() }).eq("id", q.id);
      } catch (e) {
        await db.from("outreach_emails").update({ status: "queued" }).eq("id", q.id);
        throw e;
      }
    }
  });
  log(`outreach: ${queued.length} drafts added`);
}

async function inSent(cl: ImapFlow, sent: string, to: string, draftedAt: string | null): Promise<boolean> {
  const lock = await cl.getMailboxLock(sent);
  try {
    const since = draftedAt ? new Date(new Date(draftedAt).getTime() - 86_400_000) : undefined;
    const found = (await cl.search(since ? { to, since } : { to }, { uid: true })) || [];
    return found.length > 0;
  } finally {
    lock.release();
  }
}

async function deleteDrafts(cl: ImapFlow, drafts: string, to: string) {
  const lock = await cl.getMailboxLock(drafts);
  try {
    const uids = (await cl.search({ to }, { uid: true })) || [];
    if (uids.length) await cl.messageDelete(uids.join(","), { uid: true });
  } finally {
    lock.release();
  }
}

async function today(db: SupabaseClient, c: OutreachConfig): Promise<Day | null> {
  const now = new Date();
  const day = utcToLocal(now).slice(0, 10);
  const wd = weekday(day);
  if (wd === 0 || wd === 6 || isPaused(day, c.pause)) return null;
  const start = localToUtc(`${day}T${WINDOW_START}`).getTime();
  const end = localToUtc(`${day}T${WINDOW_END}`).getTime();
  if (now.getTime() < start - 5 * 60_000) return null;
  const { data: existing } = await db.from("outreach_days").select("day,slots,next_index").eq("day", day).maybeSingle();
  if (existing) return existing as Day;
  // A new day: plan it (from now if the server started late).
  const slots = planSlots(c.perDay, Math.max(start, now.getTime() + 60_000), end).map((t) => new Date(t).toISOString());
  const { data: made } = await db.from("outreach_days").upsert({ day, slots, next_index: 0 }, { onConflict: "day", ignoreDuplicates: true })
    .select("day,slots,next_index").maybeSingle();
  if (made) return made as Day;
  const { data: again } = await db.from("outreach_days").select("day,slots,next_index").eq("day", day).maybeSingle();
  return (again as Day) ?? null;
}

async function sendDue(db: SupabaseClient, c: OutreachConfig, smtp: Transporter, log: (...a: unknown[]) => void) {
  const d = await today(db, c);
  if (!d || d.next_index >= d.slots.length) return;
  if (Date.now() < new Date(d.slots[d.next_index]).getTime()) return;
  // Claim this slot (only one server sends it).
  const { data: took } = await db.from("outreach_days").update({ next_index: d.next_index + 1 })
    .eq("day", d.day).eq("next_index", d.next_index).select("day").maybeSingle();
  if (!took) return;

  // Next email whose draft is ready. Drafts deleted or sent by hand are settled and passed over.
  for (let tries = 0; tries < 10; tries++) {
    const { data: next } = await db.from("outreach_emails").select("id,to_email,drafted_at").eq("status", "drafted").order("seq").limit(1).maybeSingle();
    if (!next) return;
    const { data: claimed } = await db.from("outreach_emails").update({ status: "sending" })
      .eq("id", next.id).eq("status", "drafted").select("id").maybeSingle();
    if (!claimed) continue;
    const outcome = await sendOne(c, smtp, next.to_email, next.drafted_at).catch(async (e) => {
      await db.from("outreach_emails").update({ status: "drafted" }).eq("id", next.id);
      throw e;
    });
    await db.from("outreach_emails").update({
      status: outcome, sent_at: outcome === "skipped" ? null : new Date().toISOString(),
      sent_by: outcome === "sent" ? "server" : outcome === "sent_by_hand" ? "hand" : null,
    }).eq("id", next.id);
    log(`outreach: ${next.to_email} ${outcome}`);
    if (outcome === "sent") return; // one send per slot
  }
}

async function sendOne(c: OutreachConfig, smtp: Transporter, to: string, draftedAt: string | null): Promise<"sent" | "sent_by_hand" | "skipped"> {
  return await withImap(c, async (cl, boxes) => {
    const lock = await cl.getMailboxLock(boxes.drafts);
    let uid: number | undefined;
    let raw: Buffer | undefined;
    try {
      const uids = (await cl.search({ to }, { uid: true })) || [];
      uid = uids.length ? Math.max(...uids) : undefined;
      if (uid) {
        const msg = await cl.fetchOne(String(uid), { source: true }, { uid: true });
        raw = msg ? msg.source : undefined;
      }
    } finally {
      lock.release();
    }
    if (!uid || !raw) {
      // Draft gone: sent by hand (it's in Sent) or deleted on purpose.
      return (await inSent(cl, boxes.sent, to, draftedAt)) ? "sent_by_hand" : "skipped";
    }
    // Emailed by hand in the meantime (a separate email, not this draft): don't send a second one.
    if (await inSent(cl, boxes.sent, to, null)) {
      await deleteDrafts(cl, boxes.drafts, to);
      return "sent_by_hand";
    }
    const rcpt = recipients(raw);
    await smtp.sendMail({ envelope: { from: c.user, to: rcpt.length ? rcpt : [to] }, raw: readyToSend(raw, c.user) });
    const del = await cl.getMailboxLock(boxes.drafts);
    try {
      await cl.messageDelete(String(uid), { uid: true });
    } finally {
      del.release();
    }
    return "sent";
  });
}
