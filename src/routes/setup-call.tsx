import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { SetupCallCard } from "@/components/app/setup-call";
import { DEMO_LINE } from "@/lib/ansr/demo-line";

export const Route = createFileRoute("/setup-call")({
  component: SetupCallPage,
  head: () => ({
    meta: [
      { title: "Free 10-minute setup call · ANSR" },
      { name: "description", content: "A real person from ANSR rings you, sets up your call forwarding with you and starts your free trial with you, so none of your 24 hours is wasted." },
    ],
  }),
});

const STEPS = [
  ["Pick a time", "Weekdays 9am to 9pm. We email you to confirm."],
  ["We ring you", "A real person from ANSR, not the AI. About 10 minutes."],
  ["We set it up together", "Your free trial, your call forwarding and your prices and hours."],
  ["You hear it answer", "We ring your number together, so you know it works before a customer does."],
];

function SetupCallPage() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-[1000px] px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-[13px] font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">Free setup call</p>
        <h1 className="mt-3 text-[38px] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-[56px]">We'll set ANSR up with you, on the phone.</h1>
        <p className="mt-4 max-w-2xl text-base text-[#A1A1AA] sm:text-lg">
          Your free trial lasts 24 hours, so book this first. On the call we start your trial with you, so you get the whole 24 hours of ANSR answering
          your calls.
        </p>
        <ol className="mt-8 grid gap-3 sm:grid-cols-2">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-3 rounded-2xl border border-[#232328] bg-[#121214] p-4">
              <span className="grid size-8 flex-none place-items-center rounded-full bg-[#1C1C20] text-sm font-semibold text-[#D4FF3F]">{i + 1}</span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#FAFAF9]">{t}</span>
                <span className="block text-sm text-[#A1A1AA]">{d}</span>
              </span>
            </li>
          ))}
        </ol>
        <SetupCallCard variant="public" />
        <p className="mt-6 text-sm text-[#8B8B93]">
          Can't wait? Ring our AI now on{" "}
          <a href={DEMO_LINE.tel} className="font-semibold text-[#D4FF3F] no-underline">
            {DEMO_LINE.display}
          </a>{" "}
          or{" "}
          <a href="/signup" className="font-semibold text-[#D4FF3F] no-underline">
            start your free trial yourself
          </a>
          .
        </p>
      </main>
    </MarketingShell>
  );
}
