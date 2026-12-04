import { useEffect, useRef, useState } from "react";

const LINES = [
  { side: "agent", text: "Hello, this is Marion Square Dental. How can I help you?", time: "0:01" },
  { side: "customer", text: "Hi, I need to take in me back molar. I’m in awful pain.", time: "0:06" },
  { side: "agent", text: "Sorry to hear that. Earliest routine slots tomorrow at eleven.", time: "0:10" },
  { side: "customer", text: "Tomorrow doesn’t suit. I really need it ASAP.", time: "0:14" },
  { side: "agent", text: "Let me see… a cancellation just opened today at quarter past four. Can you make it?", time: "0:20" },
  { side: "customer", text: "Quarter past four works. Declan Walsh.", time: "0:24" },
  { side: "agent", text: "Confirm, Declan. Emergency check-up today at quarter past four. Email for confirmation?", time: "0:29" },
  { side: "customer", text: "Declan.walsh@gmail.com", time: "0:31" },
  { side: "agent", text: "Thanks so much. Have a good day.", time: "0:34" },
] as const;

export function LiveCallDemo() {
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio("/audio/dentist-demo.wav");
    audioRef.current = audio;
    const onTime = () => {
      const t = audio.currentTime;
      if (t < 6) setActive(0);
      else if (t < 10) setActive(1);
      else if (t < 14) setActive(2);
      else if (t < 20) setActive(3);
      else if (t < 24) setActive(4);
      else if (t < 29) setActive(5);
      else if (t < 31) setActive(6);
      else if (t < 34) setActive(7);
      else setActive(8);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", () => setPlaying(false));
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
    };
  }, []);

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
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium tracking-wide text-zinc-400 uppercase">Live call · Marion Square Dental</span>
          </div>
          <button
            onClick={toggle}
            className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200"
          >
            {playing ? "Pause" : "Play demo"}
          </button>
        </div>

        <div className="space-y-3 px-5 py-6 max-h-[420px] overflow-y-auto">
          {LINES.map((line, i) => (
            <div
              key={i}
              className={`flex ${line.side === "agent" ? "justify-start" : "justify-end"} transition-opacity duration-300 ${i <= active ? "opacity-100" : "opacity-30"}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  line.side === "agent"
                    ? "bg-zinc-800 text-zinc-100"
                    : "bg-emerald-600 text-white"
                }`}
              >
                <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider opacity-60">
                  {line.side === "agent" ? "ANSR" : "Customer"}
                </p>
                {line.text}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 px-5 py-3 text-xs text-zinc-500">
          Agent left · Customer right · Real call recording
        </div>
      </div>
    </div>
  );
}
