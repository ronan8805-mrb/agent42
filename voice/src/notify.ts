// ANSR staff alerts: new trials, paid plans, cancellations and number problems, by email and as
// phone alerts (web push), plus account news for the business owner ("your number is ready",
// out of credit) by email and on the business's own phones. The database queues them in
// admin_notifications; this loop sends them every 30 seconds.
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
export type Alert = { push?: Push; email?: { subject: string; text: string; replyTo?: string }; owner?: { subject: string; text: string }; ownerPush?: Push };
export type PushSub = { endpoint: string; p256dh: string; auth: string };
export type Pusher = (sub: PushSub, p: Push) => Promise<void>;

const PRICE: Record<string, string> = { starter: "€99", pro: "€149", elite: "€249" };
const PLAN: Record<string, string> = { trial: "Trial", starter: "Starter", pro: "Pro", elite: "Elite" };
const tradeLabel = (id: string) => (TRADES as { id: string; l: string }[]).find((t) => t.id === id)?.l ?? id;
const pretty = (e164: string | null) => {
  if (!e164) return "";
  const d = e164.replace(/^\+353/, "0");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
};

const SETUP_CALL = "https://ansrmycall.com/app/setup#setup-call";
const PLAN_LINES = [
  "Starter €99 a month: 100 minutes. Messages, quotes and an email summary of every call.",
  "Pro €149 a month: 250 minutes. Everything from your trial: bookings, recordings, dashboard and statistics.",
  "Elite €249 a month: 400 minutes plus 100 reminder minutes. Reminder calls and card payments on calls.",
  "",
  "Prices include VAT. No contract, cancel any time.",
];
/** "Thu 17 Dec, 11:30" in Irish time. */
export const irishTime = (iso: unknown) => {
  const d = new Date(String(iso ?? ""));
  if (Number.isNaN(d.getTime())) return "";
  const f = new Intl.DateTimeFormat("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const v = (t: string) => f.find((x) => x.type === t)?.value ?? "";
  return `${v("weekday")} ${v("day")} ${v("month")}, ${v("hour")}:${v("minute")}`;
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
      const title = `🛑 Repeat free trial blocked: ${biz}`;
      const body = `${n.details.reason ?? "Same email or mobile as an earlier account"}. Their trial was ended and no number was bought.${who ? ` · ${who}` : ""}`;
      return { push: { title, body, url: "/admin" }, email: { subject: title, text: lines(title, "", body, "", "If it's genuine, open the account (or Waiting for a number) and press Give free trial.", "https://ansrmycall.com/admin") } };
    }
    case "number_ready": {
      const num = pretty(n.details.e164 ?? b?.number ?? null);
      if (!num) return null;
      const dial = num.replace(/\s/g, "");
      return {
        push: { title: `📞 Number ready: ${biz}`, body: num, url: "/admin" },
        ownerPush: { title: "Your ANSR number is ready", body: `${num}. Forward your calls to it to start.`, url: "/app" },
        owner: {
          subject: `Your ANSR number is ready: ${num}`,
          text: lines(
            `Hi${b?.ownerName ? ` ${b.ownerName.split(" ")[0]}` : ""},`, "",
            `Your ANSR receptionist for ${biz} is ready on ${num}.`, "",
            "Send your calls to it from your own phone (dial on the phone you want to forward):",
            `• When you don't answer: **61*${dial}#`, `• When you're busy: **67*${dial}#`, `• All calls: **21*${dial}#`, "",
            "Or in your phone's settings: Call forwarding → enter the number above.", "",
            "Ring it yourself to hear how it answers. Set up your prices and answers at https://ansrmycall.com/app/setup", "",
            "Want a hand? Book a free 10-minute setup call and we'll set up the forwarding with you and check ANSR knows your business:",
            SETUP_CALL, "",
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
          ownerPush: { title: "⛔ ANSR has stopped answering", body: "Your credit has run out. Top up now, or your number is released in 72 hours.", url: "/app/billing" },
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
          ownerPush: { title: "⏳ 24 hours to keep your ANSR number", body: "ANSR is still suspended. Top up to keep your number.", url: "/app/billing" },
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
        ownerPush: { title: "📴 Your ANSR number was released", body: "Top up to get a number again.", url: "/app/billing" },
        owner: {
          subject: `Your ANSR number${num ? ` ${num}` : ""} has been released`,
          text: lines(hi, "",
            `ANSR was suspended for 72 hours with no top-up, so your number${num ? ` ${num}` : ""} has been released. If your calls still forward to it, turn that forwarding off on your phone (dial ##002#).`, "",
            `To start again, top up: https://ansrmycall.com/app/billing`, "We'll give you a number straight away. If your old one is still free, you'll get it back.", "", "ANSR"),
        },
      };
    }
    // ------------------------------------------------ money, minutes, trials and support
    case "low_credit": {
      const left = eur(n.details.balance_cents);
      return {
        ownerPush: { title: `⚠️ Credit low: ${left} left`, body: "Top up soon or ANSR will be suspended when it runs out. Or switch on auto top-up.", url: "/app/billing" },
        owner: {
          subject: `Your ANSR credit is low: ${left} left`,
          text: lines(hi(b), "", `${biz} has ${left} of ANSR credit left, and your included minutes for this month are used up.`, "",
            "When the credit runs out, ANSR is suspended: it stops answering and doesn't take messages.", "",
            "Top up now, or switch on auto top-up so it never runs out: https://ansrmycall.com/app/billing", "", "ANSR"),
        },
      };
    }
    case "credit_added": {
      const amt = eur(n.details.amount_cents);
      return {
        push: { title: `💰 ${biz} topped up ${amt}${n.details.auto ? " (auto)" : ""}`, body: who || "Credit added", url: "/admin" },
        ownerPush: { title: `💳 ${amt} credit added`, body: n.details.auto ? "Auto top-up went through." : "Thanks, your top-up went through.", url: "/app/billing" },
      };
    }
    case "topup_failed": {
      const amt = eur(n.details.amount_cents);
      return {
        push: { title: `❌ Auto top-up failed: ${biz}`, body: `${amt}${n.details.note ? ` · ${n.details.note}` : ""}${who ? ` · ${who}` : ""}`, url: "/admin" },
        ownerPush: { title: "❌ Auto top-up failed", body: "Your card was declined. Update it and top up to avoid suspension.", url: "/app/billing" },
        owner: {
          subject: "Your ANSR auto top-up didn't go through",
          text: lines(hi(b), "", `We tried to add ${amt} of credit for ${biz}, but your card was declined.`, "",
            "If your credit runs out, ANSR is suspended and stops answering. Update your card and top up here: https://ansrmycall.com/app/billing", "", "ANSR"),
        },
      };
    }
    case "payment_received": {
      const amt = eur(n.details.amount_cents);
      const caller = n.details.caller ?? "a caller";
      return {
        push: { title: `💶 Card payment: ${biz} ${amt}`, body: `${caller}${n.details.description ? ` · ${n.details.description}` : ""}`, url: "/admin" },
        ownerPush: { title: `💶 Payment received: ${amt}`, body: `From ${caller}${n.details.description ? ` · ${n.details.description}` : ""}`, url: "/app/payments" },
      };
    }
    case "payment_disputed": {
      const amt = eur(n.details.amount_cents);
      return {
        push: { title: `⚠️ Payment disputed: ${biz} ${amt}`, body: `${n.details.caller ?? "A caller"} disputed a card payment`, url: "/admin" },
        ownerPush: { title: `⚠️ Payment disputed: ${amt}`, body: `${n.details.caller ?? "A caller"} disputed a card payment. Check Payments.`, url: "/app/payments" },
      };
    }
    case "fallback_voicemail": {
      // Left on the backup line (Supabase) while this server was down; its phone alert went out then.
      const from = String(n.details.from ?? "a caller");
      return {
        owner: {
          subject: `Voicemail from ${from}`,
          text: lines(
            `${biz} has a new voicemail from ${from} (${n.details.secs ?? "?"} seconds).`,
            "",
            "ANSR's receptionist was briefly offline, so the caller left a message on the backup line. Listen to it on your dashboard:",
            "https://ansrmycall.com/app/calls",
            "",
            "ANSR",
          ),
        },
      };
    }
    case "support_reply":
      return {
        ownerPush: { title: "💬 ANSR support replied", body: n.details.subject ?? n.details.body ?? "You have a reply.", url: "/app/support" },
        // Email too: most owners haven't turned on phone alerts.
        owner: {
          subject: `ANSR support replied${n.details.subject ? `: ${n.details.subject}` : ""}`,
          text: lines(
            "ANSR support has replied to your message.",
            "",
            "Read it and reply here:",
            "https://ansrmycall.com/app/support",
            "",
            "ANSR",
          ),
        },
      };
    case "support_opened":
      return {
        push: { title: `🎫 Support: ${biz}`, body: [n.details.subject, n.details.body].filter(Boolean).join(" · ").slice(0, 160), url: "/admin" },
        email: { subject: `Support message from ${biz}`, text: lines(`Support message from ${biz}`, who, "", n.details.subject, n.details.body, "", "https://ansrmycall.com/admin") },
      };
    case "enquiry": {
      const from = [n.details.name, n.details.company].filter(Boolean).join(", ");
      if (n.details.plan === "Free setup call") {
        const title = `📞 Setup call wanted: ${from || "someone"}`;
        return {
          push: { title, body: String(n.details.message ?? "").replace(/^Please ring me on /, "Ring ").slice(0, 160), url: "/admin" },
          email: {
            subject: title,
            text: lines(title, "", String(n.details.message ?? ""), `Email: ${n.details.email ?? ""}`, "", "It's the free 10-minute setup call: set up their call forwarding with them, check ANSR knows their business, and ring their number together.", "", "Reply to this email to answer them by email, or see it in master control → Enquiries:", "https://ansrmycall.com/admin"),
            replyTo: typeof n.details.email === "string" && /^[^@\s]+@[^@\s]+$/.test(n.details.email) ? n.details.email : undefined,
          },
        };
      }
      return {
        push: { title: `✉️ New enquiry: ${from || "website"}`, body: String(n.details.message ?? "").slice(0, 160), url: "/admin" },
        // Reply-to is the person who wrote, so pressing Reply in the inbox answers them directly.
        email: {
          subject: `New enquiry: ${from}`,
          text: lines(`New enquiry from the website`, "", `${from} · ${n.details.email ?? ""}`, n.details.plan ? `About: ${n.details.plan}` : null, "", n.details.message, "", "Reply to this email to answer them, or reply from master control → Enquiries:", "https://ansrmycall.com/admin"),
          replyTo: typeof n.details.email === "string" && /^[^@\s]+@[^@\s]+$/.test(n.details.email) ? n.details.email : undefined,
        },
      };
    }
    case "minutes_low":
      return {
        ownerPush: { title: "⏳ 80% of your minutes used", body: `${n.details.used} of ${n.details.included} minutes used this month. After that, calls use your credit (${eur(n.details.balance_cents)}).`, url: "/app/billing" },
      };
    case "minutes_used_up": {
      const covered = n.details.auto_topup || Number(n.details.balance_cents ?? 0) >= 500;
      return {
        push: { title: `📈 ${biz} used all ${n.details.included} minutes`, body: `${covered ? "Now on credit" : "No credit: will be suspended"}${who ? ` · ${who}` : ""}`, url: "/admin" },
        ownerPush: covered
          ? { title: "Your included minutes are used up", body: `Calls now use your credit (${eur(n.details.balance_cents)}${n.details.auto_topup ? ", auto top-up on" : ""}).`, url: "/app/billing" }
          : { title: "⚠️ Minutes used up: top up now", body: "You have no credit left, so ANSR will stop answering. Top up to keep it on.", url: "/app/billing" },
      };
    }
    case "trial_ending": {
      const ends = irishTime(n.details.ends_at);
      const left = Number(n.details.minutes_left ?? NaN);
      return {
        push: { title: `⏳ Trial ending: ${biz}`, body: `${n.details.minutes_left ?? "?"} minutes left${who ? ` · ${who}` : ""}`, url: "/admin" },
        ownerPush: { title: "⏳ Your free trial ends soon", body: "Pick a plan to keep ANSR answering your calls.", url: "/app" },
        owner: {
          subject: "Your ANSR free trial ends soon",
          text: lines(
            hi(b), "",
            `Your free ANSR trial for ${biz} ends soon${ends ? `: ${ends}` : ""}${Number.isFinite(left) ? `, or when your last ${left} free minutes are used` : ""}.`,
            "After that, ANSR stops answering your calls until you pick a plan.", "",
            "Pick one now and nothing changes: same number, same setup, no gap in answering.", "",
            ...PLAN_LINES, "",
            "Pick your plan here:", "https://ansrmycall.com/app/billing", "",
            "Questions? Just reply to this email.", "",
            "ANSR",
          ),
        },
      };
    }
    case "first_call": {
      const trial = n.details.plan === "trial";
      const booked = irishTime(n.details.booked_for);
      const ends = irishTime(n.details.trial_ends_at);
      return {
        push: { title: `🎉 First call answered: ${biz}`, body: String(n.details.summary ?? "").slice(0, 160), url: "/admin" },
        owner: {
          subject: `ANSR just answered its first call for ${biz}`,
          text: lines(
            hi(b), "",
            `ANSR just answered its first call for ${biz}. Here's what happened:`, "",
            `"${String(n.details.summary ?? "").trim()}"`,
            booked && `Booked in for ${booked}.`, "",
            "See the full call, transcript and recording:", "https://ansrmycall.com/app/calls", "",
            trial && `Your free trial runs until ${ends || "24 hours after you signed up"} or until your 60 free minutes are used. To keep ANSR answering after that, pick a plan:`,
            trial && "https://ansrmycall.com/app/billing",
            trial && "",
            "Want a hand getting the most out of it? Book a free 10-minute setup call:", SETUP_CALL, "",
            "ANSR",
          ),
        },
      };
    }
    case "trial_expired":
      return {
        push: { title: `⌛ Trial ended unpaid: ${biz}`, body: `Used ${n.details.used ?? 0} minutes${who ? ` · ${who}` : ""}. Worth a follow-up call.`, url: "/admin" },
        ownerPush: { title: "⛔ Your free trial has ended", body: "ANSR is no longer answering your calls. Pick a plan to switch your number back on.", url: "/app/billing" },
        owner: {
          subject: "Your ANSR free trial has ended: pick a plan to keep answering calls",
          text: lines(
            `Hi${b?.ownerName ? ` ${b.ownerName.split(" ")[0]}` : ""},`,
            "",
            "Your free ANSR trial has ended, so ANSR has stopped answering calls to your number.",
            "",
            "Pick a plan and everything switches straight back on: your number, your setup, your calls and bookings are all saved.",
            "",
            "Starter €99 a month: 100 minutes. Messages, quotes and an email summary of every call.",
            "Pro €149 a month: 250 minutes. Everything from your trial: bookings, recordings, dashboard and statistics.",
            "Elite €249 a month: 400 minutes plus 100 reminder minutes. Reminder calls and card payments on calls.",
            "",
            "Prices include VAT. No contract, cancel any time.",
            "",
            "Pick your plan here:",
            "https://ansrmycall.com/app/billing",
            "",
            "Questions? Just reply to this email.",
            "",
            "ANSR",
          ),
        },
      };
    case "setup_call": {
      const who = [n.details.name, n.details.Business ?? n.details.business].filter(Boolean).join(", ");
      const title = `📞 Setup call wanted: ${who || "someone"}`;
      const phone = pretty(n.details.phone ?? null) || String(n.details.phone ?? "?");
      return {
        push: { title, body: [phone, n.details.when, n.details.source].filter(Boolean).join(" · "), url: "/admin" },
        email: {
          subject: title,
          text: lines(
            title, "",
            `Ring: ${phone}`,
            `When: ${n.details.when ?? "As soon as possible"}`,
            n.details.Trade && `Trade: ${n.details.Trade}`,
            n.details.email && `Email: ${n.details.email}`,
            n.details.Notes && `Notes: ${n.details.Notes}`,
            `From: ${n.details.source ?? "ANSR"}`, "",
            "It's the free 10-minute setup call: set up their call forwarding with them, check ANSR knows their business, and ring their number together.",
          ),
        },
      };
    }
    case "demo_call": {
      const who = [n.details.caller, pretty(n.details.number ?? null)].filter(Boolean).join(" · ") || "Unknown caller";
      const d = (n.details.details ?? {}) as Record<string, string>;
      return {
        push: { title: `☎️ Demo line: ${who}`, body: String(n.details.summary ?? "").slice(0, 160), url: "/admin" },
        email: {
          subject: `Demo line call: ${who}`,
          text: lines(
            `Someone rang the ANSR demo line (${n.details.minutes ?? "?"} min).`, "",
            `Caller: ${who}`,
            ...Object.entries(d).map(([k, v]) => `${k}: ${v}`), "",
            String(n.details.summary ?? ""), "",
            "A warm lead: worth a follow-up if they haven't started a trial.",
          ),
        },
      };
    }
    case "ai_down":
      return {
        push: { title: `🚨 AI failed on a live call: ${biz}`, body: `${n.details.reason ?? "Grok unavailable"}. Caller sent to voicemail.`, url: "/admin" },
      };
    default:
      return null;
  }
}

const eur = (cents: unknown) => `€${(Number(cents ?? 0) / 100).toFixed(2)}`;
const hi = (b: Brief | null) => `Hi${b?.ownerName ? ` ${b.ownerName.split(" ")[0]}` : ""},`;

/** The phone-alert sender, made once from the keys in the database (null until they exist). */
let cachedPusher: Pusher | null = null;
export async function defaultPusher(store: Store): Promise<Pusher | null> {
  if (cachedPusher) return cachedPusher;
  const keys = await store.pushKeys(() => webpush.generateVAPIDKeys()).catch(() => null);
  cachedPusher = keys ? webPusher(keys.publicKey, keys.privateKey) : null;
  return cachedPusher;
}

/** Sends one alert to each phone. Phones that have unsubscribed are forgotten. Never throws. */
export async function pushToAll(subs: PushSub[], p: Push, push: Pusher, store: Store, log: (...a: unknown[]) => void, dead = new Set<string>()) {
  for (const s of subs) {
    if (dead.has(s.endpoint)) continue;
    try { await push(s, p); }
    catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) { dead.add(s.endpoint); await store.deletePushSubscription(s.endpoint).catch(() => null); }
      else log("push failed", e?.statusCode ?? e?.message);
    }
  }
}

/** Sends everything queued. Never throws. */
export async function sendNotifications(deps: {
  store: Store; config: Config; log: (...a: unknown[]) => void; mail?: Mailer | null;
  push?: Pusher | null;
}) {
  const { store, config, log } = deps;
  const mail = deps.mail === undefined ? resendMailer(config) : deps.mail;
  const push = deps.push === undefined ? await defaultPusher(store) : deps.push;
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
      // The staff alert's words also go in master control's bell.
      const staffWords = a?.push ? { title: a.push.title, body: a.push.body, url: a.push.url } : null;
      if (a) {
        if (push && a.push) await pushToAll(staff.subs, a.push, push, store, log, dead);
        if (push && a.ownerPush && n.business_id) {
          await pushToAll(await store.memberPushSubs(n.business_id).catch(() => []), a.ownerPush, push, store, log, dead);
        }
        if (mail && a.email && config.adminEmails.length) {
          await mail({ to: config.adminEmails, subject: a.email.subject, text: a.email.text, replyTo: a.email.replyTo, html: `<pre style="font-family:Inter,Arial,sans-serif;font-size:14px;white-space:pre-wrap">${a.email.text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>` });
        }
        if (mail && a.owner && brief?.ownerEmail) {
          await mail({ to: [brief.ownerEmail], subject: a.owner.subject, text: a.owner.text, replyTo: config.supportEmail, html: `<pre style="font-family:Inter,Arial,sans-serif;font-size:15px;white-space:pre-wrap">${a.owner.text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}</pre>` });
        }
      }
      await store.markNotification(n.id, { sent: true, staff: staffWords });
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
