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
      <div className="overflow-hidden rounded-[28px] bg-gradient-to-b from-[#FFE566] to-[#F5C518] shadow-[0_28px_70px_-18px_rgba(245,197,24,0.6)]">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="rounded-full bg-ink px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-[#F5C518] uppercase">
            {scene.tag}
          </span>
          <span className="text-[11px] font-semibold tracking-wide text-ink/60 uppercase">{scene.lang}</span>
        </div>
        <svg viewBox="0 0 420 320" className={`desk-stage block w-full pose-${scene.id}`} role="img" aria-label={scene.line}>
          <defs>
            <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F07A6A" />
              <stop offset="100%" stopColor="#D45444" />
            </linearGradient>
            <linearGradient id="screen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A1A1C" />
              <stop offset="100%" stopColor="#0A0A0B" />
            </linearGradient>
            <radialGradient id="glow" cx="50%" cy="40%" r="50%">
              <stop offset="0%" stopColor="#FFF6C2" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#F5C518" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse cx="210" cy="250" rx="160" ry="28" fill="url(#glow)" />
          <rect x="0" y="248" width="420" height="72" fill="#0F766E" />
          <rect x="18" y="230" width="384" height="26" rx="6" fill="#141416" />
          <rect x="22" y="234" width="376" height="8" rx="3" fill="#2A2A2E" />

          <g className="plant" transform="translate(36 196)">
            <rect width="22" height="18" rx="4" fill="#0A0A0B" />
            <path d="M11 18 C4 8 6 -4 11 0 C16 -4 18 8 11 18" fill="#0F766E" />
            <path d="M11 14 C2 6 8 -6 11 2" fill="#14B8A6" />
          </g>
          <g className="mug" transform="translate(348 200)">
            <rect width="22" height="18" rx="5" fill="#F7F4EF" />
            <path d="M22 6 Q30 6 30 11 Q30 16 22 16" fill="none" stroke="#F7F4EF" strokeWidth="3" />
            <rect x="4" y="4" width="14" height="3" rx="1" fill="#E85D4C" />
          </g>

          <g className="chair-spin" style={{ transformOrigin: "210px 210px" }}>
            <ellipse cx="210" cy="242" rx="42" ry="8" fill="#0A0A0B" opacity="0.25" />
            <rect x="178" y="168" width="64" height="74" rx="22" fill="url(#body)" />
            <rect x="168" y="158" width="84" height="28" rx="14" fill="#C2473A" />

            <path className="leg-l" d="M192 238 Q176 258 164 262" stroke="#0A0A0B" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path className="leg-r" d="M228 238 Q248 258 266 262" stroke="#0A0A0B" strokeWidth="10" strokeLinecap="round" fill="none" />
            <circle className="foot-l" cx="164" cy="264" r="7" fill="#0A0A0B" />
            <circle className="foot-r" cx="266" cy="264" r="7" fill="#0A0A0B" />

            <path d="M178 186 Q148 198 142 210" stroke="#0A0A0B" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path className="arm-r" d="M242 186 Q272 196 286 188" stroke="#0A0A0B" strokeWidth="10" strokeLinecap="round" fill="none" />

            <g className="head" transform="translate(162 72)">
              <rect width="96" height="84" rx="22" fill="url(#screen)" />
              <rect x="8" y="10" width="80" height="52" rx="12" fill="#F7F4EF" />
              <g className="eyes">
                <ellipse cx="30" cy="34" rx="6" ry="7" fill="#0A0A0B" />
                <ellipse cx="66" cy="34" rx="6" ry="7" fill="#0A0A0B" />
                <circle cx="32" cy="32" r="2" fill="#F7F4EF" />
                <circle cx="68" cy="32" r="2" fill="#F7F4EF" />
              </g>
              <path className="mouth" d="M38 48 Q48 56 58 48" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" fill="none" />
              <text x="48" y="76" textAnchor="middle" fontSize="10" fontFamily="Geist, Inter, sans-serif" fontWeight="700" fill="#F5C518">ANSR</text>
            </g>

            <g className="phone" transform="translate(278 168)">
              <rect width="28" height="44" rx="7" fill="#0A0A0B" />
              <rect x="4" y="6" width="20" height="24" rx="3" fill="#F7F4EF" />
              <circle cx="14" cy="36" r="3" fill="#F5C518" />
            </g>

            <g className="phone-extra" opacity="0">
              <rect x="118" y="160" width="20" height="34" rx="6" fill="#E85D4C" />
              <rect x="142" y="148" width="20" height="34" rx="6" fill="#0F766E" />
              <rect x="304" y="148" width="20" height="34" rx="6" fill="#0A0A0B" />
              <rect x="328" y="162" width="20" height="34" rx="6" fill="#F7F4EF" stroke="#0A0A0B" strokeWidth="2" />
            </g>

            <g className="note" opacity="0" transform="translate(292 212)">
              <rect width="62" height="36" rx="5" fill="#F7F4EF" />
              <path d="M8 12 H50 M8 20 H42 M8 28 H32" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="keyboard" opacity="0" transform="translate(250 220)">
              <rect width="96" height="20" rx="5" fill="#0A0A0B" />
              <rect x="8" y="6" width="80" height="7" rx="2" fill="#F5C518" />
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
