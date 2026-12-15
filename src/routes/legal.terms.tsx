import { createFileRoute } from "@tanstack/react-router";
import { MarketingShell } from "@/components/marketing/shell";
import { LegalSection as S } from "@/components/marketing/legal";

export const Route = createFileRoute("/legal/terms")({
  head: () => ({ meta: [{ title: "Terms of service · ANSR" }] }),
  component: Terms,
});

function Terms() {
  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-2xl px-6 py-20">
        <p className="text-xs font-medium tracking-[0.18em] text-muted uppercase">Legal</p>
        <h1 className="mt-3 text-4xl font-medium tracking-tight">Terms of service</h1>
        <p className="mt-2 text-sm text-muted">Last updated 15 December 2026</p>
        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-strong">
          <S title="1. Who these terms are between">
            <p>
              These terms are between FUTURECHAT LIMITED (CRO 795253), Unit 5A Aston Green, Aston Village, Drogheda, Co. Louth, A92 D7D8, trading as ANSR ("we", "us"), and the business that signs up ("you"). ANSR is a service for businesses, not consumers. By signing up you confirm you can agree to these terms for your business.
            </p>
          </S>

          <S title="2. The service">
            <p>
              ANSR gives your business a phone number and an AI receptionist that answers calls, takes messages and quote requests, makes bookings, flags urgent calls, and on some plans records calls, rings customers before bookings and takes card payments. It works from the information you give it and, if you ask, from your public website.
            </p>
            <p>
              The receptionist is an AI and can make mistakes, such as mishearing a name or an address. Check bookings and messages, and keep your knowledge base accurate. ANSR is not an emergency service and does not give medical, legal or financial advice.
            </p>
          </S>

          <S title="3. Free trial">
            <p>
              The free trial needs no card. It lasts 24 hours or 60 minutes of calls, whichever comes first, and shows the Pro plan's features. When it ends, your account and number pause until you choose a plan. Unused trial minutes do not carry over.
            </p>
          </S>

          <S title="4. Plans and prices">
            <p>All prices include VAT and are charged monthly in advance.</p>
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Starter</strong> €99 a month, 100 answering minutes included.</li>
              <li><strong>Pro</strong> €149 a month, 250 answering minutes included.</li>
              <li><strong>Elite</strong> €249 a month, 400 answering minutes and 100 reminder-call minutes included, plus card payments on calls.</li>
            </ul>
            <p>
              Included minutes reset each month and do not carry over. Minutes past your plan are paid from prepaid credit: 15c a minute for answering on every plan, and 23c a minute for Elite reminder calls. Credit is bought by card in packs from €10, can top itself up automatically if you switch that on, and does not expire. If your included minutes are used up and your credit runs out, ANSR is completely suspended and does not answer or take messages until you top up. If your account stays suspended for 72 hours, your number is released and may be given to another business. We email you when the suspension starts and again 24 hours before the number is released. If you top up later, we give you a number again, your old one if it is still free. We strongly recommend switching on auto top-up.
            </p>
            <p>
              We may change prices by telling you by email at least 30 days before; the change applies from your next billing month after that.
            </p>
          </S>

          <S title="5. Card payments on calls (Elite)">
            <p>
              Card payments are processed by Stripe into your own Stripe account, under Stripe's terms. Callers type their card on their phone keypad into Stripe's secure system; ANSR never sees full card numbers. On each payment we take Stripe's card processing fee plus an ANSR fee of 0.25% + 35c. You are responsible for refunds, disputes and chargebacks on payments to your business.
            </p>
          </S>

          <S title="6. Your responsibilities">
            <ul className="list-disc space-y-2 pl-5">
              <li>Keep your knowledge base, prices and call rules accurate and lawful.</li>
              <li>Use ANSR only for lawful purposes, and not for unsolicited sales calls.</li>
              <li>Tell your customers, in your own privacy notice, that calls to your business are answered by an AI and recorded, and that you may ring them about their bookings.</li>
              <li>Only switch on reminder calls for customers who have booked with you.</li>
              <li>Keep your login details safe. You are responsible for what happens in your account.</li>
            </ul>
          </S>

          <S title="7. Your number">
            <p>
              The phone number we give you belongs to us and is lent to you while your account is active. You can forward your existing number to it. If your account closes, the number may be given to another business after 30 days.
            </p>
          </S>

          <S title="8. Data processing">
            <p>
              For your callers' and customers' personal data, you are the controller and we are your processor. We will:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>process it only to provide ANSR and on your documented instructions, which are these terms and your settings;</li>
              <li>make sure everyone who handles it is bound to confidentiality;</li>
              <li>keep it secure with appropriate technical and organisational measures;</li>
              <li>use only the sub-processors listed in our <a className="underline" href="/legal/privacy">Privacy policy</a>, under data processing terms at least as protective as these, and tell you by email before adding or replacing one so you can object;</li>
              <li>help you answer requests from people using their data protection rights, and with security, breach and impact assessment duties;</li>
              <li>tell you without undue delay after becoming aware of a personal data breach affecting your data;</li>
              <li>delete your data when your account closes, as set out in our Privacy policy, unless the law requires us to keep it; and</li>
              <li>give you the information needed to show we meet these obligations, and allow reasonable audits on notice.</li>
            </ul>
            <p>
              Data is processed for as long as you use ANSR. It covers callers and customers of your business, and includes contact details, call audio, recordings, transcripts, messages, bookings and payment status. We may also keep anonymised copies of calls, which no longer identify anyone, to improve ANSR; you can ask us to stop keeping copies of your calls.
            </p>
          </S>

          <S title="9. Cancelling and suspension">
            <p>
              You can cancel at any time by emailing ronanansr@gmail.com. Your plan runs to the end of the month you have paid for; we do not refund part months or unused included minutes.
            </p>
            <p>
              We may suspend or close an account that is unpaid, used unlawfully or puts the service or other customers at risk. Where we can, we will warn you first.
            </p>
          </S>

          <S title="10. Availability">
            <p>
              We work to keep ANSR answering around the clock, but it depends on phone networks and other providers, and we cannot promise it will never be interrupted. We may update and improve the service; we will not remove a main feature of your plan without telling you at least 30 days before.
            </p>
          </S>

          <S title="11. Liability">
            <p>
              Nothing in these terms limits liability that cannot be limited by law, including for death or personal injury caused by negligence, or fraud. Otherwise, we are not liable for loss of profit, business, bookings or goodwill, or for indirect loss, and our total liability in any 12 months is limited to the fees you paid us in those 12 months.
            </p>
          </S>

          <S title="12. Changes, law and contact">
            <p>
              We may update these terms; we will email you at least 30 days before an important change. These terms are governed by Irish law and the Irish courts have jurisdiction. Questions: <a className="underline" href="mailto:ronanansr@gmail.com">ronanansr@gmail.com</a>.
            </p>
          </S>
        </div>
      </main>
    </MarketingShell>
  );
}
