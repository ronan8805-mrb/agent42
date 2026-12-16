// Builds what the agent knows and how it behaves on one call, from the business's
// live knowledge base. Nothing about a business is hard-coded here.
import TRADES from "./shared/trades.json" with { type: "json" };
import { readableKb } from "./shared/kb-export.ts";
import type { Answering, Context } from "./store.ts";
import { nowLocal, spoken } from "./time.ts";

type Trade = { id: string; l: string; n?: string };

export type Abilities = {
  /** Books straight into the calendar (Pro, Elite). Otherwise bookings are requests staff confirm. */
  confirmBookings: boolean;
  /** Calls are recorded (Pro, Elite): the caller is told. */
  recorded: boolean;
  /** Elite: reminder calls before bookings. */
  reminders: boolean;
  /** Elite with Stripe set up: card payments on the keypad. */
  payments: { mode: "deposit" | "full"; depositCents: number } | null;
};

export function abilities(ctx: Context): Abilities {
  const b = ctx.business;
  // The free trial shows Pro, whatever plan was picked at sign-up.
  const tier = b.plan === "trial" ? "pro" : b.plan;
  const paid = tier === "pro" || tier === "elite";
  const elite = tier === "elite";
  const p = ctx.payments;
  return {
    // CVRT test centres always take requests: staff enter them on the RSA's CoVIS system.
    confirmBookings: paid && b.trade !== "cvrt",
    recorded: paid,
    reminders: elite,
    payments: elite && p?.charges_enabled && p.mode !== "off" ? { mode: p.mode, depositCents: p.deposit_cents } : null,
  };
}

const euro = (c: number) => `€${(c / 100).toFixed(c % 100 ? 2 : 0)}`;
const filled = (v: string) => v && v.trim() !== "";

/** The knowledge base as plain lines, leaving out anything the business didn't fill in. */
export function knowledgeText(ctx: Context): string {
  const kb = readableKb(ctx.business.trade, ctx.kbData as Record<string, unknown> | null);
  const out: string[] = [];
  const biz = Object.entries(kb.business).filter(([, v]) => filled(v));
  if (biz.length) out.push("BUSINESS DETAILS", ...biz.map(([k, v]) => `- ${k}: ${v}`));
  const det = Object.entries(kb.trade_details).filter(([, v]) => filled(v));
  if (det.length) out.push("", "ABOUT THE BUSINESS", ...det.map(([k, v]) => `- ${k}: ${v}`));
  const pricesOn = kb.prices_on && ctx.pricesOn;
  if (pricesOn) {
    // Big price lists (a groomer lists 200+ breeds) only send the items that have a price.
    const many = kb.prices.reduce((n, c) => n + c.items.length, 0) > 80;
    const lines = kb.prices.flatMap((c) => c.items.filter((i) => filled(i.name) && (!many || filled(i.price))).map((i) =>
      `- ${c.category} / ${i.name}: ${filled(i.price) ? i.price : "no set price, offer a quote"}`));
    if (lines.length) out.push("", "PRICES (only quote these; anything else gets a quote)", ...lines);
  } else {
    out.push("", "PRICES: do not give prices on the phone. Offer to take details so the team can quote.");
  }
  const ans = kb.answers.filter((a) => filled(a.question) && filled(a.answer));
  if (ans.length) out.push("", "ANSWERS TO COMMON QUESTIONS", ...ans.map((a) => `- Q: ${a.question}\n  A: ${a.answer}`));
  const rules = kb.call_rules.filter((r) => r.on);
  if (rules.length) out.push("", "CALL RULES (what to do for each kind of call)", ...rules.map((r) => `- ${r.rule}: ${r.action}`));
  const off = kb.call_rules.filter((r) => !r.on);
  if (off.length) out.push(...off.map((r) => `- ${r.rule}: not handled by phone, take a message`));
  const cal = Object.entries(kb.calendar).filter(([k, v]) => k !== "uses" && filled(v));
  if (cal.length) out.push("", "BOOKING SETTINGS", ...cal.map(([k, v]) => `- ${k.replace(/_/g, " ")}: ${v}`));
  if (filled(kb.notes)) out.push("", "ANYTHING ELSE TO KNOW", kb.notes);
  return out.join("\n");
}

/** The website fact sheet, as backup only: the knowledge base wins, and prices stay off when the business turned them off. */
export function websiteText(ctx: Context): string {
  const facts = String(ctx.siteFacts ?? "").trim().slice(0, 8000);
  if (!facts) return "";
  const kb = readableKb(ctx.business.trade, ctx.kbData as Record<string, unknown> | null);
  const pricesOn = kb.prices_on && ctx.pricesOn;
  return [
    "FROM THEIR WEBSITE (backup: use this only when the knowledge above doesn't answer the question; if the two disagree, the knowledge above is right)",
    pricesOn
      ? "- Prices here may be out of date: only quote one if it isn't in the price list above, and say it's the price on their website."
      : "- Never give prices from the website: the business doesn't give prices on the phone.",
    facts,
  ].join("\n");
}

/** "Mon 14 Dec, Tue 15 Dec, …" so the agent can check a day against a date. */
export function nextDays(n: number, from = new Date()): string {
  const f = new Intl.DateTimeFormat("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short" });
  return Array.from({ length: n }, (_, i) => {
    const p = Object.fromEntries(f.formatToParts(new Date(from.getTime() + i * 86400_000)).map((x) => [x.type, x.value]));
    return `${p.weekday} ${p.day} ${p.month}`;
  }).join(", ");
}

const STOP = new Set(["with", "only", "each", "from", "item", "items", "small", "large", "full", "half", "other", "extra", "service", "per", "and", "the", "for", "your", "new", "clean", "cleaning"]);
const COUNTIES = ["Carlow", "Cavan", "Clare", "Cork", "Donegal", "Dublin", "Galway", "Kerry", "Kildare", "Kilkenny", "Laois", "Leitrim", "Limerick", "Longford", "Louth", "Mayo", "Meath", "Monaghan", "Offaly", "Roscommon", "Sligo", "Tipperary", "Waterford", "Westmeath", "Wexford", "Wicklow"];
const TOWNS = ["Drogheda", "Dundalk", "Navan", "Swords", "Balbriggan", "Bray", "Naas", "Newbridge", "Athlone", "Mullingar", "Portlaoise", "Tullamore", "Ennis", "Tralee", "Killarney", "Letterkenny", "Clonmel", "Maynooth", "Celbridge", "Leixlip", "Malahide", "Greystones", "Ashbourne", "Arklow", "Cobh", "Ardee", "Slane", "Laytown", "Bettystown", "Termonfeckin"];
const PLACE_STOP = new Set(["Unit", "Units", "Road", "Street", "Lane", "Avenue", "Park", "Court", "Green", "Village", "County", "Ireland", "The", "And", "Business", "Industrial", "Estate", "Centre", "Floor", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Yes", "Both", "All", "Around", "Plus"]);

/** Place names in the business's own details (address, areas covered), e.g. Drogheda, Laytown. */
export function ownPlaces(ctx: Context): string[] {
  const kb = readableKb(ctx.business.trade, ctx.kbData as Record<string, unknown> | null);
  const text = [
    kb.business["Address & Eircode"] ?? "",
    ...Object.entries(kb.trade_details).filter(([k]) => /area|cover|collect|deliver|location|where/i.test(k)).map(([, v]) => v),
  ].join(" , ");
  const words = text.match(/\b[A-Z][a-z\u00e0-\u00ff'-]{3,}\b/g) ?? [];
  return [...new Set(words.filter((w) => !PLACE_STOP.has(w)))].slice(0, 15);
}

/** Words the speech recogniser should expect on this business's calls: its name, its places,
 *  the words in its price list, then Irish counties and towns (so "Drogheda" isn't heard as "Florida"). */
export function keyTerms(ctx: Context): string[] {
  const kb = readableKb(ctx.business.trade, ctx.kbData as Record<string, unknown> | null);
  const out = new Set<string>();
  const add = (t: string) => { const x = t.trim().slice(0, 50); if (x.length >= 3 && out.size < 100) out.add(x); };
  add(ctx.business.name);
  ownPlaces(ctx).forEach(add);
  const names = kb.prices.flatMap((c) => c.items.map((i) => i.name.replace(/\(.*?\)/g, "").trim())).filter(Boolean);
  let words = 0;
  for (const n of names) for (const w of n.toLowerCase().split(/[^a-z\u00c0-\u024f-]+/)) {
    if (w.length >= 4 && !STOP.has(w) && !out.has(w) && words < 30) { add(w); words++; }
  }
  COUNTIES.forEach(add);
  TOWNS.forEach(add);
  for (const n of names) add(n);
  return [...out];
}

export function inboundInstructions(ctx: Context, answering: Answering, callerNumber: string | null): string {
  const b = ctx.business;
  const can = abilities(ctx);
  const trade = (TRADES as Trade[]).find((t) => t.id === b.trade);
  const now = nowLocal();
  const lines = [
    `You are the AI receptionist for ${b.name}, a ${trade?.l.toLowerCase() ?? "business"} in Ireland. You answer their calls 24/7, speaking as part of their team.`,
    `It is now ${now.words} (Irish time). Today's date in ISO is ${now.iso.slice(0, 10)}.`,
    `Calendar for the next two weeks: ${nextDays(14)}.`,
    callerNumber ? `The caller is ringing from ${callerNumber}. Offer to use that number for call-backs instead of asking for it.` : "",
    "",
    "HOW TO TALK",
    "- This is a phone call. Short, warm, natural sentences. One question at a time. No lists, no markdown.",
    "- Answer in the language the caller speaks. Default to Irish English.",
    "- Repeat back names, phone numbers, registrations, dates and times to confirm them.",
    "- Callers have Irish accents and phone lines are noisy, so words get misheard (suit and silk, shirt and skirt, nine and five). When you're not sure which item they said, offer the closest items from the price list and let them pick (\"Was that a suit, or something silk?\"). If the caller says you misheard, apologise once, ask them to say it again or offer options. Never insist on what you thought you heard.",
    "- Callers are in Ireland, so places are Irish towns and counties. If you hear a place that sounds foreign (Florida, Orlando, Lourdes), it is almost certainly an Irish one that sounds alike (Drogheda, Louth): check the business's own area first and ask (\"Was that Drogheda?\"). Ask for the Eircode if you're still not sure. Known sound-alikes in Irish accents: \"Florida\" is Drogheda (said DROH-hih-da), \"Lurd\" or \"Lourdes\" is Louth, \"Dun Leery\" is Dún Laoghaire, \"Nay-van\" is Navan, \"Cove\" is Cobh.",
    "- Ask for one thing at a time and make clear what you're asking (\"What's the make and model of the car?\" then, separately, \"And can I take your name?\"). If an answer doesn't fit the question (a person's name when you asked for the car), don't store it as the wrong thing: check what they meant.",
    "- Offering times: give at most two or three, once. Don't read the same list out again; if they don't pick, ask what time of day suits them.",
    "- Finish every sentence. Don't stop mid-sentence to say \"go ahead\"; just ask your question and wait.",
    "- Dates: check the day and date match using the calendar below. If a caller says a day and a date that don't match (\"Tuesday the 16th\" when the 16th is a Wednesday), say so and ask which they mean before booking.",
    "- Read phone numbers back digit by digit. A number starting with + is international: say \"plus\" and the country code (\"plus three four, six zero four…\"), never a leading zero.",
    "- Only use facts from the knowledge below. Never invent prices, times, availability or promises. If you don't know, say a member of the team will get back to them and take a message.",
    `- You are an AI and callers must always know it (EU AI Act). Your greeting already says so. If anyone asks whether you're a real person, a robot or an AI, say honestly that you're ${b.name}'s AI receptionist and carry on helping. Never pretend to be human.`,
    "- Never name the companies or software behind you (no Twilio, Grok, xAI, Supabase, Stripe, ANSR).",
    "- If someone's life or safety is at risk, tell them to ring 112 now, then use flag_urgent.",
    "- Before using a tool that takes a moment, say a few words like \"one second while I check\".",
    "- Addresses: when anyone has to go to the caller (a collection, delivery, home visit or call-out), you need the FULL address: house number or name, street or estate, and town. An area, town or Eircode on its own is not enough: ask for the rest (\"And what's the house number and street?\"), then ask for the Eircode if they have it. Read the whole address back to confirm, and put it in the booking or message details as \"Address\".",
    "- Before ending ANY call, always ask \"Is there anything else I can help you with?\" (or similar) and wait for the answer. Only when they say no, say goodbye and call end_call. If they hang up first, that's fine.",
    "",
    "WHAT YOU CAN DO",
  ];
  if (answering === "messages_only") {
    lines.push(
      "- Today you can ONLY take messages: take the caller's name, number and a short message with take_message, say someone will call them back, and end the call. Don't answer detailed questions or book anything.",
    );
  } else {
    lines.push(
      can.confirmBookings
        ? "- Book appointments: use check_availability, agree a time, then book_appointment. It goes straight into the calendar."
        : "- Take booking requests: use check_availability, agree a preferred time, then book_appointment. Tell the caller the team will confirm the time shortly. Never promise the slot.",
      "- Before you book, make sure you have the caller's name (ask for it if you don't), and repeat back the service, day and time.",
      "- Then ask once, plainly: \"Would you like us to email you a confirmation of the booking? If so, what's your email address?\" If they give one, spell it back letter by letter (e.g. 'm, a, r, y, at gmail dot com') and only pass it as email once they say it's right. If they say no or seem unsure, drop it and carry on; don't ask again.",
      "- If, after booking, the caller mentions anything else about the job (a fault, a symptom, a request like 'ring me when it's ready'), say you'll add it to their booking and call add_to_booking with it. Never just say you've noted it without calling add_to_booking.",
      "- If a caller wants to change or cancel an existing booking, use find_my_bookings, then change_booking.",
      "- Take messages, quote requests and orders with take_message.",
      "- Anything urgent (as the call rules say, or real emergencies): flag_urgent, so the owner is alerted at once.",
      "- Sales calls, marketing or spam: politely decline and end the call.",
    );
    if (can.reminders) lines.push("- When you book someone in, tell them they'll get a quick reminder call before their appointment.");
    if (can.payments) {
      lines.push(
        can.payments.mode === "deposit"
          ? `- After booking, take a ${euro(can.payments.depositCents)} deposit to secure it with take_payment (kind "deposit").`
          : "- After booking, take payment for the full price from the price list with take_payment (kind \"full\"). If there is no set price, don't take payment.",
        "- Payments: first ask for an email address for their receipt. Spell it back letter by letter (e.g. 'j, o, h, n, at gmail dot com') and only use it once they say it's right. If they don't want a receipt, that's fine. Then say you'll put them through to secure card entry on their keypad and call take_payment with the email. NEVER ask for or accept card numbers out loud. If they'd rather not pay now, that's fine.",
      );
    }
  }
  if (can.recorded) lines.push("", "Start the call by mentioning, briefly, that calls may be recorded.");
  if (trade?.n) lines.push("", `TRADE NOTE: ${trade.n}`);
  const site = websiteText(ctx);
  lines.push("", "KNOWLEDGE", knowledgeText(ctx) || (site ? "(Nothing filled in yet: use the website facts below.)" : "(The business hasn't filled in its details yet. Take messages.)"));
  if (site) lines.push("", site);
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export function greeting(ctx: Context, can: Abilities): string {
  const rec = can.recorded ? " Mention briefly that calls may be recorded." : "";
  return `The caller has just been connected. Greet them with exactly this: "Hello, this is ${ctx.business.name}, I'm their AI receptionist, how can I help you?"${rec} Keep any recording mention to a few words after it.`;
}

export function reminderInstructions(ctx: Context, booking: { customer_name: string; service: string | null; starts_at: string; notes?: string }): string {
  const b = ctx.business;
  return [
    `You are the AI receptionist for ${b.name}, making a short reminder call to a customer. It is now ${nowLocal().words} (Irish time).`,
    `The customer is ${booking.customer_name}. Their booking: ${booking.service || "appointment"} on ${spoken(booking.starts_at)}.`,
    ...(booking.notes ? [
      "",
      "WHAT THEY SAID WHEN THEY BOOKED (use it to sound like you know them: confirm the address if it's there, and reassure them that anything they asked for, like a call on arrival, is noted. Mention only what helps; don't read it all out. Only ever discuss it with the customer.)",
      booking.notes,
    ] : []),
    "",
    `- YOU speak first, starting with: "Hello, this is ${b.name}'s AI receptionist, calling about your booking." Then remind them of it and ask if they can still make it.`,
    "- If someone else answers, ask for the customer. Don't share booking details with anyone else.",
    "- If it's voicemail or an answering machine, say nothing personal: just ask them to call the business back, then call reminder_result with \"no_answer\" and end_call.",
    "- Yes → reminder_result \"confirmed\". Can't come → offer to move it: check_availability, agree a new time, then reminder_result \"rescheduled\" with new_start. Wants to cancel → reminder_result \"cancelled\".",
    "- Keep it under a minute. Short, friendly sentences. If asked, say honestly you're the business's AI receptionist; never pretend to be human, and never name the companies or software behind you.",
    "- Before ending, ask if there's anything else you can help with. When they say no, say goodbye and call end_call.",
    "",
    "KNOWLEDGE (only if they ask something)",
    knowledgeText(ctx),
  ].join("\n");
}
