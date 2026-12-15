// Settings for the voice server, all from environment variables (see .env.example).

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}
const opt = (name: string, fallback: string) => process.env[name] || fallback;

export type Config = ReturnType<typeof loadConfig>;

export function loadConfig() {
  const publicUrl = need("PUBLIC_URL").replace(/\/+$/, ""); // https://voice.ansrmycall.com
  return {
    port: Number(opt("PORT", "8080")),
    publicUrl,
    wsUrl: publicUrl.replace(/^http/, "ws"),
    // Signs our own links (media stream, recordings). Any long random string.
    secret: need("VOICE_SECRET"),

    supabaseUrl: need("SUPABASE_URL"),
    supabaseServiceKey: need("SUPABASE_SERVICE_ROLE_KEY"),

    twilioSid: need("TWILIO_ACCOUNT_SID"),
    twilioToken: need("TWILIO_AUTH_TOKEN"),

    xaiKey: need("XAI_API_KEY"),
    xaiRealtimeUrl: opt("XAI_REALTIME_URL", "wss://api.x.ai/v1/realtime"),
    xaiVoiceModel: opt("XAI_VOICE_MODEL", "grok-voice-latest"),
    xaiVoice: opt("XAI_VOICE", "eve"),
    // ANSR's two Dublin voices (custom voice IDs from the xAI console); each business picks one.
    xaiVoiceFemale: opt("XAI_VOICE_FEMALE", opt("XAI_VOICE", "eve")),
    xaiVoiceMale: opt("XAI_VOICE_MALE", "leo"),
    xaiTextModel: opt("XAI_TEXT_MODEL", "grok-4.7"),
    // The website reader's model: the cheapest, quickest text model is plenty for pulling facts out of pages.
    xaiSiteModel: opt("XAI_SITE_MODEL", "grok-4.3"),

    // Cartesia voices (e.g. the Irish "Siobhan"), used instead of Grok's own voice for businesses
    // switched to it (businesses.voice_engine = 'cartesia'). No key: everyone stays on Grok's voice.
    cartesiaKey: opt("CARTESIA_API_KEY", ""),
    cartesiaUrl: opt("CARTESIA_URL", "wss://api.cartesia.ai/tts/websocket"),
    cartesiaVersion: opt("CARTESIA_VERSION", "2026-08-14"),
    cartesiaModel: opt("CARTESIA_MODEL", "sonic-3.6"),
    cartesiaVoiceFemale: opt("CARTESIA_VOICE_FEMALE", "d79d2b77-9192-4e10-9407-5d43ca034803"), // Siobhan, Irish
    cartesiaVoiceMale: opt("CARTESIA_VOICE_MALE", "15a13943-32a7-49a9-b944-d6062129c5a3"), // Cillian, Irish

    // Emails after calls (resend.com). No key: no emails, calls carry on as normal.
    resendKey: opt("RESEND_API_KEY", ""),
    emailFrom: opt("EMAIL_FROM", "no-reply@ansrmycall.com"),
    // ANSR staff alerts (new trials, payments, number problems).
    adminEmails: opt("ADMIN_EMAILS", "ronan.ansr@gmail.com").split(",").map((x) => x.trim()).filter(Boolean),
    // Where customers' replies to support emails land (the shared ANSR inbox).
    supportEmail: opt("SUPPORT_EMAIL", "ronanansr@gmail.com"),

    timezone: "Europe/Dublin",
    // Reminder calls: how often to look for due ones, and set false to switch them off.
    reminders: opt("REMINDERS", "on") !== "off",
    reminderPollMs: Number(opt("REMINDER_POLL_MS", "60000")),
    // Call limits, so a line left open or a bot on the other end can't run up the bill.
    maxCallMinutes: Number(opt("MAX_CALL_MINUTES", "30")),
    maxReminderMinutes: Number(opt("MAX_REMINDER_MINUTES", "8")),
    silenceHangupSec: Number(opt("SILENCE_HANGUP_SECONDS", "120")),
    // How long to wait for Grok to be ready before sending the caller to voicemail.
    aiReadyTimeoutMs: Number(opt("AI_READY_TIMEOUT_MS", "8000")),
  };
}
