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
      <div className="overflow-hidden rounded-3xl bg-gradient-to-b from-[#F5C518] to-[#e8b80e] shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="rounded-full bg-black/90 px-3 py-1 text-[10px] font-semibold tracking-widest text-[#F5C518] uppercase">
            {scene.tag}
          </span>
          <span className="text-[11px] font-medium tracking-wide text-black/60 uppercase">{scene.lang}</span>
        </div>

        <svg viewBox="0 0 480 340" className="block w-full" role="img" aria-label={scene.line}>
          {/* Desk */}
          <rect x="0" y="250" width="480" height="90" fill="#0F766E" />
          <rect x="40" y="232" width="400" height="24" rx="6" fill="#111" />

          {/* Character group */}
          <g transform="translate(240 180)">
            {/* Chair */}
            <ellipse cx="0" cy="70" rx="52" ry="12" fill="#000" opacity="0.25" />
            <rect x="-28" y="-10" width="56" height="72" rx="16" fill="#E85D4C" />
            <rect x="-42" y="-28" width="84" height="42" rx="18" fill="#C2473A" />

            {/* Legs */}
            <path d="M-12 62 L-48 96" stroke="#111" strokeWidth="9" strokeLinecap="round" />
            <path d="M12 62 L52 96" stroke="#111" strokeWidth="9" strokeLinecap="round" />

            {/* Arms */}
            <path d="M-36 -4 L-72 18" stroke="#111" strokeWidth="9" strokeLinecap="round" />
            <path d="M36 -4 L78 12" stroke="#111" strokeWidth="9" strokeLinecap="round" />

            {/* Head / Monitor */}
            <g transform="translate(0 -72)">
              <rect x="-38" y="-32" width="76" height="64" rx="16" fill="#111" />
              <rect x="-30" y="-24" width="60" height="40" rx="8" fill="#F7F4EF" />
              {/* Face */}
              <circle cx="-14" cy="-6" r="5" fill="#111" />
              <circle cx="14" cy="-6" r="5" fill="#111" />
              <path d="M-10 8 Q0 16 10 8" stroke="#0F766E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <text y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#F5C518" fontFamily="system-ui">ANSR</text>
            </g>

            {/* Phone in hand */}
            <g transform="translate(78 8)">
              <rect width="28" height="44" rx="7" fill="#111" />
              <rect x="4" y="6" width="20" height="24" rx="3" fill="#F7F4EF" />
              <rect x="10" y="34" width="8" height="5" rx="2" fill="#F5C518" />
            </g>
          </g>
        </svg>

        <div className="bg-black px-5 py-5 text-white">
          <p className="text-lg font-medium tracking-tight">{scene.line}</p>
          <p className="mt-1.5 text-xs tracking-[0.18em] text-[#F5C518] uppercase">Live · never off the clock</p>
        </div>
      </div>
    </div>
  );
}
