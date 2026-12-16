import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { prettyPhone } from "@/lib/ansr/activity";
import { irishWhen } from "@/lib/ansr/support-hours";
import { DEMO_LINE } from "@/lib/ansr/demo-line";
import { toggleRecording } from "@/lib/ansr/recording";
import type { SetupCall } from "@/components/admin/setup-calls";

/**
 * Master control → Demo line: every call to "Ring our AI now" (041 214 0146), who rang, what they
 * asked, the recording and transcript, and whether they went on to book a setup call or start a trial.
 */

export type DemoCall = {
  id: string;
  started_at: string;
  caller_number: string | null;
  caller_name: string | null;
  duration_sec: number | null;
  outcome: string | null;
  summary: string | null;
  details: Record<string, string> | null;
  transcript: string | null;
  recording_url: string | null;
};
type Row = Record<string, any>;

const SEEN_KEY = "ansr.demoLineSeen";
const digits = (x?: string | null) => (x ?? "").replace(/\D/g, "").replace(/^00353/, "0").replace(/^353/, "0");
const mins = (s: number | null) => (s == null ? "" : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`);

/** Calls to the demo line, refreshed every 30 seconds while master control is open. */
export function useDemoLine(enabled: boolean) {
  const [calls, setCalls] = useState<DemoCall[] | null>(null);
  const [seenAt, setSeenAt] = useState<string>(() => {
    try {
      return typeof window === "undefined" ? "" : (window.localStorage.getItem(SEEN_KEY) ?? "");
    } catch {
      return "";
    }
  });
  const reload = useCallback(async () => {
    const { data: biz } = await supabase.from("businesses").select("id").eq("trade", "ansr").eq("internal", true).limit(1).maybeSingle();
    if (!biz) return setCalls([]);
    const { data } = await supabase
      .from("calls")
      .select("id, started_at, caller_number, caller_name, duration_sec, outcome, summary, details, transcript, recording_url")
      .eq("business_id", biz.id)
      .order("started_at", { ascending: false })
      .limit(300);
    setCalls((data ?? []) as DemoCall[]);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void reload();
    const t = setInterval(() => void reload(), 30_000);
    return () => clearInterval(t);
  }, [enabled, reload]);
  const fresh = (calls ?? []).filter((c) => !seenAt || c.started_at > seenAt).length;
  const markSeen = useCallback(() => {
    const now = new Date().toISOString();
    setSeenAt(now);
    try {
      window.localStorage.setItem(SEEN_KEY, now);
    } catch {
      /* storage blocked */
    }
  }, []);
  return { calls, reload, fresh, markSeen };
}

export function AdminDemoLine(props: {
  calls: DemoCall[] | null;
  markSeen: () => void;
  setupCalls: SetupCall[] | null;
  businesses: Row[];
  members: Row[];
  profiles: Row[];
}) {
  const { calls, markSeen } = props;
  const [open, setOpen] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  // Looking at this page counts as seeing the calls (clears the tab's number).
  useEffect(() => {
    if (calls?.length) markSeen();
  }, [calls, markSeen]);

  // Which callers went on to become an ANSR account (same mobile or business number).
  const accountFor = useMemo(() => {
    const byPhone = new Map<string, Row>();
    for (const b of props.businesses) {
      const owner = props.members.find((m) => m.business_id === b.id && m.role === "owner");
      const p = props.profiles.find((x) => x.id === owner?.user_id);
      for (const n of [digits(p?.mobile), digits(b.business_phone)]) if (n.length >= 7) byPhone.set(n, b);
    }
    return (num: string | null) => (num ? (byPhone.get(digits(num)) ?? null) : null);
  }, [props.businesses, props.members, props.profiles]);
  const bookedSetup = useCallback(
    (num: string | null) => (num ? (props.setupCalls ?? []).find((s) => digits(s.phone) === digits(num)) ?? null : null),
    [props.setupCalls],
  );

  const list = useMemo(() => calls ?? [], [calls]);
  const stats = useMemo(() => {
    const day = Date.now() - 86400_000;
    const week = Date.now() - 7 * 86400_000;
    const callers = new Set(list.map((c) => digits(c.caller_number)).filter(Boolean));
    const booked = [...callers].filter((n) => bookedSetup(n)).length;
    const became = [...callers].filter((n) => accountFor(n)).length;
    return [
      ["Today", list.filter((c) => new Date(c.started_at).getTime() > day).length, "calls"],
      ["This week", list.filter((c) => new Date(c.started_at).getTime() > week).length, "calls"],
      ["Callers", callers.size, "numbers"],
      ["Setup calls", booked, "booked"],
      ["Signed up", became, "callers"],
      ["Average", mins(Math.round(list.reduce((n, c) => n + (c.duration_sec ?? 0), 0) / Math.max(1, list.length))), "call length"],
    ] as const;
  }, [list, bookedSetup, accountFor]);

  return (
    <section className="rounded-2xl border border-[#232328] bg-[#121214] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Ring our AI now · {DEMO_LINE.display}</h2>
        <a href={DEMO_LINE.tel} className="text-sm font-semibold text-[#D4FF3F] no-underline">
          Ring it yourself
        </a>
      </div>
      <p className="mt-1 text-xs text-[#8B8B93]">People test-calling ANSR from the website. Each one is a warm lead: you also get a phone alert for every call.</p>

      <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-6">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="min-w-0 rounded-xl border border-[#232328] bg-[#0A0A0B] p-3">
            <p className="truncate text-[11px] text-[#A1A1AA]">{label}</p>
            <p className="mt-0.5 text-xl font-semibold">{value}</p>
            <p className="truncate text-[11px] text-[#8B8B93]">{sub}</p>
          </div>
        ))}
      </div>

      <ul className="mt-4 space-y-3">
        {calls === null ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">Loading…</li>
        ) : list.length === 0 ? (
          <li className="py-8 text-center text-sm text-[#8B8B93]">No calls to the demo line yet. They'll show here as they come in.</li>
        ) : (
          list.map((c) => {
            const acct = accountFor(c.caller_number);
            const setup = bookedSetup(c.caller_number);
            const d = c.details ?? {};
            const extra = Object.entries(d).filter(([k]) => !/^(ring back on|when|notes)$/i.test(k));
            return (
              <li key={c.id} className="rounded-2xl border border-[#232328] bg-[#0A0A0B] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold [overflow-wrap:anywhere]">
                      {c.caller_name || "Caller"}
                      {d.Trade ? <span className="font-normal text-[#A1A1AA]"> · {d.Trade}</span> : null}
                      {d.Business ? <span className="font-normal text-[#A1A1AA]"> · {d.Business}</span> : null}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8B8B93]">
                      {irishWhen(c.started_at)} · {mins(c.duration_sec)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {setup ? <span className="rounded-full bg-[#D4FF3F] px-2.5 py-0.5 text-xs font-semibold text-[#0A0A0B]">Setup call booked</span> : null}
                    {acct ? (
                      <span className="rounded-full bg-[#1F3A24] px-2.5 py-0.5 text-xs font-semibold text-[#8BF5A5]">
                        Signed up: {acct.name} · {acct.plan}
                      </span>
                    ) : null}
                  </div>
                </div>
                {c.caller_number ? (
                  <a href={`tel:${c.caller_number}`} className="mt-2 inline-block text-sm font-semibold text-[#D4FF3F] no-underline">
                    📞 {prettyPhone(c.caller_number)}
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-[#8B8B93]">Number hidden</p>
                )}
                {c.summary ? <p className="mt-2 text-sm text-[#D4D4D8]">{c.summary}</p> : null}
                {extra.length ? (
                  <p className="mt-1.5 text-xs text-[#A1A1AA] [overflow-wrap:anywhere]">{extra.map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {c.recording_url ? (
                    <button
                      onClick={() => void toggleRecording(c.id, c.id, setPlaying)}
                      className="inline-flex min-h-9 items-center rounded-full border border-[#3F3F46] px-3.5 text-[13px] font-semibold"
                    >
                      {playing === c.id ? "❚❚ Pause" : "▶ Play recording"}
                    </button>
                  ) : null}
                  {c.transcript ? (
                    <button
                      onClick={() => setOpen(open === c.id ? null : c.id)}
                      className="inline-flex min-h-9 items-center rounded-full border border-[#3F3F46] px-3.5 text-[13px] font-semibold"
                    >
                      {open === c.id ? "Hide transcript" : "Transcript"}
                    </button>
                  ) : null}
                </div>
                {open === c.id && c.transcript ? (
                  <pre className="mt-3 max-h-80 overflow-y-auto rounded-xl bg-[#121214] p-3 text-[13px] leading-relaxed whitespace-pre-wrap text-[#D4D4D8] [font-family:inherit]">
                    {c.transcript}
                  </pre>
                ) : null}
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
