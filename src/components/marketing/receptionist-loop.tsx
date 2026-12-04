import { useEffect, useRef, useState } from "react";

const LINES = [
  { side: "agent", start: 0, end: 2, text: "Hello, this is Marion Square Dental. How can I help you?" },
  { side: "customer", start: 3, end: 6, text: "Hi, I need to get a back molar looked at. I’m in a lot of pain." },
  { side: "agent", start: 6, end: 10, text: "Sorry to hear that. Earliest routine slot is tomorrow at 11." },
  { side: "customer", start: 11, end: 14, text: "Tomorrow doesn’t suit. I really need it as soon as possible." },
  { side: "agent", start: 15, end: 21, text: "Let me check… a cancellation just opened today at 4:15. Can you make it?" },
  { side: "customer", start: 22, end: 24, text: "4:15 works. Declan Walsh." },
  { side: "agent", start: 24, end: 29, text: "Confirming emergency check-up today at 4:15 for Declan Walsh." },
  { side: "customer", start: 30, end: 31, text: "declan.walsh@gmail.com" },
  { side: "agent", start: 32, end: 35, text: "Perfect. Confirmation sent. See you at 4:15." },
];

export function ReceptionistLoop() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      const t = a.currentTime;
      setTime(t);
      const idx = LINES.findIndex((l) => t >= l.start && t < l.end);
      if (idx >= 0) setCurrent(idx);
    };
    const onEnd = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      void a.play();
      setPlaying(true);
    }
  }

  const visible = LINES.slice(0, Math.max(current + 1, 1));

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <audio ref={audioRef} src="/demo-dentist.wav" preload="metadata" />
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A0B] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
        {/* header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className={`size-2 rounded-full ${playing ? "bg-emerald-400 animate-pulse" : "bg-white/30"}`} />
            <span className="text-xs font-medium tracking-[0.14em] text-white/70 uppercase">
              {playing ? "Live call" : "Demo call"}
            </span>
          </div>
          <span className="text-xs text-white/40">Marion Square Dental</span>
        </div>

        {/* transcript */}
        <div className="flex min-h-[380px] flex-col gap-3 px-5 py-6">
          {visible.map((line, idx) => {
            const isAgent = line.side === "agent";
            const active = idx === current && playing;
            return (
              <div
                key={idx}
                className={`flex ${isAgent ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isAgent
                      ? active
                        ? "bg-[#0F766E] text-white"
                        : "bg-white/10 text-white/90"
                      : active
                        ? "bg-[#F5C518] text-ink"
                        : "bg-white/5 text-white/70"
                  }`}
                >
                  <p className="mb-1 text-[10px] font-semibold tracking-wide uppercase opacity-60">
                    {isAgent ? "ANSR" : "Declan"}
                  </p>
                  {line.text}
                </div>
              </div>
            );
          })}
        </div>

        {/* footer */}
        <div className="flex items-center justify-between border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-ink"
          >
            <span className={`size-2 rounded-full ${playing ? "bg-ink" : "bg-emerald-500"}`} />
            {playing ? "Pause" : "Play demo"}
          </button>
          <span className="text-xs tabular-nums text-white/40">
            {Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, "0")} / 0:36
          </span>
        </div>
      </div>
    </div>
  );
}
