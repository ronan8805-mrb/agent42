import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { TRADE_GROUPS, TRADE_PAGES } from "@/lib/ansr/trade-pages";

export const Route = createFileRoute("/industries/")({ component: Industries });

function Industries() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 sm:py-20">
        <p className="text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">Industries</p>
        <h1 className="mt-3 max-w-3xl text-[38px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[52px]">
          Built for businesses that live on the phone.
        </h1>
        <p className="mt-4 max-w-xl text-base text-[#A1A1AA] sm:text-lg">
          {TRADE_PAGES.length} trades, each with its own setup: the prices, the questions your callers ask, and the
          call rules that suit your work. Tap your sector to find yours.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:mt-12 lg:grid-cols-2">
          {TRADE_GROUPS.map((g) => (
            <details
              key={g.name}
              className="group/g min-w-0 rounded-2xl border border-[#232328] bg-[#121214] open:border-[#3F3F46] lg:open:col-span-2"
            >
              <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                <img src={g.trades[0].image} alt="" className="size-14 shrink-0 rounded-xl object-cover" loading="lazy" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold tracking-[-0.01em]">{g.name}</span>
                  <span className="mt-0.5 block truncate text-sm text-[#8B8B93]">
                    {g.trades.length} trades · {g.trades.slice(0, 3).map((t) => t.label).join(", ")}…
                  </span>
                </span>
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#3F3F46] text-[#D4FF3F] transition-transform group-open/g:rotate-45">
                  +
                </span>
              </summary>
              <div className="grid grid-cols-1 gap-2 border-t border-[#1F1F23] p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
                {g.trades.map((t) => (
                  <Link
                    key={t.id}
                    to="/industries/$slug"
                    params={{ slug: t.id }}
                    className="flex items-center gap-3 rounded-xl p-2 text-[#FAFAF9] no-underline transition-colors hover:bg-[#1A1A1D]"
                  >
                    <img src={t.image} alt="" className="size-11 shrink-0 rounded-lg object-cover" loading="lazy" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold">{t.label}</span>
                      <span className="block truncate text-[13px] text-[#8B8B93]">
                        {t.topCalls.slice(0, 2).join(" · ") || t.questions[0]}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-14 rounded-3xl border border-[#232328] bg-[#121214] p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-[-0.02em]">Not listed, or more than one site?</h2>
          <p className="mt-2 max-w-xl text-[#A1A1AA]">
            Tell us about your business and we'll set ANSR up for it.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/contact" className="inline-flex min-h-11 items-center rounded-full border border-[#3F3F46] px-5 text-sm font-semibold text-[#FAFAF9] no-underline">
              Talk to us
            </Link>
            <Link to="/signup" className="inline-flex min-h-11 items-center rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] no-underline">
              FREE TRIAL
            </Link>
          </div>
        </div>
      </main>
    </MarketingShell>
  );
}
