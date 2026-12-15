// Call recordings play from ansrmycall.com (/recordings/…), which fetches them from the voice server,
// so customers never see another web address. Each play asks for a link that lasts an hour.
// One shared player: starting a call stops the last one.

const VOICE_RECORDINGS = /^https?:\/\/[^/]+\/recordings\/(RE[0-9a-f]{32}\.mp3)(\?.*)?$/i;

/** The voice server's recording link → the same recording on our own site. Other links are left alone. */
export function recordingSrc(url: string | null | undefined): string {
  if (!url) return "";
  const m = url.match(VOICE_RECORDINGS);
  return m ? `/recordings/${m[1]}${m[2] ?? ""}` : url;
}

const VOICE_URL = (import.meta.env.VITE_VOICE_URL as string | undefined) || "https://agent42-production.up.railway.app";

/** A playback link for a call's recording that works for an hour (asked for with the signed-in session). */
export async function recordingLink(callId: string): Promise<string | null> {
  const { supabase } = await import("@/lib/supabase");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  try {
    const r = await fetch(`${VOICE_URL}/recordings/link`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ call_id: callId }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { path?: string };
    return j.path ?? null;
  } catch {
    return null;
  }
}

let player: HTMLAudioElement | null = null;
let playingKey: string | null = null;

/** Play or pause a call's recording in the page. `onChange` hears which call is playing (or null). */
export async function toggleRecording(key: string, callId: string, onChange: (key: string | null) => void) {
  if (typeof window === "undefined") return;
  if (!player) player = new Audio();
  if (playingKey === key && !player.paused) {
    player.pause();
    playingKey = null;
    onChange(null);
    return;
  }
  player.pause();
  const link = await recordingLink(callId);
  if (!link) {
    onChange(null);
    return;
  }
  player.src = link;
  playingKey = key;
  player.onended = () => { playingKey = null; onChange(null); };
  player.onerror = () => { playingKey = null; onChange(null); };
  void player.play().then(() => onChange(key)).catch(() => { playingKey = null; onChange(null); });
}
