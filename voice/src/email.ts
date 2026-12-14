// Emails after a call, sent through Resend (resend.com): a summary to the business after every
// call (URGENT in the subject when flagged), and a booking confirmation to the caller when they
// asked for one. No RESEND_API_KEY: nothing is sent and calls carry on as normal.
import type { Config } from "./config.ts";
import type { CallState } from "./state.ts";
import { spoken } from "./time.ts";

export type Mail = { to: string[]; subject: string; html: string; text: string; replyTo?: string; fromName?: string };
export type Mailer = (m: Mail) => Promise<void>;

export function resendMailer(config: Pick<Config, "resendKey" | "emailFrom">): Mailer | null {
  if (!config.resendKey) return null;
  return async (m) => {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${m.fromName ?? "ANSR"} <${config.emailFrom}>`,
        to: m.to, subject: m.subject, html: m.html, text: m.text,
        ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const APP = "https://ansrmycall.com/app/calls";

const OUTCOME: Record<string, string> = {
  booked: "Booked", order: "Order taken", urgent: "Urgent", message: "Message", quote: "Quote request",
  answered: "Answered", declined: "Sales call declined", missed: "Missed",
};

function layout(title: string, rows: [string, string][], intro: string, button?: [string, string]) {
  const table = rows.map(([k, v]) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#71717a;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#18181b">${esc(v)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Inter,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:#0a0a0b;color:#d4ff3f;font-weight:700;font-size:18px;padding:14px 20px;border-radius:12px 12px 0 0">ANSR</div>
<div style="background:#fff;padding:22px 20px;border-radius:0 0 12px 12px">
<h1 style="margin:0 0 10px;font-size:20px;color:#0a0a0b">${esc(title)}</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#27272a">${esc(intro)}</p>
${rows.length ? `<table style="border-collapse:collapse;font-size:14px;margin-bottom:18px">${table}</table>` : ""}
${button ? `<a href="${button[1]}" style="display:inline-block;background:#d4ff3f;color:#0a0a0b;font-weight:600;text-decoration:none;padding:11px 18px;border-radius:999px">${esc(button[0])}</a>` : ""}
</div>
<p style="font-size:12px;color:#a1a1aa;text-align:center;margin-top:14px">Sent by ANSR, your AI receptionist · ansrmycall.com</p>
</div></body></html>`;
}

const plain = (title: string, intro: string, rows: [string, string][], link?: string) =>
  [title, "", intro, "", ...rows.map(([k, v]) => `${k}: ${v}`), ...(link ? ["", link] : [])].join("\n");

/** Whether the business should get an email for this call. */
export function wantsBusinessEmail(s: CallState, outcome: string) {
  if (s.mode === "reminder") {
    // Only when the customer cancelled or moved the booking, or it was flagged.
    return s.urgent || s.notes.some((n) => /^Reminder call: (cancelled|rescheduled)/.test(n));
  }
  return true;
}

/** The call summary for the business. */
export function businessEmail(s: CallState, saved: { summary: string; outcome: string; callerName: string | null; details: Record<string, string> }): Omit<Mail, "to"> {
  const who = saved.callerName || s.callerNumber || "Unknown caller";
  const label = OUTCOME[saved.outcome] ?? "Call";
  const subject = s.urgent ? `URGENT: ${who} needs you now` : s.mode === "reminder" ? `Reminder call: ${who}` : `${label}: ${who}`;
  const rows: [string, string][] = [
    ["Caller", who],
    ...(s.callerNumber ? [["Number", s.callerNumber] as [string, string]] : []),
    ["Outcome", s.urgent ? "Urgent, ring them back now" : label],
    ...Object.entries(saved.details).slice(0, 10),
  ];
  const title = s.urgent ? "Urgent call: ring them back now" : s.mode === "reminder" ? "Reminder call result" : "New call";
  return {
    subject,
    html: layout(title, rows, saved.summary, ["Open in ANSR", APP]),
    text: plain(title, saved.summary, rows, APP),
  };
}

/** The booking confirmation for the caller. */
export function callerConfirmation(s: CallState, booking: { service: string; start: Date; pending: boolean }): Omit<Mail, "to"> {
  const biz = s.ctx.business.name;
  const when = spoken(booking.start);
  const intro = booking.pending
    ? `Thanks for calling ${biz}. We've got your booking request and the team will confirm the time shortly.`
    : `Thanks for calling ${biz}. You're booked in.`;
  const rows: [string, string][] = [["What", booking.service], ["When", when], ["With", biz]];
  const title = booking.pending ? "Booking request received" : "Booking confirmed";
  return {
    fromName: biz.replace(/[<>"]/g, "").slice(0, 60),
    subject: `${title}: ${booking.service}, ${when}`,
    html: layout(title, rows, intro + " To change it, just ring us back."),
    text: plain(title, intro + " To change it, just ring us back.", rows),
  };
}
