import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useAppStore, useSessionUser } from "@/lib/store";

export const Route = createFileRoute("/app/numbers")({ component: Numbers });

// 076 1234567 → "076 123 4567"; +353761234567 → same.
function pretty(e164: string) {
  const d = e164.replace(/\D/g, "").replace(/^353/, "0");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : e164;
}
const intl = (e164: string) => "+" + e164.replace(/\D/g, "").replace(/^0/, "353");

type Way = { id: string; title: string; when: string; on: (n: string) => string; off: string; best?: boolean };
const WAYS: Way[] = [
  {
    id: "missed",
    title: "Only when you can't answer",
    when: "Your phone rings first. If you're busy, don't pick up, or have no signal, ANSR answers.",
    on: (n) => `**004*${n}#`,
    off: "##004#",
    best: true,
  },
  {
    id: "all",
    title: "Every call",
    when: "ANSR answers every call straight away. Good for busy days, holidays or after hours.",
    on: (n) => `**21*${n}#`,
    off: "##21#",
  },
  {
    id: "busy",
    title: "Only when you're on another call",
    when: "If your line is engaged, the caller goes to ANSR instead of hearing busy.",
    on: (n) => `**67*${n}#`,
    off: "##67#",
  },
];

function Numbers() {
  const user = useSessionUser()!;
  const numbers = useAppStore((s) => s.numbers).filter((n) => n.clientId === user.id);
  const mine = numbers[0];
  const [way, setWay] = useState("missed");
  const chosen = WAYS.find((w) => w.id === way)!;
  const target = mine ? intl(mine.e164) : "+35376XXXXXXX";

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Copied. Paste it into your phone's keypad and press call.");
    } catch {
      toast.info(code);
    }
  }

  const card = "rounded-2xl border border-[#232328] bg-[#121214] p-5";
  return (
    <div className="mx-auto max-w-2xl space-y-5 text-[#FAFAF9]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your ANSR number</h1>
        <p className="mt-1 text-sm text-[#8B8B93]">Calls to this number are answered by ANSR. Divert your own business number to it.</p>
      </div>

      <section className={card}>
        {mine ? (
          <>
            <p className="text-xs tracking-[0.12em] text-[#8B8B93] uppercase">{mine.label || "Main number"}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{pretty(mine.e164)}</p>
            {/^\+?35376/.test(mine.e164.replace(/\s/g, "")) ? (
              <p className="mt-1 text-sm text-[#8B8B93]">Irish national number · callers pay the same as a normal Irish call</p>
            ) : null}
          </>
        ) : user.plan === "trial" ? (
          <>
            <p className="font-semibold">Your 076 number comes with Starter or Pro</p>
            <p className="mt-1 text-sm text-[#8B8B93]">Pick a plan and we set up your own Irish 076 number straight away.</p>
            <Link to="/app/billing" className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">
              Choose a plan
            </Link>
          </>
        ) : (
          <>
            <p className="font-semibold">We're setting up your 076 number</p>
            <p className="mt-1 text-sm text-[#8B8B93]">
              It appears here as soon as it's ready, usually the same day. Questions?{" "}
              <Link to="/app/support" className="font-semibold text-[#D4FF3F]">
                Message support
              </Link>
              .
            </p>
          </>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Send your calls to ANSR</h2>
        <p className="mt-1 text-sm text-[#8B8B93]">
          Keep your existing number. You divert it to your ANSR number, and turn it off again any time.
        </p>

        <div className="mt-4 space-y-2" role="radiogroup" aria-label="When ANSR answers">
          {WAYS.map((w) => (
            <button
              key={w.id}
              role="radio"
              aria-checked={way === w.id}
              onClick={() => setWay(w.id)}
              className={`w-full rounded-xl border px-4 py-3 text-left ${way === w.id ? "border-[#D4FF3F] bg-[#1A1D0E]" : "border-[#2A2A2F]"}`}
            >
              <span className="flex items-center gap-2 text-[15px] font-semibold">
                {w.title}
                {w.best ? <span className="rounded-full bg-[#D4FF3F] px-2 py-0.5 text-[11px] text-[#0A0A0B]">Most popular</span> : null}
              </span>
              <span className="mt-0.5 block text-sm text-[#A1A1AA]">{w.when}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <p className="text-sm font-semibold">On a mobile (Vodafone, Three, Eir, Tesco, 48, GoMo and most others)</p>
            <p className="mt-1 text-sm text-[#A1A1AA]">Open your phone's keypad, type this code and press call:</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 py-2.5 text-[17px] font-semibold tracking-wide">{chosen.on(target)}</code>
              <button
                onClick={() => void copy(chosen.on(target))}
                disabled={!mine}
                className="min-h-[44px] rounded-full border border-[#3F3F46] px-4 text-sm font-semibold disabled:opacity-50"
              >
                Copy
              </button>
            </div>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              To turn it off: <code className="font-semibold text-[#FAFAF9]">{chosen.off}</code> and press call.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold">Or in your phone's settings</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[#A1A1AA]">
              <li>iPhone: Settings → Apps → Phone → Call Forwarding → turn on → enter your ANSR number (this sends every call).</li>
              <li>Android: Phone app → ⋮ → Settings → Calls (or Supplementary services) → Call forwarding → pick when, enter your ANSR number.</li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold">On a landline or office phone system</p>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Eir and most landlines use the same codes without the first star, for example{" "}
              <code className="font-semibold text-[#FAFAF9]">*21*{target}#</code> to send every call and{" "}
              <code className="font-semibold text-[#FAFAF9]">#21#</code> to stop. Office systems usually have a "divert" or "forward" setting.
              If it doesn't work, ask your provider to switch on call diversion, or{" "}
              <Link to="/app/support" className="font-semibold text-[#D4FF3F]">
                message us
              </Link>{" "}
              and we'll walk you through it.
            </p>
          </div>
        </div>

        {!mine ? <p className="mt-4 text-xs text-[#6B6B73]">Your codes fill in with your own number once it's ready.</p> : null}
      </section>

      <p className="text-xs text-[#6B6B73]">
        Your provider may charge its normal rate for diverted calls. Check your plan if you're unsure.
      </p>
    </div>
  );
}
