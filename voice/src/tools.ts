// The things the agent can do during a call. Each one checks its inputs, writes to
// Supabase where needed, and returns a short JSON answer for the agent to speak from.
import { DEMO_TOOLS, isDemo } from "./demo.ts";
import type { Config } from "./config.ts";
import { sign } from "./security.ts";
import { type CallState, setOutcome } from "./state.ts";
import type { BookingRow, Store } from "./store.ts";
import { localDay, localToUtc, spoken, toE164, utcToLocal } from "./time.ts";
import { readableKb } from "./shared/kb-export.ts";

export type ToolDef = { type: "function"; name: string; description: string; parameters: Record<string, unknown> };

const str = (description: string) => ({ type: "string", description });
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required });
const detailsParam = {
  type: "object",
  description: "Extra facts worth keeping, as short label → value pairs (e.g. {\"Reg\": \"191-D-4482\", \"Address\": \"12 Main St\"}).",
  additionalProperties: { type: "string" },
};

export function toolDefs(s: CallState): ToolDef[] {
  if (s.mode === "inbound" && isDemo(s.ctx)) return demoToolDefs();
  const tools: ToolDef[] = [
    {
      type: "function", name: "check_availability",
      description: "See what is already booked on a day, plus the business's hours, before offering times.",
      parameters: obj({ date: str("The day, as YYYY-MM-DD (Irish time).") }, ["date"]),
    },
    {
      type: "function", name: "end_call",
      description: "Hang up. Only after you have asked if there's anything else you can help with, they said no, and you said goodbye.",
      parameters: obj({}),
    },
  ];
  if (s.mode === "reminder") {
    tools.push({
      type: "function", name: "reminder_result",
      description: "Record the customer's answer to the reminder call.",
      parameters: obj({
        result: { type: "string", enum: ["confirmed", "cancelled", "rescheduled", "no_answer"] },
        new_start: str("For rescheduled: the new start, YYYY-MM-DDTHH:MM (Irish time)."),
        note: str("One short line, e.g. 'Running 10 minutes late'."),
      }, ["result"]),
    });
    return tools;
  }
  tools.push(
    {
      type: "function", name: "take_message",
      description: "Save a message, quote request or order for the business.",
      parameters: obj({
        kind: { type: "string", enum: ["message", "quote", "order"] },
        caller_name: str("Caller's name."),
        callback_number: str("Number to call back on, if different from the caller's."),
        message: str("What they want, in one or two plain sentences."),
        details: detailsParam,
      }, ["kind", "message"]),
    },
    {
      type: "function", name: "flag_urgent",
      description: "Alert the owner straight away about an urgent call.",
      parameters: obj({
        reason: str("What is urgent, in one sentence."),
        caller_name: str("Caller's name."),
        callback_number: str("Number to call back on, if different."),
        details: detailsParam,
      }, ["reason"]),
    },
  );
  if (s.answering === "messages_only") return tools;
  tools.push(
    {
      type: "function", name: "book_appointment",
      description: "Book the caller in (or send a booking request) once a time is agreed.",
      parameters: obj({
        customer_name: str("Customer's full name."),
        customer_phone: str("Customer's phone number, if different from the caller's."),
        service: str("What they're booking, using the business's own words."),
        start: str("Start, YYYY-MM-DDTHH:MM (Irish time)."),
        duration_minutes: { type: "number", description: "How long, if known. Default 30." },
        details: detailsParam,
        email: str("The caller's email for a booking confirmation, exactly as they confirmed it after you spelled it back. Leave out if they don't want one."),
      }, ["customer_name", "service", "start"]),
    },
    {
      type: "function", name: "add_to_booking",
      description: "Add something the caller mentions after booking (a fault, symptom, request or note) onto their booking, so the owner sees it with the appointment. Use this whenever you tell them you'll add or note something on the booking.",
      parameters: obj({
        note: str("What to add, in one plain sentence, e.g. 'Engine revs by itself at traffic lights'."),
        details: detailsParam,
        booking_id: str("Only if it's a different booking from the one made on this call: its id from find_my_bookings."),
      }, ["note"]),
    },
    {
      type: "function", name: "find_my_bookings",
      description: "Find the caller's upcoming bookings (to change or cancel one).",
      parameters: obj({ customer_phone: str("Their phone number, if not the one they're calling from.") }),
    },
    {
      type: "function", name: "change_booking",
      description: "Cancel or move one of the caller's bookings found with find_my_bookings.",
      parameters: obj({
        booking_id: str("The booking's id from find_my_bookings."),
        action: { type: "string", enum: ["cancel", "move"] },
        new_start: str("For move: new start, YYYY-MM-DDTHH:MM (Irish time)."),
      }, ["booking_id", "action"]),
    },
  );
  if (s.can.payments) {
    tools.push({
      type: "function", name: "take_payment",
      description: "Put the caller through to secure keypad card entry. Say so first. Never take card numbers out loud.",
      parameters: obj({
        kind: { type: "string", enum: ["deposit", "full"] },
        amount_euro: { type: "number", description: "For full payment: the price from the price list, in euro." },
        description: str("What it's for, e.g. 'Deposit for colour, Thu 10 Dec 2:30pm'."),
        booking_id: str("The booking it's for, from book_appointment."),
        email: str("The caller's email for their receipt, exactly as they confirmed it after you spelled it back. Leave out if they don't want one."),
      }, ["kind", "description"]),
    });
  }
  return tools;
}

/** A plausible email address, lower-cased, or null. Spoken addresses arrive with spaces. */
export function cleanEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase().replace(/\s+/g, "").replace(/\(at\)|\[at\]/g, "@").replace(/\(dot\)|\[dot\]/g, ".");
  return /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) && e.length <= 200 ? e : null;
}

/** What the session layer must do after a tool runs. */
export type After = { hangup?: boolean; payment?: { url: string } };

type Deps = { store: Store; config: Config };

/** ANSR's demo line: book a callback from a person, or hang up. Nothing else. */
function demoToolDefs(): ToolDef[] {
  return [
    {
      type: "function", name: "request_setup_call",
      description: "Book the free 10-minute setup call: a real person from ANSR rings the caller back.",
      parameters: obj({
        name: str("The caller's name."),
        business: str("Their business name, if they gave it."),
        trade: str("What kind of business it is (garage, dentist, plumber…)."),
        callback_number: str("The number to ring, only if different from the one they're calling from."),
        when: str("When they'd like the call, in plain words (e.g. 'within the hour', 'tomorrow at 10am'). Weekdays 9am to 9pm only."),
        notes: str("Anything the support person should know, in one short line."),
      }, ["name", "when"]),
    },
    {
      type: "function", name: "end_call",
      description: "Hang up. Only after you have asked if there's anything else, they said no, and you said goodbye.",
      parameters: obj({}),
    },
  ];
}

export async function runTool(s: CallState, name: string, args: Record<string, any>, deps: Deps): Promise<{ output: unknown; after?: After }> {
  if (s.mode === "inbound" && isDemo(s.ctx) && !DEMO_TOOLS.has(name)) return { output: { error: `${name} isn't available on this line.` } };
  const { store, config } = deps;
  const callerPhone = () => toE164(args.customer_phone || args.callback_number) ?? s.callerNumber;
  const addDetails = (d: unknown) => {
    if (d && typeof d === "object") for (const [k, v] of Object.entries(d)) if (v != null && String(v).trim()) s.details[String(k).slice(0, 40)] = String(v).slice(0, 200);
  };

  switch (name) {
    case "check_availability": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(args.date))) return { output: { error: "date must be YYYY-MM-DD" } };
      const { from, to } = localDay(args.date);
      const [booked, busy] = await Promise.all([
        store.bookingsBetween(s.businessId, from, to),
        s.ctx.googleConnected ? store.googleBusy(s.businessId, from, to) : Promise.resolve([]),
      ]);
      const kb = readableKb(s.ctx.business.trade, s.ctx.kbData as Record<string, unknown> | null);
      const hhmm = (d: string) => utcToLocal(d).slice(11);
      return {
        output: {
          date: args.date,
          opening_hours: kb.business["Opening hours"] || "not given",
          booking_hours: kb.calendar.booking_hours || "same as opening hours",
          gap_between_bookings: kb.calendar.gap_between_bookings || "none",
          already_booked: [
            ...booked.filter((b) => b.starts_at < to.toISOString()).map((b) => ({ from: hhmm(b.starts_at), to: b.ends_at ? hhmm(b.ends_at) : null })),
            ...busy.map((b) => ({ from: hhmm(b.start), to: hhmm(b.end) })),
          ],
          note: "Offer times inside the hours that don't overlap anything already booked.",
        },
      };
    }

    case "book_appointment": {
      let start: Date;
      try { start = localToUtc(String(args.start)); } catch { return { output: { error: "start must be YYYY-MM-DDTHH:MM" } }; }
      if (start.getTime() < Date.now() - 5 * 60_000) return { output: { error: "That time has already passed." } };
      const mins = Math.min(Math.max(Number(args.duration_minutes) || 30, 5), 600);
      const end = new Date(start.getTime() + mins * 60_000);
      const { from, to } = localDay(utcToLocal(start));
      const [booked, busy] = await Promise.all([
        store.bookingsBetween(s.businessId, from, to),
        s.ctx.googleConnected ? store.googleBusy(s.businessId, from, to) : Promise.resolve([]),
      ]);
      const clash = [...booked.map((b) => ({ a: b.starts_at, b: b.ends_at ?? new Date(new Date(b.starts_at).getTime() + 30 * 60_000).toISOString() })),
        ...busy.map((b) => ({ a: b.start, b: b.end }))]
        .some((x) => new Date(x.a) < end && new Date(x.b) > start);
      if (clash) return { output: { error: "That time is already taken. Offer another time." } };
      const name = String(args.customer_name || s.callerName || "Caller").slice(0, 120);
      s.callerName = s.callerName ?? name;
      addDetails(args.details);
      const status = s.can.confirmBookings ? "confirmed" : "pending";
      const id = await store.insertBooking({
        business_id: s.businessId, call_id: s.callId, customer_name: name, customer_phone: callerPhone(),
        service: String(args.service).slice(0, 200), starts_at: start.toISOString(), ends_at: end.toISOString(),
        status, calendar: "ansr", details: args.details && typeof args.details === "object" ? args.details : {},
      });
      setOutcome(s, "booked");
      const confirmTo = cleanEmail(args.email);
      if (confirmTo) s.callerEmail = confirmTo;
      s.booked = { id, service: String(args.service).slice(0, 200), start: start.toISOString(), pending: status === "pending" };
      s.details["Booking"] = `${args.service}, ${spoken(start)}${status === "pending" ? " (to confirm)" : ""}`;
      s.notes.push(`${status === "pending" ? "Booking request" : "Booked"}: ${args.service} for ${name}, ${spoken(start)}.`);
      return {
        output: {
          ok: true, booking_id: id, status, when: spoken(start),
          say: status === "pending" ? "Tell them the team will confirm the time shortly." : "Confirm the booking back to them.",
        },
      };
    }

    case "add_to_booking": {
      const id = typeof args.booking_id === "string" && /^[0-9a-f-]{36}$/i.test(args.booking_id) ? args.booking_id : s.booked?.id;
      if (!id) return { output: { error: "No booking on this call yet. Book them in first, or take a message." } };
      const b = await store.booking(id);
      if (!b || b.business_id !== s.businessId) return { output: { error: "Booking not found." } };
      const phone = callerPhone();
      if (id !== s.booked?.id && b.customer_phone && phone && b.customer_phone !== phone) {
        return { output: { error: "That booking was made with a different number. Take a message instead." } };
      }
      const note = String(args.note ?? "").trim().slice(0, 300);
      const merged: Record<string, string> = { ...((b.details as Record<string, string> | null) ?? {}) };
      if (args.details && typeof args.details === "object") {
        for (const [k, v] of Object.entries(args.details)) if (v != null && String(v).trim()) merged[String(k).slice(0, 40)] = String(v).slice(0, 200);
      }
      // "notes" is the same field the owner types into on the dashboard calendar, so it shows there.
      if (note) merged.notes = merged.notes ? `${merged.notes} ${note}`.slice(0, 600) : note;
      await store.updateBooking(b.id, { details: merged });
      addDetails(args.details);
      if (note) s.notes.push(`Added to booking: ${note}`);
      return { output: { ok: true, say: "Tell them it's on their booking so the team sees it before they come in." } };
    }

    case "find_my_bookings": {
      const phone = callerPhone();
      if (!phone) return { output: { bookings: [], note: "Ask for the phone number the booking was made with." } };
      const rows = await store.upcomingBookingsFor(s.businessId, phone);
      return { output: { bookings: rows.map((b: BookingRow) => ({ booking_id: b.id, name: b.customer_name, service: b.service, when: spoken(b.starts_at), status: b.status })) } };
    }

    case "change_booking": {
      const b = await store.booking(String(args.booking_id));
      if (!b || b.business_id !== s.businessId) return { output: { error: "Booking not found." } };
      const phone = callerPhone();
      if (s.mode !== "reminder" && b.customer_phone && phone && b.customer_phone !== phone) {
        return { output: { error: "That booking was made with a different number. Take a message instead." } };
      }
      if (args.action === "cancel") {
        await store.updateBooking(b.id, { status: "cancelled" });
        s.notes.push(`Cancelled: ${b.service ?? "booking"} on ${spoken(b.starts_at)}.`);
        setOutcome(s, "message");
        return { output: { ok: true, cancelled: spoken(b.starts_at) } };
      }
      let start: Date;
      try { start = localToUtc(String(args.new_start)); } catch { return { output: { error: "new_start must be YYYY-MM-DDTHH:MM" } }; }
      const len = b.ends_at ? new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime() : 30 * 60_000;
      const end = new Date(start.getTime() + len);
      const { from, to } = localDay(utcToLocal(start));
      const others = (await store.bookingsBetween(s.businessId, from, to)).filter((x) => x.id !== b.id);
      if (others.some((x) => new Date(x.starts_at) < end && new Date(x.ends_at ?? x.starts_at).getTime() + (x.ends_at ? 0 : 30 * 60_000) > start.getTime())) {
        return { output: { error: "That time is already taken. Offer another time." } };
      }
      await store.updateBooking(b.id, { starts_at: start.toISOString(), ends_at: end.toISOString(), status: s.can.confirmBookings ? "confirmed" : "pending" });
      s.notes.push(`Moved ${b.service ?? "booking"} to ${spoken(start)}.`);
      setOutcome(s, "booked");
      return { output: { ok: true, moved_to: spoken(start) } };
    }

    case "take_message": {
      const kind = ["quote", "order"].includes(args.kind) ? args.kind : "message";
      if (args.caller_name) s.callerName = String(args.caller_name).slice(0, 120);
      const cb = toE164(args.callback_number);
      if (cb && cb !== s.callerNumber) s.details["Call back on"] = cb;
      addDetails(args.details);
      s.notes.push(`${kind === "quote" ? "Quote request" : kind === "order" ? "Order" : "Message"}: ${String(args.message).slice(0, 400)}`);
      setOutcome(s, kind);
      return { output: { ok: true, say: "Tell them the team will get back to them." } };
    }

    case "flag_urgent": {
      if (args.caller_name) s.callerName = String(args.caller_name).slice(0, 120);
      const cb = toE164(args.callback_number);
      if (cb && cb !== s.callerNumber) s.details["Call back on"] = cb;
      addDetails(args.details);
      s.urgent = true;
      setOutcome(s, "urgent");
      const reason = String(args.reason).slice(0, 300);
      s.notes.unshift(`URGENT: ${reason}`);
      // Show it on the dashboard now, not when the call ends.
      await store.updateCall(s.callId, { urgent: true, outcome: "urgent", summary: reason, caller_name: s.callerName, details: s.details });
      return { output: { ok: true, say: "Tell them the owner has been alerted and will call back as soon as possible." } };
    }

    case "take_payment": {
      const p = s.can.payments;
      if (!p) return { output: { error: "Card payments aren't available. Don't take payment." } };
      const cents = args.kind === "deposit" ? p.depositCents : Math.round(Number(args.amount_euro) * 100);
      if (!Number.isFinite(cents) || cents < 100 || cents > 500_000) return { output: { error: "No valid amount. Don't take payment." } };
      const email = cleanEmail(args.email);
      if (args.email && !email) return { output: { error: "That email doesn't look right. Spell it back to them and check it, or carry on without a receipt." } };
      const id = await store.createCallPayment({
        p_business: s.businessId, p_amount_cents: cents, p_kind: args.kind === "full" ? "full" : "deposit",
        p_description: String(args.description || "Payment").slice(0, 200), p_caller_name: s.callerName, p_caller_phone: s.callerNumber,
        p_booking: typeof args.booking_id === "string" && /^[0-9a-f-]{36}$/i.test(args.booking_id) ? args.booking_id : null,
        p_caller_email: email,
        p_call: s.callId, p_resume_url: `${config.publicUrl}/twilio/resume?call=${s.callId}&t=${sign(config.secret, `resume:${s.callId}`)}`,
      });
      s.paymentPending = true;
      s.notes.push(`Card payment of €${(cents / 100).toFixed(2)} started${email ? `, receipt to ${email}` : ""}.`);
      return {
        output: { ok: true, say: "Nothing more: they are being put through to the keypad now." },
        after: { payment: { url: `${config.supabaseUrl}/functions/v1/phone-pay?step=start&p=${id}` } },
      };
    }

    case "reminder_result": {
      const b = s.reminderBooking;
      if (!s.reminderId || !b) return { output: { error: "Not a reminder call." } };
      const result = String(args.result);
      let note = String(args.note ?? "").slice(0, 200) || null;
      if (result === "cancelled") {
        await store.updateBooking(b.id, { status: "cancelled" });
      } else if (result === "rescheduled") {
        let start: Date;
        try { start = localToUtc(String(args.new_start)); } catch { return { output: { error: "new_start must be YYYY-MM-DDTHH:MM" } }; }
        const old = await store.booking(b.id);
        const len = old?.ends_at ? new Date(old.ends_at).getTime() - new Date(old.starts_at).getTime() : 30 * 60_000;
        const { from, to } = localDay(utcToLocal(start));
        const end = new Date(start.getTime() + len);
        const others = (await store.bookingsBetween(s.businessId, from, to)).filter((x) => x.id !== b.id);
        if (others.some((x) => new Date(x.starts_at) < end && (x.ends_at ? new Date(x.ends_at) : new Date(new Date(x.starts_at).getTime() + 30 * 60_000)) > start)) {
          return { output: { error: "That time is already taken. Offer another time." } };
        }
        await store.updateBooking(b.id, { starts_at: start.toISOString(), ends_at: end.toISOString() });
        note = `Moved to ${spoken(start)}${note ? `. ${note}` : ""}`;
      }
      const status = ["confirmed", "cancelled", "rescheduled", "no_answer"].includes(result) ? result : "confirmed";
      await store.updateReminder(s.reminderId, { status, outcome_note: note, call_id: s.callId });
      s.reminderDone = true;
      s.notes.push(`Reminder call: ${status.replace("_", " ")}${note ? ` (${note})` : ""}.`);
      setOutcome(s, status === "rescheduled" ? "booked" : "answered");
      return { output: { ok: true } };
    }

    case "request_setup_call": {
      const who = String(args.name ?? "").trim().slice(0, 120);
      if (!who) return { output: { error: "Ask for their name first." } };
      const number = toE164(args.callback_number) ?? s.callerNumber;
      if (!number) return { output: { error: "Their number is hidden: ask for the best number to ring and read it back." } };
      const when = String(args.when ?? "").trim().slice(0, 120) || "As soon as possible";
      s.callerName = who;
      const details: Record<string, string> = { "Ring back on": number, When: when };
      if (args.business) details.Business = String(args.business).slice(0, 120);
      if (args.trade) details.Trade = String(args.trade).slice(0, 80);
      if (args.notes) details.Notes = String(args.notes).slice(0, 300);
      Object.assign(s.details, details);
      s.notes.push(`Free setup call requested: ring ${who} on ${number}, ${when}.`);
      setOutcome(s, "message");
      // Staff get it in master control → Setup calls, with a phone alert (sent by the database).
      await deps.store.insertSetupCall({
        name: who, phone: number, preferred: when, source: "demo line",
        business_name: details.Business ?? null, trade: details.Trade ?? null, staff_note: details.Notes ?? null,
      });
      return { output: { ok: true, say: "Tell them a real person from ANSR will ring them then; it's free and takes about 10 minutes." } };
    }

    case "end_call":
      return { output: { ok: true }, after: { hangup: true } };

    default:
      return { output: { error: `Unknown tool ${name}` } };
  }
}
