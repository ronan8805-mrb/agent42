import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { TRADE_PAGES } from "@/lib/ansr/trade-pages";

export const Route = createFileRoute("/industries/$slug")({
  component: Industry,
  loader: ({ params }) => {
    const t = TRADE_PAGES.find((x) => x.id === params.slug);
    if (!t) throw notFound();
    return t;
  },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: `ANSR for ${loaderData.label} · AI receptionist` }] : [],
  }),
});

const card = "rounded-3xl border border-[#232328] bg-[#121214] p-6 sm:p-7";
const eyebrow = "text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase";

function Industry() {
  const t = Route.useLoaderData();
  // Lower-case the label but keep acronyms like CVRT or GP as they are.
  const lower = t.label.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()));
  const others = TRADE_PAGES.filter((x) => x.group === t.group && x.id !== t.id);

  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-sm text-[#8B8B93]">
          <Link to="/industries" className="text-[#A1A1AA] no-underline hover:text-[#FAFAF9]">
            Industries
          </Link>
          {" / "}
          {t.group}
        </p>

        <div className="mt-6 grid items-center gap-8 lg:grid-cols-2">
          <div>
            <p className={eyebrow}>{t.label}</p>
            <h1 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[56px]">
              Every call to your {lower} business, answered.
            </h1>
            <p className="mt-4 max-w-xl text-base text-[#A1A1AA] sm:text-lg">
              ANSR answers 24/7 in 25 languages, set up for {lower}: it knows your prices, answers what your callers
              ask, books the work and sends urgent calls straight to your dashboard.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/signup"
                search={{ trade: t.id }}
                className="inline-flex min-h-12 items-center rounded-full bg-[#D4FF3F] px-6 text-[15px] font-semibold text-[#0A0A0B] no-underline hover:bg-[#E6FF85]"
              >
                Start free trial as {t.label}
              </Link>
              <a
                href="/#pricing"
                className="inline-flex min-h-12 items-center rounded-full border border-[#3F3F46] px-6 text-[15px] font-semibold text-[#FAFAF9] no-underline"
              >
                See pricing
              </a>
            </div>
            <p className="mt-4 text-sm text-[#8B8B93]">24 hours or 60 minutes free · No card needed · Keep your number</p>
          </div>
          <img src={t.image} alt="" className="aspect-[4/3] w-full rounded-3xl border border-[#232328] object-cover" />
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          <section className={card}>
            <p className={eyebrow}>What your callers ask</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">ANSR answers these from your setup</h2>
            <ul className="mt-4 space-y-2.5">
              {t.questions.slice(0, 8).map((q) => (
                <li key={q} className="flex gap-3 text-[15px] text-[#D4D4D8]">
                  <span className="text-[#D4FF3F]">“</span>
                  {q}
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <p className={eyebrow}>Call rules you control</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">You decide what happens</h2>
            <ul className="mt-4 divide-y divide-[#1F1F23]">
              {t.rules.map((r) => (
                <li key={r.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[15px]">
                  <span className="text-[#D4D4D8]">{r.label}</span>
                  <span className="rounded-full border border-[#3F3F46] px-3 py-1 text-xs font-semibold text-[#FAFAF9]">{r.action}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[#8B8B93]">Every call: ANSR asks the caller's name and keeps their number.</p>
          </section>
        </div>

        <section className={`${card} mt-4`}>
          <p className={eyebrow}>Prices ANSR can give</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">Fill in your prices, or switch prices off</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {t.prices.map((c) => (
              <div key={c.title}>
                <p className="text-sm font-semibold">{c.title}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {c.items.map((i) => (
                    <span key={i} className="rounded-full border border-[#2A2A2F] px-3 py-1 text-[13px] text-[#A1A1AA]">
                      {i}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {t.topCalls.length ? (
            <section className={card}>
              <p className={eyebrow}>Your dashboard</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">See what {lower} callers want most</h2>
              <ol className="mt-4 space-y-2">
                {t.topCalls.map((c, i) => (
                  <li key={c} className="flex items-center gap-3 text-[15px] text-[#D4D4D8]">
                    <span className="grid size-7 place-items-center rounded-full bg-[#1C1C20] text-xs font-semibold text-[#D4FF3F]">{i + 1}</span>
                    {c}
                  </li>
                ))}
              </ol>
              {t.tip ? <p className="mt-4 text-sm text-[#8B8B93]">Ideas to grow, like: {t.tip}</p> : null}
            </section>
          ) : null}
          <section className={card}>
            <p className={eyebrow}>What you tell ANSR</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">Your {lower} knowledge base</h2>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {t.details.map((d) => (
                <span key={d} className="rounded-full bg-[#1C1C20] px-3 py-1 text-[13px] text-[#D4D4D8]">
                  {d}
                </span>
              ))}
            </div>
            {t.safety ? <p className="mt-4 text-sm text-[#8B8B93]">Safety message ANSR gives: “{t.safety}”</p> : null}
          </section>
        </div>

        {others.length ? (
          <section className="mt-12">
            <p className="text-sm font-semibold text-[#D4FF3F]">Also in {t.group}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {others.map((o) => (
                <Link
                  key={o.id}
                  to="/industries/$slug"
                  params={{ slug: o.id }}
                  className="rounded-full border border-[#2A2A2F] px-4 py-2 text-sm text-[#FAFAF9] no-underline hover:border-[#3F3F46]"
                >
                  {o.label}
                </Link>
              ))}
              <Link to="/industries" className="rounded-full px-4 py-2 text-sm font-semibold text-[#D4FF3F] no-underline">
                All trades
              </Link>
            </div>
          </section>
        ) : null}
      </main>
    </MarketingShell>
  );
}
