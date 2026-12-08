// Calls, Messages and Calendar pages for real accounts, from Supabase.
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSessionUser } from "@/lib/store";
import { CalendarConnect } from "@/components/app/calendar-connect";
import {
  OUTCOME,
  dayLabel,
  hhmm,
  isToday,
  mmss,
  prettyPhone,
  useRealActivity,
  type RealBooking,
  type RealCall,
} from "@/lib/ansr/activity";

const card = "rounded-2xl border border-[#232328] bg-[#121214]";

function Empty({ children }: { children: React.ReactNode }) {
  return <div className={`${card} px-5 py-10 text-center text-sm text-[#8B8B93]`}>{children}</div>;
}

function Pill({ c }: { c: RealCall }) {
  const o = c.urgent ? "urgent" : c.outcome || "answered";
  const tone =
    o === "urgent" ? "border-[#FF8A3D] text-[#FFB27A]" : o === "booked" || o === "order" ? "border-[#D4FF3F] text-[#D4FF3F]" : "border-[#3F3F46] text-[#D4D4D8]";
  return <span className={`flex-none rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{OUTCOME[o] ?? o}</span>;
}

function CallRow({ c }: { c: RealCall }) {
  const [open, setOpen] = useState(false);
  const details = Object.entries(c.details ?? {}).filter(([, v]) => v !== null && v !== "" && typeof v !== "object");
  return (
    <li className="border-t border-[#1F1F23] px-4 py-3 first:border-t-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start justify-between gap-3 text-left">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold">
            {c.caller_name || "Unknown caller"} <span className="font-normal text-[#D4FF3F]">{prettyPhone(c.caller_number)}</span>
          </span>
          <span className="block text-sm text-[#A1A1AA]">
            {c.summary || "Call"} · <span className="text-[#6B6B73]">{isToday(c.started_at) ? hhmm(c.started_at) : `${dayLabel(c.started_at)} ${hhmm(c.started_at)}`} · {mmss(c.duration_sec)}</span>
          </span>
        </span>
        <Pill c={c} />
      </button>
      {open ? (
        <div className="mt-3 space-y-3 rounded-xl border border-[#232328] bg-[#0A0A0B] p-3 text-sm">
          {details.length ? (
            <dl className="grid gap-2 sm:grid-cols-2">
              {details.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs tracking-wide text-[#8B8B93] uppercase">{k.replace(/_/g, " ")}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {c.transcript ? <p className="whitespace-pre-wrap text-[#D4D4D8]">{c.transcript}</p> : <p className="text-[#8B8B93]">No transcript for this call.</p>}
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${c.caller_number}`} className="font-semibold text-[#D4FF3F]">
              Call back
            </a>
            {c.recording_url ? (
              <a href={c.recording_url} target="_blank" rel="noreferrer" className="font-semibold text-[#D4FF3F]">
                Play recording
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </li>
  );
}

export function RealCalls({ only }: { only?: "messages" }) {
  const user = useSessionUser();
  const { calls } = useRealActivity(user?.businessId, true);
  const list = (calls ?? []).filter((c) => (only === "messages" ? c.outcome === "message" || c.outcome === "quote" || c.urgent : true));
  const title = only === "messages" ? "Messages" : "Calls";
  const sub =
    only === "messages"
      ? "Messages, quote requests and urgent calls ANSR took for you."
      : "Every call ANSR answered in the last 30 days. Tap one for the details.";
  return (
    <div className="mx-auto max-w-3xl space-y-4 text-[#FAFAF9]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-[#8B8B93]">{sub}</p>
      </div>
      {calls === null ? (
        <Empty>Loading…</Empty>
      ) : list.length === 0 ? (
        <Empty>
          {only === "messages" ? "No messages yet." : "No calls yet."} Once your calls are diverted to your{" "}
          <Link to="/app/numbers" className="font-semibold text-[#D4FF3F]">
            ANSR number
          </Link>
          , they appear here.
        </Empty>
      ) : (
        <ul className={card}>
          {list.map((c) => (
            <CallRow key={c.id} c={c} />
          ))}
        </ul>
      )}
    </div>
  );
}

export function RealCalendar() {
  const user = useSessionUser();
  const { bookings } = useRealActivity(user?.businessId, true);
  const groups = new Map<string, RealBooking[]>();
  for (const b of bookings ?? []) {
    const k = new Date(b.starts_at).toDateString();
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4 text-[#FAFAF9]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <p className="mt-1 text-sm text-[#8B8B93]">Bookings ANSR made for the next two weeks.</p>
      </div>
      <CalendarConnect />
      {bookings === null ? (
        <Empty>Loading…</Empty>
      ) : groups.size === 0 ? (
        <Empty>Nothing booked yet. When ANSR books a caller in, it shows up here.</Empty>
      ) : (
        [...groups.entries()].map(([day, list]) => (
          <section key={day} className={card}>
            <h2 className="border-b border-[#1F1F23] px-4 py-3 text-[15px] font-semibold">
              {isToday(list[0].starts_at) ? "Today" : dayLabel(list[0].starts_at)}
            </h2>
            <ul>
              {list.map((b) => (
                <li key={b.id} className="flex items-start justify-between gap-3 border-t border-[#1F1F23] px-4 py-3 first:border-t-0">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold">
                      {hhmm(b.starts_at)} · {b.service || "Booking"}
                    </span>
                    <span className="block text-sm text-[#A1A1AA]">
                      {b.customer_name}
                      {b.customer_phone ? (
                        <>
                          {" · "}
                          <a href={`tel:${b.customer_phone}`} className="text-[#D4FF3F]">
                            {prettyPhone(b.customer_phone)}
                          </a>
                        </>
                      ) : null}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    {b.payment_status ? (
                      <span className="rounded-full bg-[#D4FF3F] px-2.5 py-0.5 text-xs font-semibold text-[#0A0A0B]">
                        {b.payment_status === "paid" ? "Paid" : "Deposit paid"}
                      </span>
                    ) : null}
                    {b.status === "pending" ? <span className="rounded-full border border-[#FFB27A] px-2.5 py-0.5 text-xs text-[#FFB27A]">To confirm</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
