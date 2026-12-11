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
            reminderId: r.id, reminderBooking: { id: booking.id, customer_name: booking.customer_name, service: booking.service, starts_at: booking.starts_at },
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
            log(callId, "reminder call failed to start", e);
            await store.updateCall(callId, { outcome: "missed", summary: "Reminder call couldn't be placed." });
            await settleUnansweredReminder(r.id, r.business_id, store, "failed", callId, r.attempts);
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
