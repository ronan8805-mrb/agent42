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
          call rules that suit your work. Pick yours.
        </p>

        {TRADE_GROUPS.map((g) => (
          <section key={g.name} className="mt-10 sm:mt-12">
            <h2 className="text-sm font-semibold text-[#D4FF3F]">{g.name}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.trades.map((t) => (
                <Link
                  key={t.id}
                  to="/industries/$slug"
                  params={{ slug: t.id }}
                  className="group flex items-center gap-4 rounded-2xl border border-[#232328] bg-[#121214] p-3 text-[#FAFAF9] no-underline transition-colors hover:border-[#3F3F46]"
                >
                  <img src={t.image} alt="" className="size-16 shrink-0 rounded-xl object-cover opacity-90" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block text-base font-semibold">{t.label}</span>
                    <span className="mt-0.5 block truncate text-sm text-[#8B8B93]">
                      {t.topCalls.slice(0, 2).join(" · ") || t.questions[0]}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}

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
              Start free trial
            </Link>
          </div>
        </div>
      </main>
    </MarketingShell>
  );
}
