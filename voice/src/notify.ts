// ANSR staff alerts: new trials, paid plans, cancellations and number problems, by email and as
// phone alerts (web push), plus "your number is ready" to the business owner. The database
// queues them in admin_notifications; this loop sends them every 30 seconds.
import webpush from "web-push";
import type { Config } from "./config.ts";
import { type Mailer, resendMailer } from "./email.ts";
import TRADES from "./shared/trades.json" with { type: "json" };
import type { Store } from "./store.ts";

export type Notification = { id: string; kind: string; business_id: string | null; details: Record<string, any>; created_at: string; attempts: number };
export type Brief = {
  name: string; trade: string; plan: string; ownerName: string | null; ownerEmail: string | null; ownerMobile: string | null; number: string | null;
};
export type Push = { title: string; body: string; url: string; tag?: string };
export type Alert = { push: Push; email?: { subject: string; text: string }; owner?: { subject: string; text: string } };

const PRICE: Record<string, string> = { starter: "€99", pro: "€149", elite: "€249" };
const PLAN: Record<string, string> = { trial: "Trial", starter: "Starter", pro: "Pro", elite: "Elite" };
const tradeLabel = (id: string) => (TRADES as { id: string; l: string }[]).find((t) => t.id === id)?.l ?? id;
const pretty = (e164: string | null) => {
  if (!e164) return "";
  const d = e164.replace(/^\+353/, "0");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
};

/** What to say for each event. */
export function alertFor(n: Notification, b: Brief | null): Alert | null {
  const biz = b?.name ?? "A business";
  const who = [b?.ownerName, b?.ownerMobile, b?.ownerEmail].filter(Boolean).join(" · ");
  const lines = (...l: (string | false | null | undefined)[]) => l.filter(Boolean).join("\n");
  switch (n.kind) {
    case "trial_started":
    case "signup": {
      const title = `🆕 New ${n.kind === "trial_started" ? "trial" : "sign-up"}: ${biz}`;
      const body = [b ? tradeLabel(b.trade) : "", who].filter(Boolean).join(" · ");
      return {
        push: { title, body, url: "/admin", tag: `biz-${n.business_id}` },
        email: { subject: title, text: lines(title, "", b && `Trade: ${tradeLabel(b.trade)}`, b?.ownerName && `Name: ${b.ownerName}`, b?.ownerMobile && `Mobile: ${b.ownerMobile}`, b?.ownerEmail && `Email: ${b.ownerEmail}`, n.details.chosen_plan && `Interested in: ${PLAN[n.details.chosen_plan] ?? n.details.chosen_plan}`, "", "Their number is being set up automatically.", "https://ansrmycall.com/admin") },
      };
    }
    case "plan_paid": {
      const plan = PLAN[n.details.to] ?? n.details.to;
      const title = `💶 ${biz} paid for ${plan}`;
      const body = `${PRICE[n.details.to] ?? ""}/month${who ? ` · ${who}` : ""}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "https://ansrmycall.com/admin") } };
    }
    case "plan_changed": {
      const title = `🔁 ${biz} changed plan`;
      const body = `${PLAN[n.details.from] ?? n.details.from} → ${PLAN[n.details.to] ?? n.details.to}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "https://ansrmycall.com/admin") } };
    }
    case "cancelled": {
      const title = `❌ ${biz} cancelled`;
      const body = `Was on ${PLAN[n.details.plan] ?? n.details.plan ?? "a plan"}${who ? ` · ${who}` : ""}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "https://ansrmycall.com/admin") } };
    }
    case "number_failed": {
      const title = `⚠️ Number problem: ${biz}`;
      const body = `${n.details.error ?? "Couldn't get a number"}${n.details.attempts >= 5 ? " · gave up after 5 tries, attach one by hand" : " · trying again in 5 minutes"}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "", "Admin → Twilio numbers to attach one by hand.", "https://ansrmycall.com/admin") } };
    }
    case "trial_held": {
      const title = `🛑 Trial held: ${biz}`;
      const body = `${n.details.reason ?? "Possible repeat free trial"}. No number bought.${who ? ` · ${who}` : ""}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "", "If it's genuine, press Buy & attach under Waiting for a number.", "https://ansrmycall.com/admin") } };
    }
    case "number_ready": {
      const num = pretty(n.details.e164 ?? b?.number ?? null);
      if (!num) return null;
      const dial = num.replace(/\s/g, "");
      return {
        push: { title: `📞 Number ready: ${biz}`, body: num, url: "/admin" },
        owner: {
          subject: `Your ANSR number is ready: ${num}`,
          text: lines(
            `Hi${b?.ownerName ? ` ${b.ownerName.split(" ")[0]}` : ""},`, "",
            `Your ANSR receptionist for ${biz} is ready on ${num}.`, "",
            "Send your calls to it from your own phone (dial on the phone you want to forward):",
            `• When you don't answer: **61*${dial}#`, `• When you're busy: **67*${dial}#`, `• All calls: **21*${dial}#`, "",
            "Or in your phone's settings: Call forwarding → enter the number above.", "",
            "Ring it yourself to hear how it answers. Set up your prices and answers at https://ansrmycall.com/app/setup", "",
            "ANSR",
          ),
        },
      };
    }
    case "suspended":
    case "suspension_warning":
    case "number_released": {
      const num = pretty(n.details.e164 ?? b?.number ?? null);
      const hi = `Hi${b?.ownerName ? ` ${b.ownerName.split(" ")[0]}` : ""},`;
      const topUp = "Top up here: https://ansrmycall.com/app/billing";
      if (n.kind === "suspended") {
        const title = `⛔ ${biz} suspended: out of credit`;
        return {
          push: { title, body: `Number released in 72 hours unless they top up${who ? ` · ${who}` : ""}`, url: "/admin" },
          owner: {
            subject: `ANSR has stopped answering for ${biz}`,
            text: lines(hi, "",
              `Your included minutes are used up and your credit has run out, so ANSR is suspended. It isn't answering your calls or taking messages.`, "",
              topUp, "It switches back on the moment you top up.", "",
              `If you don't top up within 72 hours, your number${num ? ` ${num}` : ""} will be released and may go to another business.`, "",
              "Switch on auto top-up on the same page so this doesn't happen again.", "", "ANSR"),
          },
        };
      }
      if (n.kind === "suspension_warning") {
        return {
          push: { title: `⏳ ${biz}: 24 hours until their number is released`, body: who || "Still suspended, no top-up", url: "/admin" },
          owner: {
            subject: `24 hours left to keep your ANSR number${num ? ` ${num}` : ""}`,
            text: lines(hi, "",
              `ANSR is still suspended for ${biz} because your credit has run out, so your calls aren't being answered.`, "",
              `In 24 hours your number${num ? ` ${num}` : ""} will be released and may go to another business.`, "",
              topUp, "", "ANSR"),
          },
        };
      }
      return {
        push: { title: `📴 Number released: ${biz}`, body: `${num || "Their number"} · 72 hours suspended`, url: "/admin" },
        owner: {
          subject: `Your ANSR number${num ? ` ${num}` : ""} has been released`,
          text: lines(hi, "",
            `ANSR was suspended for 72 hours with no top-up, so your number${num ? ` ${num}` : ""} has been released. If your calls still forward to it, turn that forwarding off on your phone (dial ##002#).`, "",
            `To start again, top up: https://ansrmycall.com/app/billing`, "We'll give you a number straight away. If your old one is still free, you'll get it back.", "", "ANSR"),
        },
      };
    }
    default:
      return null;
  }
}

/** Sends everything queued. Never throws. */
export async function sendNotifications(deps: {
  store: Store; config: Config; log: (...a: unknown[]) => void; mail?: Mailer | null;
  push?: ((sub: { endpoint: string; p256dh: string; auth: string }, p: Push) => Promise<void>) | null;
}) {
  const { store, config, log } = deps;
  const mail = deps.mail === undefined ? resendMailer(config) : deps.mail;
  let push = deps.push;
  if (push === undefined) {
    const keys = await store.pushKeys(() => webpush.generateVAPIDKeys()).catch(() => null);
    push = keys ? webPusher(keys.publicKey, keys.privateKey) : null;
  }
  if (!mail && !push) return 0; // nothing set up yet: keep them queued
  const queue = await store.pendingNotifications(20);
  if (!queue.length) return 0;
  const staff = await store.staffContacts();
  const dead = new Set<string>();
  let sent = 0;
  for (const n of queue) {
    // Old news isn't worth a buzz: anything queued over a day ago is just marked done.
    if (Date.now() - new Date(n.created_at).getTime() > 86400_000) { await store.markNotification(n.id, { sent: true }); continue; }
    try {
      const brief = n.business_id ? await store.businessBrief(n.business_id) : null;
      const a = alertFor(n, brief);
      if (a) {
        if (push) {
          for (const s of staff.subs) {
            if (dead.has(s.endpoint)) continue;
            try { await push(s, a.push); }
            catch (e: any) {
              if (e?.statusCode === 404 || e?.statusCode === 410) { dead.add(s.endpoint); await store.deletePushSubscription(s.endpoint); } // phone unsubscribed
              else log("push failed", e?.statusCode ?? e?.message);
            }
          }
        }
        if (mail && a.email && config.adminEmails.length) {
          await mail({ to: config.adminEmails, subject: a.email.subject, text: a.email.text, html: `<pre style="font-family:Inter,Arial,sans-serif;font-size:14px;white-space:pre-wrap">${a.email.text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>` });
        }
        if (mail && a.owner && brief?.ownerEmail) {
          await mail({ to: [brief.ownerEmail], subject: a.owner.subject, text: a.owner.text, html: `<pre style="font-family:Inter,Arial,sans-serif;font-size:15px;white-space:pre-wrap">${a.owner.text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>` });
        }
      }
      await store.markNotification(n.id, { sent: true });
      sent++;
    } catch (e) {
      log("notification failed", n.kind, (e as Error).message);
      await store.markNotification(n.id, { sent: false, error: (e as Error).message }).catch(() => null);
    }
  }
  return sent;
}

export function webPusher(publicKey: string, privateKey: string) {
  return async (s: { endpoint: string; p256dh: string; auth: string }, p: Push) => {
    await webpush.sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      JSON.stringify(p),
      { vapidDetails: { subject: "mailto:ronan.ansr@gmail.com", publicKey, privateKey }, TTL: 3600, urgency: "high" },
    );
  };
}

export function startNotifyLoop(deps: { store: Store; config: Config; log: (...a: unknown[]) => void }) {
  let busy = false;
  const run = async () => {
    if (busy) return;
    busy = true;
    try { await sendNotifications(deps); } catch (e) { deps.log("notify loop", (e as Error).message); } finally { busy = false; }
  };
  const first = setTimeout(run, 15_000);
  first.unref();
  const timer = setInterval(run, 30_000);
  timer.unref();
  return { stop: () => { clearTimeout(first); clearInterval(timer); } };
}
