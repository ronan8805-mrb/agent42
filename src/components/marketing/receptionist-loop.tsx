import { useEffect, useState } from "react";

const SCENES = [
  { id: "hello", line: "Hello — Northlight, how can I help?", lang: "English", tag: "Picking up" },
  { id: "gaeilge", line: "Dia dhuit — tá Déardaoin saor.", lang: "Gaeilge", tag: "Booking" },
  { id: "feet", line: "Bonjour — je note ça tout de suite.", lang: "Français", tag: "Feet up" },
  { id: "five", line: "Hola — cinco líneas, ningún problema.", lang: "Español", tag: "Five at once" },
  { id: "notes", line: "Guten Tag — steht schon im Kalender.", lang: "Deutsch", tag: "Writing it down" },
  { id: "mail", line: "Ciao — ti mando la mail adesso.", lang: "Italiano", tag: "Emailing" },
  { id: "spin", line: "Hej — det blir ett nöje.", lang: "Svenska", tag: "Enjoying the job" },
] as const;

export function ReceptionistLoop() {
  const [i, setI] = useState(0);
  const scene = SCENES[i];

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % SCENES.length), 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-b from-[#F5C518] to-[#E8B000] shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="rounded-full bg-black/90 px-3 py-1 text-[10px] font-semibold tracking-widest text-[#F5C518] uppercase">
            {scene.tag}
          </span>
          <span className="text-[11px] font-medium tracking-wide text-black/60 uppercase">{scene.lang}</span>
        </div>
        <svg viewBox="0 0 420 280" className="block w-full" role="img" aria-label={scene.line}>
          {/* Desk */}
          <rect x="0" y="200" width="420" height="80" fill="#0F766E" />
          <rect x="20" y="188" width="380" height="16" rx="8" fill="#1A1A1A" />
          
          {/* Character */}
          <g transform="translate(210 150)">
            {/* Body */}
            <ellipse cx="0" cy="40" rx="38" ry="42" fill="#E85D4C" />
            {/* Arms */}
            <path d="M-32 20 Q-55 35 -70 28" stroke="#1A1A1A" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M32 20 Q55 30 68 22" stroke="#1A1A1A" strokeWidth="7" fill="none" strokeLinecap="round" />
            {/* Phone in hand */}
            <rect x="58" y="8" width="22" height="36" rx="6" fill="#1A1A1A" />
            <rect x="62" y="12" width="14" height="20" rx="3" fill="#F7F4EF" />
            {/* Legs */}
            <path d="M-14 78 L-28 105" stroke="#1A1A1A" strokeWidth="8" strokeLinecap="round" />
            <path d="M14 78 L28 105" stroke="#1A1A1A" strokeWidth="8" strokeLinecap="round" />
            {/* Head / Monitor */}
            <rect x="-36" y="-52" width="72" height="56" rx="14" fill="#1A1A1A" />
            <rect x="-28" y="-44" width="56" height="36" rx="8" fill="#F7F4EF" />
            {/* Eyes */}
            <circle cx="-14" cy="-28" r="5" fill="#1A1A1A" />
            <circle cx="14" cy="-28" r="5" fill="#1A1A1A" />
            <circle cx="-12" cy="-26" r="1.5" fill="#F7F4EF" />
            <circle cx="16" cy="-26" r="1.5" fill="#F7F4EF" />
            {/* Mouth */}
            <path d="M-10 -14 Q0 -8 10 -14" stroke="#0F766E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            {/* ANSR label */}
            <text x="0" y="-2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#F5C518" fontFamily="system-ui">ANSR</text>
          </g>
        </svg>
        <div className="bg-[#0A0A0B] px-5 py-4 text-white">
          <p className="text-base font-medium tracking-tight">{scene.line}</p>
          <p className="mt-1 text-xs tracking-widest text-[#F5C518] uppercase">Live · never off the clock</p>
        </div>
      </div>
    </div>
  );
}
