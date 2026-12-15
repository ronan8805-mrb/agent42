import { recordingLink } from "@/lib/ansr/recording";
// Calls, Messages and Calendar pages for real accounts, from Supabase.
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSessionUser } from "@/lib/store";
import { CalendarEditor } from "@/components/app/calendar-editor";
import {
  OUTCOME,
  dayLabel,
  hhmm,
  isToday,
  mmss,
  prettyPhone,
  useRealActivity,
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
          </div>
          {c.recording_url ? (
            <RecordingPlayer callId={c.id} />
          ) : null}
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

/** Calendar for real accounts: view, add, edit, cancel, and block time off. */
export function RealCalendar() {
  return <CalendarEditor />;
}

/** A call's recording, with a playback link fetched when the call is opened (links last an hour). */
function RecordingPlayer({ callId }: { callId: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void recordingLink(callId).then((l) => {
      if (!live) return;
      if (l) setSrc(l);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [callId]);
  if (failed) return <p className="text-sm text-[#8B8B93]">Recording not available right now.</p>;
  if (!src) return <p className="text-sm text-[#8B8B93]">Loading recording…</p>;
  return <audio controls preload="none" src={src} aria-label="Call recording" style={{ width: "100%", height: 44, colorScheme: "dark" }} />;
}
