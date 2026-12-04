import { useEffect, useRef, useState } from "react";

const LINES = [
  { side: "agent", text: "Hello, this is Marion Square Dental. How can I help you?" },
  { side: "customer", text: "Hi, I need to take in me back molar. I’m in awful pain." },
  { side: "agent", text: "Sorry to hear that. Earliest routine slots tomorrow at eleven." },
  { side: "customer", text: "Tomorrow doesn’t suit. I really need it ASAP." },
  { side: "agent", text: "A cancellation just opened today at quarter past four. Can you make it?" },
  { side: "customer", text: "Quarter past four works. Declan Walsh." },
  { side: "agent", text: "Confirm, Declan. Emergency check-up today at quarter past four." },
  { side: "customer", text: "Declan.walsh@gmail.com" },
  { side: "agent", text: "Thanks so much. No problem at all, Declan. Have a good day." },
];

export function ReceptionistLoop() {
  const [visible, setVisible] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setVisible(LINES.length);
      return;
    }
    const id = window.setInterval(() => {
      setVisible((n) => (n >= LINES.length ? 1 : n + 1));
    }, 1600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (scroller.current) {
      scroller.current.scrollTop = scroller.current.scrollHeight;
    }
  }, [visible]);

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="rounded-2xl bg-black/40 backdrop-blur-sm">
        <div
          ref={scroller}
          className="max-h-72 space-y-3 overflow-y-auto px-4 py-4"
        >
          {LINES.slice(0, visible).map((line, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2.5 ${line.side === "agent" ? "" : "flex-row-reverse"}`}
            >
              <div className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs">
                {line.side === "agent" ? "💻" : "👤"}
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug ${
                  line.side === "agent"
                    ? "bg-white/10 text-white"
                    : "bg-emerald-500/30 text-emerald-50"
                }`}
              >
                {line.text}
              </div>
            </div>
          ))}
        </div>
        <p className="border-t border-white/10 px-4 py-2.5 text-center text-xs text-white/50">
          Full transcript sent to your dashboard
        </p>
      </div>
    </div>
  );
}
