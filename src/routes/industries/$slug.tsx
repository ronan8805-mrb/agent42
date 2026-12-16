import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { MissedCallsCalculator } from "@/components/marketing/missed-calls-calculator";
import { TRADE_PAGES } from "@/lib/ansr/trade-pages";
import { DEMO_LINE } from "@/lib/ansr/demo-line";
import { SetupCallCard } from "@/components/app/setup-call";

export const Route = createFileRoute("/industries/$slug")({
  component: Industry,
  loader: ({ params }) => {
    const t = TRADE_PAGES.find((x) => x.id === params.slug);
    if (!t) throw notFound();
    return t;
  },
  head: ({ loaderData: t }) => {
    if (!t) return { meta: [] };
    const title = t.video ? `${t.video.title} · ANSR` : `ANSR for ${t.label} · AI receptionist`;
    const description = `ANSR answers every call to ${t.place} 24/7: it knows your prices, books ${t.callers} in and sends urgent calls straight to you. Free 24-hour trial, no card needed.`;
    const image = `https://ansrmycall.com${t.video ? t.video.email : t.image}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:type", content: t.video ? "video.other" : "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: image },
        { property: "og:url", content: `https://ansrmycall.com/industries/${t.id}` },
        ...(t.video ? [{ property: "og:video", content: `https://ansrmycall.com${t.video.src}` }, { property: "og:video:type", content: "video/mp4" }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image },
      ],
    };
  },
});

const card = "rounded-3xl border border-[#232328] bg-[#121214] p-6 sm:p-7";
const eyebrow = "text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase";

function Industry() {
  const t = Route.useLoaderData();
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

        {t.video ? (
          <section id="video" className="mt-6">
            <p className={eyebrow}>{t.label} · {t.video.minutes} minute walkthrough</p>
            <h1 className="mt-3 max-w-4xl text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[52px]">{t.video.title}</h1>
            <p className="mt-3 max-w-2xl text-base text-[#A1A1AA] sm:text-lg">
              From sign-up to your first call: setting up your number, your prices, your call rules and your dashboard. Press play.
            </p>
            <div className="mt-6 overflow-hidden rounded-3xl border border-[#232328] bg-black shadow-[0_20px_80px_rgba(212,255,63,.08)]">
              <video
                src={t.video.src}
                poster={t.video.poster}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full bg-black"
              >
                Your browser can't play this video.
              </video>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/signup"
                search={{ trade: t.id }}
                className="inline-flex min-h-12 items-center rounded-full bg-[#D4FF3F] px-6 text-[15px] font-semibold text-[#0A0A0B] no-underline hover:bg-[#E6FF85]"
              >
                Start your free trial
              </Link>
              <a
                href="/#pricing"
                className="inline-flex min-h-12 items-center rounded-full border border-[#3F3F46] px-6 text-[15px] font-semibold text-[#FAFAF9] no-underline"
              >
                See pricing
              </a>
              <span className="text-sm text-[#8B8B93]">24 hours or 60 minutes free · No card needed · Keep your number</span>
            </div>
          </section>
        ) : null}

        <div className={`${t.video ? "mt-16" : "mt-6"} grid items-center gap-8 lg:grid-cols-2`}>
          <div>
            <p className={eyebrow}>{t.label}</p>
            {t.video ? (
              <h2 className="mt-3 text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[48px]">Every call to {t.place}, answered.</h2>
            ) : (
              <h1 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[56px]">Every call to {t.place}, answered.</h1>
            )}
            <p className="mt-4 max-w-xl text-base text-[#A1A1AA] sm:text-lg">
              ANSR answers 24/7 in 25 languages. It knows your prices, answers what {t.callers} ask, books them in and
              sends anything urgent straight to your phone and dashboard.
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
            <a
              href={DEMO_LINE.tel}
              className="mt-6 flex max-w-md items-center gap-3.5 rounded-2xl border border-[#2F3A12] bg-[#151A08] px-4 py-3 text-[#FAFAF9] no-underline"
            >
              <span className="grid size-11 flex-none place-items-center rounded-full bg-[#D4FF3F] text-[#0A0A0B]" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-[#A1A1AA]">Ring our AI now and hear it for yourself</span>
                <span className="block text-xl font-semibold text-[#D4FF3F]">{DEMO_LINE.display}</span>
                <span className="block text-[13px] text-[#8B8B93]">Tell it you run {t.place} and it'll answer like your receptionist.</span>
              </span>
            </a>
          </div>
          <img src={t.image} alt="" className="aspect-[4/3] w-full rounded-3xl border border-[#232328] object-cover" />
        </div>

        <MissedCallsCalculator group={t.group} callers={t.callers} place={t.place} />

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className={card}>
            <p className={eyebrow}>What {t.callers} ask</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">ANSR answers from your own details</h2>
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
            <p className={eyebrow}>Calls ANSR handles for you</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">You decide what happens with each</h2>
            <ul className="mt-4 divide-y divide-[#1F1F23]">
              {t.rules.map((r) => (
                <li key={r.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[15px]">
                  <span className="text-[#D4D4D8]">{r.label}</span>
                  <span className="rounded-full border border-[#3F3F46] px-3 py-1 text-xs font-semibold text-[#FAFAF9]">{r.action}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[#8B8B93]">On every call ANSR takes the caller's name and number, so you can always call back.</p>
          </section>
        </div>

        <section className={`${card} mt-4`}>
          <p className={eyebrow}>{t.label} prices</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">The prices {t.callers} ring to ask about</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-[#A1A1AA]">
            Add your own price for any of these and ANSR gives it on the call. Rather not quote over the phone? Leave prices off and
            ANSR takes the caller's details so you can ring back with a price.
          </p>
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
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">See what {t.callers} want most</h2>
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
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">Set up once, in a few minutes</h2>
            <p className="mt-2 text-[15px] text-[#A1A1AA]">ANSR asks for the details {t.callers} need. Or give it your website and it reads them for you.</p>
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

        <SetupCallCard variant="public" />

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
