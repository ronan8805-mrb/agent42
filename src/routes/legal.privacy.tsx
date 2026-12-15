import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { LegalSection as S } from "@/components/marketing/legal";

export const Route = createFileRoute("/legal/privacy")({
  head: () => ({ meta: [{ title: "Privacy policy · ANSR" }] }),
  component: Privacy,
});

function Privacy() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-2xl px-6 py-20">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Legal</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tight">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated 15 December 2026</p>
        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-strong">
          <S title="Who we are">
            <p>
              ANSR (ansrmycall.com) is run by FUTURECHAT LIMITED, a company registered in Ireland (CRO 795253), Unit 5A Aston Green, Aston Village, Drogheda, Co. Louth, A92 D7D8. In this policy "ANSR", "we" and "us" mean FUTURECHAT LIMITED.
            </p>
            <p>
              ANSR is an AI receptionist: it answers phone calls for businesses, takes messages and bookings, and can call their customers before a booking. Questions about privacy: <a className="underline" href="mailto:ronanansr@gmail.com">ronanansr@gmail.com</a>.
            </p>
          </S>

          <S title="Our two roles">
            <p>
              <strong>For businesses that sign up</strong>, we are the controller of their account and billing details.
            </p>
            <p>
              <strong>For people who ring a business that uses ANSR</strong> (callers), the business is the controller and decides why their calls are answered and recorded. We process callers' details on the business's behalf, under the data processing terms in our <a className="underline" href="/legal/terms">Terms of service</a>. If you rang a business, the quickest way to use your rights is to contact that business; you can also write to us and we will pass your request on and help them answer it.
            </p>
          </S>

          <S title="What we collect">
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Account details:</strong> name, email, phone, business name, address, trade, plan, sign-in records.</li>
              <li><strong>Business information:</strong> what the business puts into its knowledge base (prices, hours, services, call rules) and text read from its public website when it asks us to.</li>
              <li><strong>Calls:</strong> the caller's number, the time and length of the call, the audio while the call happens, a recording, a written transcript and summary, and what the caller tells the receptionist (for example their name, address, booking or message).</li>
              <li><strong>Bookings and reminder calls:</strong> booking details and whether the customer confirmed, moved or cancelled.</li>
              <li><strong>Payments:</strong> businesses pay us by card through Stripe. When a caller pays a business by card on a call, they type the card on their keypad into Stripe's secure system. We never see or keep full card numbers; we keep the amount, the last four digits, the status and the email for the receipt.</li>
              <li><strong>Usage:</strong> minutes used, credit and top-ups, and technical logs that keep the service running and secure.</li>
            </ul>
          </S>

          <S title="How calls are answered">
            <p>
              Every call starts by saying it is answered by an AI receptionist. The caller's audio is sent live to our AI providers to understand what is said and to reply. The AI uses the business's own information to answer, take messages and make bookings. It does not make decisions that have legal or similarly significant effects on callers; the business stays responsible for its bookings and follow-up.
            </p>
            <p>
              Calls are recorded and transcribed so the business can listen back and check what was said.
            </p>
          </S>

          <S title="Why we use it, and our legal basis">
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>To provide the service</strong> to businesses that sign up (performance of our contract with them), and to process callers' details on the business's instructions.</li>
              <li><strong>To bill and keep accounts</strong> (contract and legal obligation, including tax records).</li>
              <li><strong>To keep the service secure, fix faults and prevent misuse</strong> (legitimate interests).</li>
              <li><strong>To improve ANSR</strong> using anonymised copies of calls, described below (legitimate interests).</li>
              <li><strong>To send service emails</strong> such as receipts, password resets and account notices (contract). We do not send marketing to callers.</li>
            </ul>
          </S>

          <S title="Anonymised copies to improve ANSR">
            <p>
              When a call ends, we keep an anonymised copy of its transcript and summary with the trade, outcome and length of the call. Before it is kept, names, phone numbers, email addresses and Eircodes are removed, and the copy is not linked to the business or the caller. We use these copies to develop and train ANSR's own systems, and keep them after the recording is deleted. A business can ask us to stop keeping copies of its calls by writing to ronanansr@gmail.com.
            </p>
          </S>

          <S title="Who we share it with">
            <p>We do not sell personal data. We use these service providers, each bound by a data processing agreement:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Twilio</strong> (phone numbers, calls and call recordings), USA and EU.</li>
              <li><strong>xAI</strong> (the AI that listens and replies on calls, and reads business websites), USA.</li>
              <li><strong>Cartesia</strong> (the Irish voice used on some businesses' calls), USA.</li>
              <li><strong>Supabase</strong> (our database), hosted in Ireland.</li>
              <li><strong>Railway</strong> (the server that connects calls) and <strong>Vercel</strong> (our website), USA and EU.</li>
              <li><strong>Stripe</strong> (subscription payments, credit and card payments on calls), Ireland and USA.</li>
              <li><strong>Google</strong>, only if a business connects its Google Calendar, to put bookings in it.</li>
            </ul>
            <p>
              We may also share information if the law requires it, or to protect people from harm.
            </p>
          </S>

          <S title="Transfers outside the EU">
            <p>
              Some providers are in the USA. Where data leaves the European Economic Area, it is protected by the EU-US Data Privacy Framework where the provider is certified, or by the European Commission's standard contractual clauses.
            </p>
          </S>

          <S title="How long we keep it">
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Call recordings and full transcripts:</strong> 90 days, then deleted.</li>
              <li><strong>Call summaries, messages and bookings:</strong> while the business has an account, and deleted within 90 days after it closes.</li>
              <li><strong>Billing and payment records:</strong> 6 years, as Irish tax law requires.</li>
              <li><strong>Anonymised copies:</strong> kept, as they no longer identify anyone.</li>
            </ul>
          </S>

          <S title="Keeping it safe">
            <p>
              Data is encrypted in transit and at rest. Each business can only see its own calls. A small number of ANSR staff can view a business's dashboard, calls and recordings to support it, fix faults and check the quality of the service; every time they open an account is logged. Card details are handled only by Stripe.
            </p>
          </S>

          <S title="Your rights">
            <p>
              You can ask to see, correct, delete or move your data, to restrict how it is used, or object to it being used. Write to <a className="underline" href="mailto:ronanansr@gmail.com">ronanansr@gmail.com</a> and we will answer within one month. You can also complain to the Data Protection Commission (<a className="underline" href="https://www.dataprotection.ie" rel="noreferrer" target="_blank">dataprotection.ie</a>).
            </p>
          </S>

          <S title="Cookies">
            <p>We only use the cookies and browser storage needed to sign you in and run your dashboard. We do not use advertising cookies.</p>
          </S>

          <S title="Changes">
            <p>If we change this policy we will update the date above, and tell businesses by email before an important change takes effect.</p>
          </S>
        </div>
      </main>
    </MarketingShell>
  );
}
