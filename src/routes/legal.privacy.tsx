import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";

export const Route = createFileRoute("/legal/privacy")({ component: Privacy });

function Privacy() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-2xl px-6 py-20">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Legal</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tight">Privacy</h1>
        <p className="mt-2 text-sm text-muted">ANSR Ltd · Last updated 7 December 2026</p>
        <div className="mt-10 space-y-6 text-sm leading-relaxed text-muted-strong">
          <p>
            We collect what we need to run the receptionist: your account, the numbers we assign, call metadata, recordings, transcripts, and the messages you send us. We do not sell this.
          </p>
          <p>
            Calls answered by ANSR are recorded and transcribed. Recordings and full transcripts are kept for 90 days and then deleted; call summaries stay on your dashboard for the life of the account. Staff at ANSR Ltd may access recordings only to fix a fault or at your written request.
          </p>
          <p>
            To improve the service, ANSR keeps anonymised copies of call transcripts and summaries. Before a copy is kept, names, phone numbers, email addresses and Eircodes are removed, and the copy is not linked to your business or to the caller. Anonymised copies may be kept after the 90 days and used to develop and train ANSR's systems. To ask us not to keep anonymised copies of your calls, write to privacy@ansrmycall.com.
          </p>
          <p>
            Call audio is stored in the region we launch your number. Backups are encrypted. Payment details are handled by the processor — we keep last four digits and a status, not the full card.
          </p>
          <p>
            To export or delete your data, write to privacy@ansrmycall.com. We will answer in 30 days. This notice is a dummy for the product demo and is not legal advice.
          </p>
          <p>Controller: ANSR Ltd, Dublin, Ireland.</p>
        </div>
      </main>
    </MarketingShell>
  );
}
