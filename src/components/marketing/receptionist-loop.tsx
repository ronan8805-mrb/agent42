import { useEffect, useRef, useState } from "react";

const LINES = [
  { side: "agent", start: 0, end: 3, text: "Hello, this is Marion Square Dental. How can I help you?" },
  { side: "customer", start: 3.5, end: 7, text: "Hi, I need to take in me back molar. I’m in awful pain." },
  { side: "agent", start: 7.5, end: 12, text: "Sorry to hear that. Earliest routine slots tomorrow at eleven." },
  { side: "customer", start: 12.5, end: 16, text: "Tomorrow doesn’t suit. I really need it ASAP." },
  { side: "agent", start: 16.5, end: 22, text: "Let me check… a cancellation just opened today at 4:15. Can you make it?" },
  { side: "customer", start: 22.5, end: 25, text: "4:15 works. Declan Walsh." },
  { side: "agent", start: 25.5, end: 30, text: "Confirming emergency check-up today at 4:15 for Declan Walsh." },
  { side: "customer", start: 30.5, end: 32, text: "declan.walsh@gmail.com" },
  { side: "agent", start: 32.5, end: 36, text: "Perfect. Confirmation sent. See you at 4:15." },
];

function ComputerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

function FaceIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5" />
    </svg>
  );
}

export function ReceptionistLoop() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(-1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      const t = a.currentTime;
      const idx = LINES.findIndex((l) => t >= l.start && t < l.end);
      if (idx >= 0) setCurrent(idx);
    };
    const onEnd = () => {
      setPlaying(false);
      setDone(true);
    };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current && current >= 0) {
      const el = scrollRef.current.querySelector(`[data-idx="${current}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [current]);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      if (done) {
        a.currentTime = 0;
        setDone(false);
        setCurrent(-1);
      }
      void a.play();
      setPlaying(true);
    }
  }

  const visible = current < 0 ? [] : LINES.slice(0, current + 1);

  return (
    <div className="relative mx-auto w-full max-w-md">
      <audio ref={audioRef} src="/demo-dentist.wav" preload="metadata" />
      <div className="rounded-2xl bg-white/5 backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className={`size-1.5 rounded-full ${playing ? "bg-emerald-400" : "bg-white/30"}`} />
            <span className="text-[11px] font-medium tracking-wide text-white/60 uppercase">
              {playing ? "Live" : "Demo"}
            </span>
          </div>
          <button
            type="button"
            onClick={toggle}
            className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-ink"
          >
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <div
          ref={scrollRef}
          className="flex max-h-64 flex-col gap-2.5 overflow-y-auto px-4 pb-3"
        >
          {visible.map((line, idx) => {
            const isAgent = line.side === "agent";
            const active = idx === current && playing;
            return (
              <div
                key={idx}
                data-idx={idx}
                className={`flex items-start gap-2.5 ${isAgent ? "" : "flex-row-reverse"}`}
              >
                <div className={`grid size-7 shrink-0 place-items-center rounded-full ${isAgent ? "bg-[#0F766E] text-white" : "bg-[#F5C518] text-ink"}`}>
                  {isAgent ? <ComputerIcon /> : <FaceIcon />}
                </div>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm leading-snug ${
                    isAgent
                      ? active ? "bg-[#0F766E] text-white" : "bg-white/10 text-white/80"
                      : active ? "bg-[#F5C518] text-ink" : "bg-white/5 text-white/70"
                  }`}
                >
                  {line.text}
                </div>
              </div>
            );
          })}
          {visible.length === 0 && (
            <p className="py-8 text-center text-sm text-white/40">Press play to hear the call.</p>
          )}
        </div>
        {done && (
          <p className="border-t border-white/10 px-4 py-3 text-center text-xs text-white/50">
            Full transcript sent to your dashboard.
          </p>
        )}
      </div>
    </div>
  );
}


export { ReceptionistLoop as LiveCallDemo };
\nexport { LiveCallDemo };\nexport function LiveCallDemo(props: any) { return null; }\n