// ANSR voice server: start here.
import { loadConfig } from "./config.ts";
import { startTranslationLoop } from "./i18n.ts";
import { startNotifyLoop } from "./notify.ts";
import { startOutreachLoop } from "./outreach.ts";
import { startRecordingCleanup } from "./recordings-cleanup.ts";
import { startReminderLoop } from "./reminders.ts";
import { createServer } from "./server.ts";
import { calls } from "./state.ts";
import { startWeeklySiteLoop } from "./site-weekly.ts";
import { supabaseStore } from "./store.ts";
import { twilioPhone } from "./twilio.ts";

const config = loadConfig();
const log = (...a: unknown[]) => console.log(new Date().toISOString(), ...a.map((x) => (x instanceof Error ? x.message : x)));
const deps = {
  config,
  store: supabaseStore(config.supabaseUrl, config.supabaseServiceKey),
  phone: twilioPhone(config.twilioSid, config.twilioToken),
  log,
};

const { server, newState } = createServer(deps);
server.listen(config.port, () => log(`ANSR voice listening on :${config.port} as ${config.publicUrl}`));
const reminders = config.reminders ? startReminderLoop(deps, newState) : null;
if (process.env.SITE_WEEKLY !== "off") startWeeklySiteLoop(deps);
if (process.env.RECORDING_CLEANUP !== "off") startRecordingCleanup(deps);
const notify = process.env.NOTIFY !== "off" ? startNotifyLoop(deps) : null;
const i18n = process.env.SITE_TRANSLATE !== "off" ? startTranslationLoop(deps) : null;
const outreach = startOutreachLoop(config, log);

// On a new deploy Railway sends SIGTERM and routes new calls to the new server. Calls already
// in progress here carry on until they end (up to 15 minutes; see drainingSeconds in railway.json).
const DRAIN_MS = 15 * 60_000;
let draining = false;
for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, () => {
    if (draining) return;
    draining = true;
    reminders?.stop();
    notify?.stop();
    i18n?.stop();
    outreach?.stop();
    log(`${sig}: finishing ${calls.size()} live call(s) before closing`);
    server.close();
    const started = Date.now();
    const check = setInterval(() => {
      if (calls.size() === 0 || Date.now() - started > DRAIN_MS) {
        log("closing");
        clearInterval(check);
        setTimeout(() => process.exit(0), 3_000); // let the last call's save finish
      }
    }, 1_000);
  });
}
