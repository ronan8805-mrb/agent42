import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  listMessages,
  markSeen,
  seenSince,
  sendMessage,
  unreadForCustomer,
  unreadForStaff,
  setTicketStatus,
  STATUS_LABEL,
  type SupportMessage,
  type SupportTicket,
} from "@/lib/ansr/support";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function StatusPill({ status }: { status: SupportTicket["status"] }) {
  const tone =
    status === "open"
      ? "border-[#FFB27A] text-[#FFB27A]"
      : status === "pending"
        ? "border-[#D4FF3F] text-[#D4FF3F]"
        : "border-[#3F3F46] text-[#8B8B93]";
  return <span className={`flex-none rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{STATUS_LABEL[status]}</span>;
}

/** One support conversation. `staff` = viewed by the ANSR team. */
export function SupportThread({
  ticket,
  staff,
  refreshKey,
  onChanged,
  title,
}: {
  ticket: SupportTicket;
  staff: boolean;
  refreshKey: number;
  onChanged: () => void;
  title?: string;
}) {
  const [msgs, setMsgs] = useState<SupportMessage[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    listMessages(ticket.id)
      .then(setMsgs)
      .catch(() => setMsgs((m) => m ?? []));
  }, [ticket.id]);
  useEffect(() => {
    load();
  }, [load, refreshKey]);
  // Opening the conversation marks it read (only when there's something new, so it doesn't loop).
  const needsSeen = staff ? unreadForStaff(ticket) : unreadForCustomer(ticket);
  useEffect(() => {
    if (needsSeen) void markSeen(ticket.id).then(onChanged);
  }, [needsSeen, ticket.id, onChanged]);
  // Braces matter: newer Chrome returns a Promise from scrollIntoView, and an effect
  // that returns anything but a function crashes the page when React cleans it up.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [msgs?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await sendMessage(ticket.id, body);
      setText("");
      load();
      onChanged();
    } catch (err) {
      toast.error(`Couldn't send: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function status(s: SupportTicket["status"]) {
    try {
      await setTicketStatus(ticket.id, s);
      onChanged();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="flex min-h-0 flex-col rounded-2xl border border-[#232328] bg-[#121214]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1F23] px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{ticket.subject}</p>
          <p className="text-xs text-[#8B8B93]">{title ?? `Opened ${when(ticket.created_at)}`}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={ticket.status} />
          {ticket.status === "resolved" ? (
            <button onClick={() => void status("open")} className="rounded-full border border-[#3F3F46] px-3 py-1 text-xs font-semibold">
              Reopen
            </button>
          ) : (
            <button onClick={() => void status("resolved")} className="rounded-full border border-[#3F3F46] px-3 py-1 text-xs font-semibold">
              Mark solved
            </button>
          )}
        </div>
      </div>

      <div className="flex max-h-[55vh] min-h-[180px] flex-col gap-2 overflow-y-auto px-4 py-3" aria-live="polite">
        {msgs === null ? (
          <p className="py-6 text-center text-sm text-[#8B8B93]">Loading…</p>
        ) : (
          msgs.map((m, i) => {
            const mine = m.from_staff === staff;
            // Under your latest message: has the other side opened it yet?
            const latestMine = mine && !msgs.slice(i + 1).some((x) => x.from_staff === staff);
            const otherSeen = staff ? ticket.customer_seen_at : ticket.staff_seen_at;
            const seen = latestMine && seenSince(otherSeen, m.created_at);
            return (
              <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                    mine ? "rounded-br-md bg-[#D4FF3F] text-[#0A0A0B]" : "rounded-bl-md bg-[#1C1C20] text-[#FAFAF9]"
                  }`}
                >
                  {m.body}
                </div>
                <span className="mt-0.5 px-1 text-[11px] text-[#6B6B73]">
                  {m.from_staff ? "ANSR support" : staff ? "Customer" : "You"} · {when(m.created_at)}
                  {latestMine ? (
                    seen ? (
                      <b className="ml-1.5 font-semibold text-[#D4FF3F]">✓✓ SEEN{otherSeen ? ` ${when(otherSeen)}` : ""}</b>
                    ) : (
                      <span className="ml-1.5">✓ Sent{staff ? ", not opened yet" : ""}</span>
                    )
                  ) : null}
                </span>
              </div>
            );
          })
        )}
        <div ref={end} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-[#1F1F23] p-3">
        <label className="sr-only" htmlFor={`reply-${ticket.id}`}>
          Reply
        </label>
        <textarea
          id={`reply-${ticket.id}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void send(e);
          }}
          rows={2}
          placeholder={staff ? "Reply to the customer…" : "Write a message…"}
          className="min-h-[44px] flex-1 resize-y rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 py-2.5 text-[15px] text-[#FAFAF9] placeholder:text-[#6B6B73]"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          className="min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
