import { useEffect, useState } from "react";

const SCENES = [
  { id: "hello", line: "Hello — Northlight, how can I help?", lang: "English", tag: "Picking up" },
  { id: "gaeilge", line: "Dia dhuit — tá Déardaoin saor.", lang: "Gaeilge", tag: "Booking" },
  { id: "feet", line: "Bonjour — je note ça tout de suite.", lang: "Français", tag: "Feet up" },
  { id: "five", line: "Hola — cinco líneas, ningún problema.", lang: "Español", tag: "Five at once" },
  { id: "notes", line: "Guten Tag — steht schon im Kalender.", lang: "Deutsch", tag: "Writing it down" },
  { id: "mail", line: "Ciao — ti mando la mail adesso.", lang: "Italiano", tag: "Emailing" },
  { id: "spin", line: "Hej — det blir ett nöje.", lang: "Svenska", tag: "Enjoying it" },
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
      <div className="overflow-hidden rounded-[28px] bg-gradient-to-b from-[#F5C518] to-[#E8B000] shadow-[0_28px_70px_-18px_rgba(245,197,24,0.6)]">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="rounded-full bg-ink px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#F5C518] uppercase">
            {scene.tag}
          </span>
          <span className="text-[11px] font-medium tracking-wide text-ink/60 uppercase">{scene.lang}</span>
        </div>
        <svg viewBox="0 0 420 280" className={`desk-stage block w-full pose-${scene.id}`} role="img" aria-label={scene.line}>
          {/* floor */}
          <rect x="0" y="200" width="420" height="80" fill="#0F766E" />
          {/* desk */}
          <rect x="36" y="188" width="348" height="16" rx="6" fill="#1A1A1C" />
          <rect x="36" y="200" width="348" height="8" rx="2" fill="#0A0A0B" />
          {/* chair */}
          <g className="chair-spin" style={{ transformOrigin: "210px 175px" }}>
            <ellipse cx="210" cy="198" rx="42" ry="8" fill="#0A0A0B" opacity="0.25" />
            {/* body */}
            <rect x="178" y="128" width="64" height="62" rx="18" fill="#E85D4C" />
            <rect x="168" y="112" width="84" height="36" rx="16" fill="#C2473A" />
            {/* neck */}
            <rect x="196" y="100" width="28" height="16" rx="6" fill="#E85D4C" />
            {/* head */}
            <g transform="translate(174 48)">
              <rect width="72" height="56" rx="14" fill="#0A0A0B" />
              <rect x="6" y="6" width="60" height="36" rx="8" fill="#F7F4EF" />
              {/* eyes */}
              <circle cx="22" cy="22" r="5" fill="#0A0A0B" />
              <circle cx="50" cy="22" r="5" fill="#0A0A0B" />
              <circle cx="24" cy="20" r="2" fill="#F7F4EF" />
              <circle cx="52" cy="20" r="2" fill="#F7F4EF" />
              {/* smile */}
              <path d="M26 32 Q36 38 46 32" stroke="#0F766E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <text x="36" y="50" textAnchor="middle" fontSize="8" fontFamily="system-ui, sans-serif" fontWeight="700" fill="#F5C518">ANSR</text>
            </g>
            {/* arms */}
            <path className="arm-l" d="M178 140 Q150 155 138 170" stroke="#0A0A0B" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path className="arm-r" d="M242 140 Q270 148 286 162" stroke="#0A0A0B" strokeWidth="10" fill="none" strokeLinecap="round" />
            {/* hands */}
            <circle className="hand-l" cx="134" cy="172" r="8" fill="#E85D4C" />
            <circle className="hand-r" cx="290" cy="164" r="8" fill="#E85D4C" />
            {/* legs */}
            <path className="leg-l" d="M194 188 L176 210" stroke="#0A0A0B" strokeWidth="9" strokeLinecap="round" />
            <path className="leg-r" d="M226 188 L244 210" stroke="#0A0A0B" strokeWidth="9" strokeLinecap="round" />
            {/* phone in right hand */}
            <g transform="translate(278 150)">
              <rect width="22" height="36" rx="5" fill="#0A0A0B" />
              <rect x="3" y="5" width="16" height="18" rx="2" fill="#F7F4EF" />
              <circle cx="11" cy="28" r="2.5" fill="#F5C518" />
            </g>
            {/* extra phones for five-at-once */}
            <g className="phone-extra" opacity="0">
              <rect x="108" y="158" width="16" height="28" rx="4" fill="#E85D4C" />
              <rect x="126" y="148" width="16" height="28" rx="4" fill="#0F766E" />
              <rect x="302" y="142" width="16" height="28" rx="4" fill="#0A0A0B" />
              <rect x="322" y="156" width="16" height="28" rx="4" fill="#F7F4EF" stroke="#0A0A0B" strokeWidth="1.5" />
            </g>
            {/* note */}
            <g className="note" opacity="0" transform="translate(298 198)">
              <rect width="48" height="28" rx="4" fill="#F7F4EF" />
              <path d="M6 9 H38 M6 15 H32 M6 21 H26" stroke="#0F766E" strokeWidth="1.5" />
            </g>
            {/* keyboard */}
            <g className="keyboard" opacity="0" transform="translate(240 204)">
              <rect width="72" height="14" rx="3" fill="#0A0A0B" />
              <rect x="6" y="4" width="60" height="6" rx="1.5" fill="#F5C518" />
            </g>
          </g>
        </svg>
        <div className="bg-ink px-5 py-4 text-paper">
          <p className="text-base font-medium tracking-tight">{scene.line}</p>
          <p className="mt-1 text-xs tracking-[0.16em] text-[#F5C518] uppercase">Live · never off the clock</p>
        </div>
      </div>
    </div>
  );
}
