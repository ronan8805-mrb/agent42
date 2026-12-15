// A real business's calls and bookings from Supabase (row-level security keeps
// each business to its own). Used by the dashboard and the Calls, Messages and
// Calendar pages for real accounts.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type RealCall = {
  id: string;
  caller_number: string;
  caller_name: string | null;
  started_at: string;
  duration_sec: number;
  outcome: string | null;
  urgent: boolean;
  urgent_done_at: string | null;
  summary: string | null;
  details: Record<string, unknown> | null;
  transcript: string | null;
  recording_url: string | null;
  billed_from: string | null;
  /** "outbound" for Elite reminder calls. */
  direction?: string | null;
};

export type RealBooking = {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  service: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string;
  details: Record<string, unknown> | null;
  payment_status?: "deposit_paid" | "paid" | null;
};

/** This period's minutes from business_overview: answering (inbound) and reminder (outbound). */
export type RealUsage = {
  plan: string;
  included_minutes: number;
  extra_rate_cents: number | null;
  minutes_used: number;
  balance_cents: number | null;
  outbound_included_minutes: number;
  outbound_rate_cents: number;
  outbound_minutes_used: number;
};

const CALL_COLS =
  "id, caller_number, caller_name, started_at, duration_sec, outcome, urgent, urgent_done_at, summary, details, transcript, recording_url, billed_from, direction";

export function useRealActivity(businessId: string | undefined, enabled: boolean) {
  const [calls, setCalls] = useState<RealCall[] | null>(null);
  const [bookings, setBookings] = useState<RealBooking[] | null>(null);
  const [usage, setUsage] = useState<RealUsage | null>(null);

  const load = useCallback(async () => {
    if (!enabled || !businessId) return;
    // 8 weeks, for the statistics' weekly trend and repeat callers.
    const since = new Date(Date.now() - 56 * 864e5).toISOString();
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from.getTime() + 14 * 864e5);
    const [c, b, u] = await Promise.all([
      supabase.from("calls").select(CALL_COLS).eq("business_id", businessId).gte("started_at", since).order("started_at", { ascending: false }).limit(1500),
      supabase
        .from("bookings")
        .select("id, customer_name, customer_phone, service, starts_at, ends_at, status, details, payment_status")
        .eq("business_id", businessId)
        .gte("starts_at", from.toISOString())
        .lt("starts_at", to.toISOString())
        .neq("status", "cancelled")
        .order("starts_at", { ascending: true }),
      supabase
        .from("business_overview")
        .select("plan, included_minutes, extra_rate_cents, minutes_used, balance_cents, outbound_included_minutes, outbound_rate_cents, outbound_minutes_used")
        .eq("business_id", businessId)
        .maybeSingle(),
    ]);
    setCalls((c.data ?? []) as RealCall[]);
    setBookings((b.data ?? []) as RealBooking[]);
    if (u.data) setUsage(u.data as RealUsage);
  }, [businessId, enabled]);

  useEffect(() => {
    void load();
    if (!enabled) return;
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load, enabled]);

  const markUrgentDone = useCallback(
    async (id: string) => {
      await supabase.from("calls").update({ urgent_done_at: new Date().toISOString() }).eq("id", id);
      void load();
    },
    [load],
  );

  return { calls, bookings, usage, reload: load, markUrgentDone };
}

// ---- formatting shared by the pages
export function prettyPhone(n: string) {
  const d = n.replace(/\D/g, "").replace(/^353/, "0");
  if (d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  if (d.length === 9) return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
  return n;
}
export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
export const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short" });
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const isToday = (iso: string) => sameDay(new Date(iso), new Date());
export function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  return dayLabel(iso);
}
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
export const OUTCOME: Record<string, string> = {
  booked: "Booked",
  order: "Order taken",
  urgent: "Urgent",
  message: "Message",
  quote: "Quote",
  answered: "Answered",
  declined: "Declined",
  missed: "Missed",
};
