// Elite reminder calls. The database queues them (reminder_calls); this loop rings each one
// when it's due, from the business's own ANSR number.
import { settleUnansweredReminder } from "./finish.ts";
import { sign } from "./security.ts";
import type { Deps } from "./session.ts";
import { type CallState, calls } from "./state.ts";

export function startReminderLoop(deps: Deps, newState: (b: any) => CallState) {
  const { config, store, phone, log } = deps;
  let busy = false;

  async function tick() {
    if (busy) return;
    busy = true;
    try {
      for (const r of await store.claimDueReminders(5)) {
        try {
          const [booking, ctx, num, answering, room] = await Promise.all([
            store.booking(r.booking_id), store.context(r.business_id), store.businessNumber(r.business_id), store.canAnswer(r.business_id),
            store.canCallOut(r.business_id),
          ]);
          const tooLate = !booking || booking.status === "cancelled" || new Date(booking.starts_at).getTime() < Date.now() + 30 * 60_000;
          if (tooLate || !ctx || !num || answering === "off" || !room) {
            const why = tooLate ? "Booking too soon or cancelled"
              : !room ? "No reminder minutes or credit left: top up to restart reminder calls"
              : "Business not taking calls";
            await store.updateReminder(r.id, { status: "skipped", outcome_note: why });
            continue;
          }
          const callId = await store.createCall({
            business_id: r.business_id, phone_number_id: num.id, caller_number: r.customer_phone, direction: "outbound",
            caller_name: booking.customer_name, started_at: new Date().toISOString(), duration_sec: 0,
            details: { Type: "Reminder call", Booking: booking.service ?? "Appointment" },
          });
          const t = sign(config.secret, `reminder:${callId}`);
          const s = newState({
            callId, callSid: "", mode: "reminder", businessId: r.business_id, ctx, answering: "full",
            callerNumber: r.customer_phone, callerName: booking.customer_name,
            reminderId: r.id, reminderBooking: { id: booking.id, customer_name: booking.customer_name, service: booking.service, starts_at: booking.starts_at, notes: bookingNotes(booking) },
          });
          calls.set(s);
          try {
            s.callSid = await phone.dial({
              to: r.customer_phone, from: num.e164,
              url: `${config.publicUrl}/twilio/reminder?call=${callId}&t=${t}`,
              statusCallback: `${config.publicUrl}/twilio/reminder-status?call=${callId}&t=${t}&a=${r.attempts}`,
            });
            log(callId, "reminder call placed", r.id);
          } catch (e) {
            calls.drop(callId);
            const why = e instanceof Error ? e.message : String(e);
            log(callId, "reminder call failed to start", why);
            await store.updateCall(callId, { outcome: "missed", summary: "Reminder call couldn't be placed." });
            await settleUnansweredReminder(r.id, r.business_id, store, "failed", callId, r.attempts);
            // Keep the phone company's reason for ANSR staff (not shown to the business).
            await store.updateReminder(r.id, { error: why.slice(0, 500) }).catch(() => null);
          }
        } catch (e) {
          log("reminders", r.id, e);
          await store.updateReminder(r.id, { status: "failed", outcome_note: "Error placing the call" }).catch(() => null);
        }
      }
    } catch (e) {
      log("reminders", "tick failed", e);
    } finally {
      busy = false;
    }
  }

  const timer = setInterval(() => void tick(), config.reminderPollMs);
  return { tick, stop: () => clearInterval(timer) };
}

/** What the customer said when they booked (the call's summary and notes, and the booking's own details), for the reminder call. */
export function bookingNotes(b: { details?: Record<string, unknown> | null; bookedOnCall?: { summary: string | null; details: Record<string, unknown> | null } }): string {
  const lines: string[] = [];
  if (b.bookedOnCall?.summary) lines.push(b.bookedOnCall.summary);
  const seen = new Set<string>();
  for (const d of [b.details ?? {}, b.bookedOnCall?.details ?? {}]) {
    for (const [k, v] of Object.entries(d)) {
      if (v === null || v === "" || typeof v === "object" || /^(type|phone|booking|service|collection|what ansr did)$/i.test(k)) continue;
      const line = `${k.replace(/_/g, " ")}: ${String(v)}`;
      if (seen.has(line.toLowerCase())) continue;
      seen.add(line.toLowerCase());
      lines.push(line);
    }
  }
  return lines.join("\n").slice(0, 1500);
}
