import { useEffect, useRef, useState } from "react";

const LINES = [
  { side: "agent", text: "Hello, this is Marion Square Dental. How can I help you?" },
  { side: "customer", text: "Hi, I need to take in me back molar. I’m in awful pain." },
  { side: "agent", text: "Sorry to hear that. Earliest routine slots tomorrow at eleven." },
  { side: "customer", text: "Tomorrow doesn’t suit. I really need it ASAP." },
  { side: "agent", text: "Let me see… a cancellation just opened today at quarter past four. Can you make it?" },
  { side: "customer", text: "Quarter past four works. Declan Walsh." },
  { side: "agent", text: "Confirm, Declan. Emergency check-up today at quarter past four. Email for confirmation?" },
  { side: "customer", text: "Declan.walsh@gmail.com" },
  { side: "agent", text: "Thanks so much. Have a good day." },
] as const;

export function LiveCallDemo() {
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const audio = new Audio("/audio/dentist-demo.wav");
    audioRef.current = audio;
    const onTime = () => {
      const t = audio.currentTime;
      let next = -1;
      if (t >= 0) next = 0;
      if (t >= 6) next = 1;
      if (t >= 10) next = 2;
      if (t >= 14) next = 3;
      if (t >= 20) next = 4;
      if (t >= 24) next = 5;
      if (t >= 29) next = 6;
      if (t >= 31) next = 7;
      if (t >= 34) next = 8;
      setActive(next);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", () => setPlaying(false));
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current && active >= 0) {
      const el = scrollRef.current.children[active] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [active]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play();
      setPlaying(true);
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Live call · Marion Square Dental
        </div>
        <button
          onClick={toggle}
          className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white hover:bg-white/20"
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>

      <div
        ref={scrollRef}
        className="max-h-72 space-y-3 overflow-y-auto pr-1 scrollbar-thin"
      >
        {LINES.map((line, i) => (
          <div
            key={i}
            className={`flex items-start gap-2.5 transition-all duration-300 ${
              line.side === "agent" ? "justify-start" : "justify-end"
            } ${i <= active ? "opacity-100" : "opacity-0 pointer-events-none"}`}
          >
            {line.side === "agent" ? (
              <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-zinc-800 text-xs">
                💻
              </div>
            ) : null}
            <div
              className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-snug ${
                line.side === "agent"
                  ? "bg-zinc-800/80 text-zinc-100"
                  : "bg-emerald-600/90 text-white"
              }`}
            >
              {line.text}
            </div>
            {line.side === "customer" ? (
              <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-zinc-800 text-xs">
                👤
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-zinc-500">
        Full transcript sent to your dashboard
      </p>
    </div>
  );
}
