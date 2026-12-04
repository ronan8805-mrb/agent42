import { useEffect, useState } from "react";

const LINES = [
  { side: "agent", text: "Hello, this is Marion Square Dental. How can I help you?" },
  { side: "customer", text: "Hi, I need to get a back molar looked at. I’m in a lot of pain." },
  { side: "agent", text: "Sorry to hear that. Earliest routine slot is tomorrow at 11." },
  { side: "customer", text: "Tomorrow doesn’t suit. I really need it as soon as possible." },
  { side: "agent", text: "Let me check… a cancellation just opened today at 4:15. Can you make it?" },
  { side: "customer", text: "4:15 works. Declan Walsh." },
  { side: "agent", text: "Confirming emergency check-up today at 4:15 for Declan Walsh." },
  { side: "customer", text: "Declan.walsh@gmail.com" },
  { side: "agent", text: "Perfect. Confirmation sent. See you at 4:15." },
];

export function ReceptionistLoop() {
  const [visible, setVisible] = useState(1);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setVisible(LINES.length);
      return;
    }
    const id = window.setInterval(() => {
      setVisible((n) => (n >= LINES.length ? 1 : n + 1));
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0A0A0B] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="size-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium tracking-wide text-white/70">LIVE CALL</span>
          </div>
          <span className="text-xs text-white/40">Marion Square Dental</span>
        </div>
        <div className="space-y-3 px-5 py-6 min-h-[340px]">
          {LINES.slice(0, visible).map((line, idx) => (
            <div
              key={idx}
              className={`flex ${line.side === "agent" ? "justify-start" : "justify-end"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  line.side === "agent"
                    ? "bg-white/10 text-white"
                    : "bg-emerald-500/20 text-emerald-50"
                }`}
              >
                <span className="mb-0.5 block text-[10px] font-semibold tracking-wider uppercase opacity-60">
                  {line.side === "agent" ? "ANSR" : "Caller"}
                </span>
                {line.text}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 px-5 py-3 text-xs text-white/40">
          Agent left · Caller right · Never off the clock
        </div>
      </div>
    </div>
  );
}
