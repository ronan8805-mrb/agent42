import { useEffect, useRef, useState } from "react";

const LINES = [
  { t: 0, side: "agent", text: "Hello, this is Marion Square Dental. How can I help you?" },
  { t: 3, side: "customer", text: "Hi — I have a fierce pain in me back molar." },
  { t: 6, side: "agent", text: "Sorry to hear that. Earliest routine slot is tomorrow at eleven." },
  { t: 11, side: "customer", text: "Tomorrow doesn’t suit. I’m in awful pain. I need it ASAP." },
  { t: 15, side: "agent", text: "Let me see… a cancellation just opened today at quarter past four. Can you make it?" },
  { t: 22, side: "customer", text: "Quarter past four works. Declan Walsh." },
  { t: 24, side: "agent", text: "Confirmed, Declan. Emergency check-up today at 16:15. Email for confirmation?" },
  { t: 30, side: "customer", text: "declan.walsh@gmail.com. Thanks so much." },
  { t: 33, side: "agent", text: "No problem at all, Declan. Have a good day." },
] as const;

export function ReceptionistLoop() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [bars, setBars] = useState([0.3, 0.5, 0.4, 0.6, 0.35]);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const onTime = () => setTime(el.currentTime);
    const onEnd = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnd);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnd);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setBars(Array.from({ length: 5 }, () => 0.25 + Math.random() * 0.75));
    }, 140);
    return () => window.clearInterval(id);
  }, [playing]);

  const current = [...LINES].reverse().find((l) => time >= l.t) ?? LINES[0];
  const mm = String(Math.floor(time / 60));
  const ss = String(Math.floor(time % 60)).padStart(2, "0");

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <audio ref={audio} src="/demo-dentist.wav" preload="metadata" />
      <div className="overflow-hidden rounded-[28px] bg-ink text-paper shadow-[0_28px_70px_-18px_rgba(0,0,0,0.55)]">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="rounded-full bg-[#F5C518] px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-ink uppercase">
            Live demo
          </span>
          <span className="tabular text-[11px] font-medium text-paper/50">{mm}:{ss}</span>
        </div>

        <div className="grid grid-cols-2 gap-4 px-5 pt-6">
          <Speaker name="ANSR" role="Agent" active={playing && current.side === "agent"} bars={bars} tone="agent" />
          <Speaker name="Declan" role="Caller" active={playing && current.side === "customer"} bars={bars} tone="customer" />
        </div>

        <div className="mx-5 mt-5 min-h-[88px] rounded-2xl bg-paper/5 px-4 py-3">
          <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-paper/40">
            {current.side === "agent" ? "ANSR" : "Declan"}
          </p>
          <p className="mt-1 text-sm leading-snug">{current.text}</p>
        </div>

        <div className="flex items-center justify-between px-5 py-4">
          <button type="button" onClick={toggle} className="rounded-full bg-[#F5C518] px-4 py-2 text-sm font-semibold text-ink">
            {playing ? "Pause" : "Play the call"}
          </button>
          <p className="text-[10px] tracking-[0.16em] text-[#F5C518] uppercase">Marion Square Dental</p>
        </div>
      </div>
    </div>
  );
}

function Speaker({
  name,
  role,
  active,
  bars,
  tone,
}: {
  name: string;
  role: string;
  active: boolean;
  bars: number[];
  tone: "agent" | "customer";
}) {
  const color = tone === "agent" ? "#0F766E" : "#E85D4C";
  return (
    <div className={`rounded-2xl border px-3 py-3 transition ${active ? "border-paper/30 bg-paper/5" : "border-paper/10"}`}>
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-full text-[11px] font-bold text-paper" style={{ background: color }}>
          {name.slice(0, 1)}
        </span>
        <div>
          <p className="text-sm font-medium">{name}</p>
          <p className="text-[10px] uppercase tracking-wide text-paper/40">{role}</p>
        </div>
      </div>
      <div className="mt-3 flex h-8 items-end gap-1">
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-1.5 rounded-full transition-all"
            style={{
              height: active ? `${8 + h * 22}px` : "6px",
              background: active ? color : "rgba(247,244,239,0.18)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
