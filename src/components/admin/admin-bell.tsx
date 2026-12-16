import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * Master control's bell: every staff alert (new trials and sign-ups, payments, plan changes, setup
 * calls, demo-line calls, support messages, enquiries, number problems…), the same ones that go to
 * staff phones, shown inside the app. Tapping one opens the right part of master control.
 */

export type AdminNote = { id: string; kind: string; business_id: string | null; title: string; body: string | null; created_at: string };

const SEEN_KEY = "ansr.adminBellSeen";
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** The admin tab each kind of alert belongs to. */
export function tabForKind(kind: string): string {
  if (kind === "setup_call") return "setup";
  if (kind === "demo_call") return "demo";
  if (kind === "support_opened") return "support";
  if (kind === "enquiry") return "enquiries";
  if (kind.startsWith("number_")) return "numbers";
  if (kind === "payment_received" || kind === "payment_disputed") return "payments";
  if (kind === "credit_added" || kind === "topup_failed" || kind === "low_credit") return "transactions";
  if (kind === "ai_down" || kind === "fallback_voicemail") return "activity";
  return "accounts";
}

export function useAdminNotes(enabled: boolean) {
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [seenAt, setSeenAt] = useState(() => {
    try {
      return typeof window === "undefined" ? "" : (window.localStorage.getItem(SEEN_KEY) ?? "");
    } catch {
      return "";
    }
  });
  const reload = useCallback(async () => {
    const { data } = await supabase
      .from("admin_notifications")
      .select("id, kind, business_id, title, body, created_at")
      .not("title", "is", null)
      .order("created_at", { ascending: false })
      .limit(50);
    setNotes((data ?? []) as AdminNote[]);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void reload();
    const t = setInterval(() => void reload(), 20_000);
    return () => clearInterval(t);
  }, [enabled, reload]);
  const markSeen = useCallback(() => {
    const now = new Date().toISOString();
    setSeenAt(now);
    try {
      window.localStorage.setItem(SEEN_KEY, now);
    } catch {
      /* storage blocked */
    }
  }, []);
  const unread = notes.filter((n) => !seenAt || n.created_at > seenAt).length;
  return { notes, unread, seenAt, markSeen };
}

export function AdminBell({
  notes,
  unread,
  seenAt,
  markSeen,
  onPick,
}: {
  notes: AdminNote[];
  unread: number;
  seenAt: string;
  markSeen: () => void;
  onPick: (n: AdminNote) => void;
}) {
  const [open, setOpen] = useState(false);
  // What counted as new when the bell was opened, so those stay highlighted while it's open.
  const [openedFrom, setOpenedFrom] = useState(seenAt);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!open) {
            setOpenedFrom(seenAt);
            markSeen();
          }
          setOpen((o) => !o);
        }}
        aria-label={unread ? `${unread} new notifications` : "Notifications"}
        className={`relative grid size-9 place-items-center rounded-full border ${unread ? "border-[#D4FF3F] text-[#D4FF3F] shadow-[0_0_16px_rgba(212,255,63,.35)]" : "border-[#3F3F46] text-[#A1A1AA]"}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread ? (
          <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-[#FF5A5A] px-1 text-[11px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="fixed inset-x-4 top-16 z-50 rounded-2xl border border-[#2A2A2F] bg-[#121214] p-3 shadow-2xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[360px]">
          <p className="px-1 text-xs font-semibold tracking-[0.08em] text-[#8B8B93] uppercase">Notifications</p>
          {notes.length ? (
            <ul className="mt-2 max-h-[min(70vh,480px)] space-y-1.5 overflow-y-auto pr-0.5">
              {notes.map((n) => {
                const fresh = !openedFrom || n.created_at > openedFrom;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onPick(n);
                      }}
                      className={`w-full rounded-xl px-3 py-2 text-left ${fresh ? "bg-[#1A1F0A] ring-1 ring-[#3F4A12]" : "bg-[#1C1C20]"} hover:bg-[#232328]`}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="min-w-0 text-sm font-semibold text-[#FAFAF9] [overflow-wrap:anywhere]">{n.title}</span>
                        {fresh ? <span className="mt-1 size-2 flex-none rounded-full bg-[#D4FF3F]" aria-label="new" /> : null}
                      </span>
                      {n.body ? <span className="mt-0.5 line-clamp-2 block text-xs text-[#A1A1AA] [overflow-wrap:anywhere]">{n.body}</span> : null}
                      <span className="mt-0.5 block text-[11px] text-[#6B6B73]">{ago(n.created_at)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-1 py-3 text-sm text-[#8B8B93]">Nothing yet. New trials, payments, setup calls and more show up here.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
