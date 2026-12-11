import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";

export const Route = createFileRoute("/legal/terms")({ component: Terms });

function Terms() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-2xl px-6 py-20">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Legal</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tight">Terms</h1>
        <p className="mt-2 text-sm text-muted">ANSR Ltd · Last updated 1 August 2026</p>
        <div className="mt-10 space-y-6 text-sm leading-relaxed text-muted-strong">
          <p>
            These terms cover the ANSR receptionist service. The free trial lasts 24 hours or 60 minutes of calls, whichever comes first, and needs no card. After that, Starter (€99, 100 minutes included), Pro (€149, 300 minutes included) and Elite (€249, 300 minutes included plus 150 minutes of reminder calls, plus card payments on calls, with the card processing fee plus a 0.25% + 35c ANSR fee taken off each card payment) are monthly, prices incl. VAT. Extra minutes are paid from prepaid credit at 15c a minute on every plan, and reminder calls past Elite's 150 included minutes at 23c a minute. Credit is bought by card and does not expire. Enterprise is a written quote.
          </p>
          <p>
            You are responsible for the knowledge you load and the bookings the agent makes under your rules. We are responsible for keeping the number live and the recordings available.
          </p>
          <p>
            You may cancel at any time. Fees already incurred for minutes are due. We may suspend an agent for unpaid invoices; the customer dashboard will say so.
          </p>
          <p>
            The service is not a replacement for emergency numbers. We do not give clinical, legal, or financial advice. This page is a dummy for the product demo and is not a live contract.
          </p>
        </div>
      </main>
    </MarketingShell>
  );
}
