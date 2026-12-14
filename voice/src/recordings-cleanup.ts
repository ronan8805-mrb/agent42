// Deletes call recordings from Twilio once they pass the business's retention period (90 days
// unless ANSR staff changed it). The database clears its own copy each night; this makes sure
// Twilio's copy goes too, as the privacy policy says.
import type { Deps } from "./session.ts";

const DAY = 86400_000;
/** Shortest retention a business can have. Recordings younger than this are never touched. */
const MIN_DAYS = 30;

export async function deleteExpiredRecordings(deps: Pick<Deps, "store" | "phone" | "log">, now = new Date()) {
  const { store, phone, log } = deps;
  const before = new Date(now.getTime() - MIN_DAYS * DAY).toISOString().slice(0, 10);
  const recs = await phone.listRecordingsBefore(before);
  let deleted = 0;
  for (const r of recs) {
    const ageDays = (now.getTime() - r.created.getTime()) / DAY;
    if (ageDays < MIN_DAYS) continue;
    const call = await store.recordingCall(r.sid);
    // A recording with no call (already cleared, or the account was deleted) is past every period.
    const days = call?.retentionDays ?? MIN_DAYS;
    const from = call ? new Date(call.startedAt) : r.created;
    if (now.getTime() - from.getTime() < days * DAY) continue;
    try {
      await phone.deleteRecording(r.sid);
      if (call) await store.updateCall(call.callId, { recording_url: null });
      deleted++;
    } catch (e) {
      log("recording delete failed", r.sid, (e as Error).message);
    }
  }
  if (deleted) log("old recordings deleted from Twilio:", deleted);
  return deleted;
}

export function startRecordingCleanup(deps: Pick<Deps, "store" | "phone" | "log">) {
  const run = () => deleteExpiredRecordings(deps).catch((e) => deps.log("recording cleanup", (e as Error).message));
  setTimeout(run, 5 * 60_000).unref();
  setInterval(run, DAY).unref();
}
