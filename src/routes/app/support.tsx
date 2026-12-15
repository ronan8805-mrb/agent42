import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useSessionUser } from "@/lib/store";
import { listTickets, openTicket, seenSince, unreadForCustomer, watchSupport, type SupportTicket } from "@/lib/ansr/support";
import { StatusPill, SupportThread } from "@/components/support/thread";

export const Route = createFileRoute("/app/support")({ component: Support });

const TOPICS = ["My ANSR number", "Calls & answers", "Knowledge base", "Billing & invoices", "Something else"];

function Support() {
  const user = useSessionUser();
  const real = user?.source === "supabase" && !!user.businessId;
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [tick, setTick] = useState(0);

  const load = useCallback(() => {
    if (!real) return;
    listTickets(user!.businessId)
      .then((t) => {
        setTickets(t);
        setTick((n) => n + 1);
      })
      .catch(() => setTickets((t) => t ?? []));
  }, [real, user]);

  useEffect(() => {
    load();
    if (!real) return;
    return watchSupport(load);
  }, [load, real]);

  if (!user) return null;
  const current = tickets?.find((t) => t.id === openId) ?? null;

  return (
    <div className="ansr-site mx-auto max-w-3xl space-y-5 text-[#FAFAF9]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
          <p className="mt-1 text-sm text-[#8B8B93]">Message the ANSR team about anything. We usually reply within a few hours.</p>
        </div>
        {real && !writing ? (
          <button onClick={() => { setWriting(true); setOpenId(null); }} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B]">
            New message
          </button>
        ) : null}
      </div>

      {!real ? (
        <div className="rounded-2xl border border-[#232328] bg-[#121214] p-5 text-sm text-[#A1A1AA]">
          Support messages are for real ANSR accounts. Demo accounts can use{" "}
          <Link to="/app/messages" className="font-semibold text-[#D4FF3F]">
            Messages
          </Link>
          .
        </div>
      ) : (
        <>
          {writing ? (
            <NewTicket
              businessId={user.businessId!}
              onCancel={() => setWriting(false)}
              onSent={(id) => {
                setWriting(false);
                setOpenId(id);
                load();
              }}
            />
          ) : null}

          {current ? (
            <div className="space-y-2">
              <button onClick={() => setOpenId(null)} className="text-sm font-semibold text-[#D4FF3F]">
                ← All messages
              </button>
              <SupportThread ticket={current} staff={false} refreshKey={tick} onChanged={load} />
            </div>
          ) : (
            <ul className="divide-y divide-[#1F1F23] overflow-hidden rounded-2xl border border-[#232328] bg-[#121214]">
              {tickets === null ? (
                <li className="px-4 py-8 text-center text-sm text-[#8B8B93]">Loading…</li>
              ) : tickets.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-[#8B8B93]">No messages yet. Tap “New message” to contact us.</li>
              ) : (
                tickets.map((t) => {
                  const fresh = unreadForCustomer(t);
                  return (
                    <li key={t.id} className={fresh ? "bg-[#14170C]" : ""}>
                      <button onClick={() => setOpenId(t.id)} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#17171A]">
                        <span className="flex min-w-0 items-start gap-2.5">
                          {fresh ? <span className="mt-2 size-2 flex-none rounded-full bg-[#D4FF3F]" aria-hidden="true" /> : null}
                          <span className="min-w-0">
                            <span className={`block truncate text-[15px] ${fresh ? "font-bold" : "font-semibold"}`}>{t.subject}</span>
                            <span className={`block truncate text-sm ${fresh ? "text-[#E4E4E7]" : "text-[#8B8B93]"}`}>
                              {t.last_from_staff ? "ANSR: " : "You: "}
                              {t.last_message}
                            </span>
                            {!t.last_from_staff && t.last_customer_at && seenSince(t.staff_seen_at, t.last_customer_at) ? (
                              <span className="block text-xs font-semibold text-[#D4FF3F]">✓✓ Seen by ANSR</span>
                            ) : null}
                          </span>
                        </span>
                        <span className="flex flex-none flex-col items-end gap-1">
                          {fresh ? <span className="rounded-full bg-[#D4FF3F] px-2 py-0.5 text-[10px] font-bold text-[#0A0A0B]">NEW REPLY</span> : null}
                          <StatusPill status={t.status} />
                        </span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function NewTicket({ businessId, onSent, onCancel }: { businessId: string; onSent: (id: string) => void; onCancel: () => void }) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const field = "w-full rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-[15px] text-[#FAFAF9] placeholder:text-[#6B6B73]";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    try {
      const id = await openTicket(businessId, subject.trim() || topic, body.trim());
      toast.success("Sent. We'll reply here.");
      onSent(id);
    } catch (err) {
      toast.error(`Couldn't send: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-[#232328] bg-[#121214] p-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Topic">
        {TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={topic === t}
            onClick={() => setTopic(t)}
            className={
              topic === t
                ? "rounded-full border border-[#D4FF3F] bg-[#D4FF3F] px-3 py-1.5 text-[13px] font-semibold text-[#0A0A0B]"
                : "rounded-full border border-[#2A2A2F] px-3 py-1.5 text-[13px] text-[#C4C4CC]"
            }
          >
            {t}
          </button>
        ))}
      </div>
      <label className="block text-sm text-[#A1A1AA]">
        Subject <span className="text-[#6B6B73]">(optional)</span>
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={topic} maxLength={140} className={`${field} mt-1 min-h-[44px]`} />
      </label>
      <label className="block text-sm text-[#A1A1AA]">
        Message
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required placeholder="Tell us what's happening or what you need." className={`${field} mt-1 py-2.5`} />
      </label>
      <div className="flex items-center gap-2">
        <button type="submit" disabled={busy || !body.trim()} className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-50">
          {busy ? "Sending…" : "Send to ANSR"}
        </button>
        <button type="button" onClick={onCancel} className="min-h-[44px] rounded-full px-4 text-sm text-[#A1A1AA]">
          Cancel
        </button>
      </div>
    </form>
  );
}
