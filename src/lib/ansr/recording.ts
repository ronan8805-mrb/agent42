// Call recordings play from ansrmycall.com (/recordings/…), which fetches them from the voice server,
// so customers never see another web address. One shared player: starting a call stops the last one.

const VOICE_RECORDINGS = /^https?:\/\/[^/]+\/recordings\/(RE[0-9a-f]{32}\.mp3)(\?.*)?$/i;

/** The voice server's recording link → the same recording on our own site. Other links are left alone. */
export function recordingSrc(url: string | null | undefined): string {
  if (!url) return "";
  const m = url.match(VOICE_RECORDINGS);
  return m ? `/recordings/${m[1]}${m[2] ?? ""}` : url;
}

let player: HTMLAudioElement | null = null;
let playingKey: string | null = null;

/** Play or pause a call's recording in the page. `onChange` hears which call is playing (or null). */
export function toggleRecording(key: string, url: string, onChange: (key: string | null) => void) {
  if (typeof window === "undefined") return;
  if (!player) player = new Audio();
  if (playingKey === key && !player.paused) {
    player.pause();
    playingKey = null;
    onChange(null);
    return;
  }
  player.pause();
  player.src = recordingSrc(url);
  playingKey = key;
  player.onended = () => { playingKey = null; onChange(null); };
  player.onerror = () => { playingKey = null; onChange(null); };
  void player.play().then(() => onChange(key)).catch(() => { playingKey = null; onChange(null); });
}
