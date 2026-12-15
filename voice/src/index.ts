// ANSR voice server: start here.
import { loadConfig } from "./config.ts";
import { startNotifyLoop } from "./notify.ts";
import { startRecordingCleanup } from "./recordings-cleanup.ts";
import { startReminderLoop } from "./reminders.ts";
import { createServer } from "./server.ts";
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
if (config.reminders) startReminderLoop(deps, newState);
if (process.env.SITE_WEEKLY !== "off") startWeeklySiteLoop(deps);
if (process.env.RECORDING_CLEANUP !== "off") startRecordingCleanup(deps);
if (process.env.NOTIFY !== "off") startNotifyLoop(deps);

for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, () => {
    log(`${sig}: closing`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
