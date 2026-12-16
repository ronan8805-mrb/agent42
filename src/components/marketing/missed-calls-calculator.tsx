import { useState } from "react";

/** A typical job value for each group of trades, as a starting point the visitor changes. */
const JOB_VALUE: Record<string, number> = {
  "Beauty & wellness": 50,
  "Motor & trades": 150,
  "Home services": 200,
  "Construction & industrial": 1500,
  Health: 80,
  Pets: 60,
  "Food & hospitality": 40,
  "Events & leisure": 300,
  "Professional & services": 250,
  Farming: 300,
};

const STARTER = 99;
const WEEKS_PER_MONTH = 52 / 12;
const euro = (n: number) => `€${Math.round(n).toLocaleString("en-IE")}`;

/**
 * "What missed calls cost you": calls missed a week × the share that would have booked × job value,
 * per month, next to the €99 Starter plan.
 */
export function MissedCallsCalculator({ group, callers, place }: { group: string; callers: string; place: string }) {
  const [missed, setMissed] = useState(5);
  const [value, setValue] = useState(JOB_VALUE[group] ?? 150);
  const [share, setShare] = useState(50);

  const lostJobs = missed * WEEKS_PER_MONTH * (share / 100);
  const lost = lostJobs * value;
  const paysAfter = value > 0 ? Math.max(1, Math.ceil(STARTER / value)) : null;
  const worse = lost > STARTER;

  const box = "rounded-2xl border border-[#2A2A2F] bg-[#0A0A0B] px-4 py-3";
  const label = "flex items-baseline justify-between gap-3 text-sm text-[#A1A1AA]";
  const range = "mt-3 w-full accent-[#D4FF3F]";

  return (
    <section id="missed-calls" className="mt-12 rounded-3xl border border-[#232328] bg-[#121214] p-5 sm:p-8">
      <p className="text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">What missed calls cost you</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Every unanswered call to {place} is a job that might go elsewhere</h2>
      <p className="mt-2 max-w-2xl text-[15px] text-[#A1A1AA]">Put in your own numbers. The figures below change as you go.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <div className={box}>
            <label className={label} htmlFor="mc-missed">
              <span>Calls you miss a week</span>
              <strong className="text-lg text-[#FAFAF9]">{missed}</strong>
            </label>
            <input id="mc-missed" type="range" min={1} max={50} value={missed} onChange={(e) => setMissed(Number(e.target.value))} className={range} />
          </div>

          <div className={box}>
            <label className={label} htmlFor="mc-value">
              <span>Average job or booking value</span>
            </label>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-lg text-[#8B8B93]">€</span>
              <input
                id="mc-value"
                type="number"
                inputMode="numeric"
                min={0}
                step={5}
                value={value}
                onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))}
                className="min-h-11 w-full min-w-0 rounded-xl border border-[#2A2A2F] bg-[#121214] px-3 text-lg text-[#FAFAF9] focus:border-[#D4FF3F] focus:outline-none"
              />
            </div>
          </div>

          <div className={box}>
            <label className={label} htmlFor="mc-share">
              <span>How many of those {callers} would have booked</span>
              <strong className="text-lg text-[#FAFAF9]">{share}%</strong>
            </label>
            <input id="mc-share" type="range" min={10} max={100} step={10} value={share} onChange={(e) => setShare(Number(e.target.value))} className={range} />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2A2A2F] bg-[#0A0A0B] p-5" aria-live="polite">
          <div>
            <p className="text-sm text-[#A1A1AA]">You could be losing about</p>
            <p className="mt-1 text-[44px] leading-none font-semibold tracking-[-0.03em] text-[#FAFAF9] sm:text-[56px]">
              {euro(lost)}
              <span className="ml-1 text-lg font-medium text-[#8B8B93]">a month</span>
            </p>
            <p className="mt-2 text-sm text-[#8B8B93]">
              About {Math.round(lostJobs)} {Math.round(lostJobs) === 1 ? "job" : "jobs"} a month that never got booked.
            </p>
          </div>

          <div className="rounded-xl bg-[#121214] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-sm text-[#A1A1AA]">ANSR Starter</span>
              <span className="text-xl font-semibold whitespace-nowrap text-[#D4FF3F]">€99 a month</span>
            </div>
            <p className="mt-2 text-sm text-[#D4D4D8]">
              {worse
                ? `Missed calls cost you ${euro(lost - STARTER)} a month more than ANSR does.`
                : "Even a couple of extra bookings a month cover it."}
              {paysAfter ? ` It pays for itself after ${paysAfter} ${paysAfter === 1 ? "booking" : "bookings"} a month.` : ""}
            </p>
          </div>

          <a
            href="/signup"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#D4FF3F] px-6 text-[15px] font-semibold text-[#0A0A0B] no-underline hover:bg-[#E6FF85]"
          >
            Stop missing calls: start free
          </a>
        </div>
      </div>
      <p className="mt-4 text-xs text-[#6B6B73]">An estimate from the numbers you put in: 52 weeks ÷ 12 months. Prices include VAT.</p>
    </section>
  );
}
