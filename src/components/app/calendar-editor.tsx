// The business's calendar: everything ANSR booked, plus bookings and time off added by hand.
// Two weeks at a time, in Irish time. Changes go straight to the bookings table (members
// can add, edit and cancel their own); triggers keep Google Calendar and reminder calls in step.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useSessionUser } from "@/lib/store";
import { prettyPhone } from "@/lib/ansr/activity";
import { addDays, dayHeading, dublinDate, dublinTime, dublinToUtc, todayDublin } from "@/lib/ansr/dublin-time";
import { CalendarConnect } from "@/components/app/calendar-connect";

type Booking = {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  service: string | null;
  starts_at: string;
  ends_at: string | null;
  status: "confirmed" | "pending" | "cancelled";
  details: Record<string, unknown> | null;
  payment_status: "deposit_paid" | "paid" | null;
  call_id: string | null;
};

const COLS = "id, customer_name, customer_phone, service, starts_at, ends_at, status, details, payment_status, call_id";
const DAYS = 14;
const card = "rounded-2xl border border-[#232328] bg-[#121214]";
const input = "min-h-[44px] w-full rounded-xl border border-[#2A2A2F] bg-[#0A0A0B] px-3 text-[15px] outline-none focus:border-[#D4FF3F]";
const btnLime = "min-h-[44px] rounded-full bg-[#D4FF3F] px-5 text-sm font-semibold text-[#0A0A0B] disabled:opacity-40";
const btnLine = "min-h-[44px] rounded-full border border-[#3F3F46] px-4 text-sm font-semibold disabled:opacity-40";

const isBlock = (b: Pick<Booking, "details">) => (b.details as { kind?: string } | null)?.kind === "blocked";
const minutesOf = (b: Booking) => (b.ends_at ? Math.max(5, Math.round((+new Date(b.ends_at) - +new Date(b.starts_at)) / 60000)) : 60);
const notesOf = (b: Booking) => String((b.details as { notes?: string } | null)?.notes ?? "");
/** What the caller told ANSR about the job (reg, make, faults, address…), as "Label: value" lines.
 *  Leaves out the notes field and the dashboard's own bookkeeping. */
const jobDetails = (b: Pick<Booking, "details">): string[] =>
  Object.entries((b.details as Record<string, unknown> | null) ?? {})
    .filter(([k, v]) => typeof v === "string" && v.trim() && !/^(notes|kind)$/i.test(k) && !/_at$/.test(k))
    .map(([k, v]) => `${k}: ${String(v)}`);

/** Irish mobile/landline as typed → +353…, or the text as given if it isn't one. */
function cleanPhone(raw: string) {
  const n = raw.replace(/[^0-9+]/g, "");
  if (!n) return null;
  if (/^0[1-9]\d{7,8}$/.test(n)) return "+353" + n.slice(1);
  if (/^353\d{8,9}$/.test(n)) return "+" + n;
  return n;
}

export function CalendarEditor() {
  const user = useSessionUser();
  const businessId = user?.businessId;
  const [start, setStart] = useState(todayDublin());
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [form, setForm] = useState<null | { mode: "add" | "block" } | { mode: "edit"; b: Booking }>(null);

  const load = useCallback(async () => {
    if (!businessId) return;
    const from = dublinToUtc(start, "00:00").toISOString();
    const to = dublinToUtc(addDays(start, DAYS), "00:00").toISOString();
    const { data, error } = await supabase
      .from("bookings")
      .select(COLS)
      .eq("business_id", businessId)
      .neq("status", "cancelled")
      .gte("starts_at", from)
      .lt("starts_at", to)
      .order("starts_at", { ascending: true });
    if (error) toast.error(error.message);
    setRows((data as Booking[]) ?? []);
  }, [businessId, start]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  const days = useMemo(() => {
    const m = new Map<string, Booking[]>();
    for (const b of rows ?? []) {
      const k = dublinDate(b.starts_at);
      m.set(k, [...(m.get(k) ?? []), b]);
    }
    return m;
  }, [rows]);

  const end = addDays(start, DAYS - 1);
  const range = `${new Date(start + "T12:00:00Z").toLocaleDateString("en-IE", { day: "numeric", month: "short", timeZone: "UTC" })} – ${new Date(end + "T12:00:00Z").toLocaleDateString("en-IE", { day: "numeric", month: "short", timeZone: "UTC" })}`;

  return (
    <div className="mx-auto max-w-3xl space-y-4 text-[#FAFAF9]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
          <p className="mt-1 text-sm text-[#8B8B93]">Bookings ANSR made and ones you add yourself. Times are Irish time.</p>
        </div>
        <div className="flex gap-2">
          <button className={btnLime} onClick={() => setForm({ mode: "add" })}>+ Add booking</button>
          <button className={btnLine} onClick={() => setForm({ mode: "block" })}>Block time off</button>
        </div>
      </div>

      <CalendarConnect />

      <div className="flex items-center justify-between gap-2">
        <button className={btnLine} onClick={() => setStart(addDays(start, -DAYS))} aria-label="Previous two weeks">←</button>
        <span className="text-sm font-semibold">{range}</span>
        <span className="flex gap-2">
          {start !== todayDublin() ? <button className={btnLine} onClick={() => setStart(todayDublin())}>Today</button> : null}
          <button className={btnLine} onClick={() => setStart(addDays(start, DAYS))} aria-label="Next two weeks">→</button>
        </span>
      </div>

      {form && businessId ? (
        <BookingForm
          key={form.mode === "edit" ? form.b.id : form.mode}
          businessId={businessId}
          mode={form.mode}
          b={form.mode === "edit" ? form.b : undefined}
          others={rows ?? []}
          defaultDate={start < todayDublin() ? todayDublin() : start}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            void load();
          }}
        />
      ) : null}

      {rows === null ? (
        <div className={`${card} px-5 py-10 text-center text-sm text-[#8B8B93]`}>Loading…</div>
      ) : days.size === 0 ? (
        <div className={`${card} px-5 py-10 text-center text-sm text-[#8B8B93]`}>
          Nothing booked in these two weeks. Bookings ANSR makes show up here, or add one yourself.
        </div>
      ) : (
        [...days.entries()].map(([day, list]) => (
          <section key={day} className={card}>
            <h2 className="border-b border-[#1F1F23] px-4 py-3 text-[15px] font-semibold">{dayHeading(day)}</h2>
            <ul>
              {list.map((b) => (
                <li key={b.id} className="border-t border-[#1F1F23] first:border-t-0">
                  <button onClick={() => setForm({ mode: "edit", b })} className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left">
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold">
                        {dublinTime(b.starts_at)}
                        {b.ends_at ? `–${dublinTime(b.ends_at)}` : ""} · {isBlock(b) ? "Time off" : b.service || "Booking"}
                      </span>
                      <span className="block text-sm text-[#A1A1AA]">
                        {isBlock(b) ? (b.customer_name !== "Blocked" ? b.customer_name : "ANSR won't book anyone in") : b.customer_name}
                        {b.customer_phone ? ` · ${prettyPhone(b.customer_phone)}` : ""}
                        {notesOf(b) ? ` · ${notesOf(b)}` : ""}
                      </span>
                      {!isBlock(b) && jobDetails(b).length ? (
                        <span className="mt-1 block text-[13px] text-[#8B8B93] [overflow-wrap:anywhere]">{jobDetails(b).join(" · ")}</span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
                      {isBlock(b) ? <span className="rounded-full border border-[#3F3F46] px-2.5 py-0.5 text-xs text-[#A1A1AA]">Blocked</span> : null}
                      {b.payment_status ? (
                        <span className="rounded-full bg-[#D4FF3F] px-2.5 py-0.5 text-xs font-semibold text-[#0A0A0B]">
                          {b.payment_status === "paid" ? "Paid" : "Deposit paid"}
                        </span>
                      ) : null}
                      {b.status === "pending" ? <span className="rounded-full border border-[#FFB27A] px-2.5 py-0.5 text-xs text-[#FFB27A]">To confirm</span> : null}
                      <span className="text-xs text-[#6B6B73]">Edit</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240];

function BookingForm(props: {
  businessId: string;
  mode: "add" | "block" | "edit";
  b?: Booking;
  others: Booking[];
  defaultDate: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { b, mode } = props;
  const block = mode === "block" || (b ? isBlock(b) : false);
  const [name, setName] = useState(b ? (block && b.customer_name === "Blocked" ? "" : b.customer_name) : "");
  const [phone, setPhone] = useState(b?.customer_phone ? prettyPhone(b.customer_phone) : "");
  const [service, setService] = useState(b?.service && !block ? b.service : "");
  const [date, setDate] = useState(b ? dublinDate(b.starts_at) : props.defaultDate);
  const [time, setTime] = useState(b ? dublinTime(b.starts_at) : block ? "09:00" : "10:00");
  const [endTime, setEndTime] = useState(b?.ends_at ? dublinTime(b.ends_at) : "17:00");
  const [allDay, setAllDay] = useState(block && b ? dublinTime(b.starts_at) === "00:00" && minutesOf(b) >= 1439 : false);
  const [mins, setMins] = useState(b ? minutesOf(b) : 60);
  const [lastDay, setLastDay] = useState("");
  const [notes, setNotes] = useState(b ? notesOf(b) : "");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const startsAt = dublinToUtc(date, block && allDay ? "00:00" : time);
  const endsAt = block
    ? allDay
      ? dublinToUtc(addDays(date, 1), "00:00")
      : dublinToUtc(date, endTime)
    : new Date(startsAt.getTime() + mins * 60000);
  const badEnd = endsAt <= startsAt;
  const clashes = props.others.filter(
    (o) => o.id !== b?.id && +new Date(o.starts_at) < +endsAt && +new Date(o.ends_at ?? +new Date(o.starts_at) + 3600000) > +startsAt,
  );
  // Several whole days off are saved as one block per day (each day stays a normal booking row).
  const spanDays = block && allDay && !b && lastDay && lastDay > date ? Math.min(60, Math.round((+new Date(lastDay) - +new Date(date)) / 864e5) + 1) : 1;
  const valid = !!date && !badEnd && (block || name.trim().length > 0);

  async function save() {
    if (!valid || busy) return;
    if (clashes.length && !block && !window.confirm(`This overlaps ${clashes.map((c) => `${dublinTime(c.starts_at)} ${isBlock(c) ? "time off" : c.customer_name}`).join(", ")}. Save anyway?`)) return;
    setBusy(true);
    const details = {
      ...((b?.details as Record<string, unknown>) ?? {}),
      ...(block ? { kind: "blocked" } : {}),
      notes: notes.trim() || undefined,
      ...(b ? { edited_by_hand_at: new Date().toISOString() } : { source: "manual" }),
    };
    const row = {
      customer_name: block ? name.trim() || "Blocked" : name.trim(),
      customer_phone: block ? null : cleanPhone(phone),
      service: block ? "Time off" : service.trim() || null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      details,
    };
    const rowsToAdd = Array.from({ length: spanDays }, (_, i) => ({
      ...row,
      starts_at: i ? dublinToUtc(addDays(date, i), "00:00").toISOString() : row.starts_at,
      ends_at: i ? dublinToUtc(addDays(date, i + 1), "00:00").toISOString() : row.ends_at,
      business_id: props.businessId,
      status: "confirmed",
      calendar: "ansr",
    }));
    const { error } = b ? await supabase.from("bookings").update(row).eq("id", b.id) : await supabase.from("bookings").insert(rowsToAdd);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(b ? "Saved" : block ? `${spanDays > 1 ? `${spanDays} days` : "Time"} blocked off. ANSR won't book anyone in then.` : "Booking added");
    props.onSaved();
  }

  async function setStatus(status: "confirmed" | "cancelled") {
    if (!b) return;
    if (status === "cancelled") {
      const paid = b.payment_status ? "\n\nThis booking has a payment on it. Cancelling doesn't refund it: refund it from Payments if you need to." : "";
      if (!window.confirm(`${block ? "Remove this time off" : `Cancel ${b.customer_name}'s booking`} on ${dayHeading(dublinDate(b.starts_at))} at ${dublinTime(b.starts_at)}?${paid}`)) return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("bookings")
      .update({ status, details: { ...((b.details as Record<string, unknown>) ?? {}), [`${status}_by_hand_at`]: new Date().toISOString() } })
      .eq("id", b.id);
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(status === "cancelled" ? (block ? "Time off removed" : "Booking cancelled") : "Booking confirmed");
    props.onSaved();
  }

  const title = b ? (block ? "Edit time off" : "Edit booking") : block ? "Block time off" : "Add a booking";

  return (
    <section ref={box} className={`${card} scroll-mt-4 space-y-4 p-5`} aria-label={title}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {block ? <p className="text-sm text-[#8B8B93]">ANSR won't book callers into this time.</p> : null}
          {b?.call_id ? <p className="text-sm text-[#8B8B93]">Booked by ANSR on a call.</p> : null}
        </div>
        <button className="text-sm text-[#8B8B93]" onClick={props.onClose}>Close</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {block ? (
          <label className="space-y-1 text-sm sm:col-span-2">
            <span className="text-[#A1A1AA]">Reason (optional)</span>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Holidays, training, van in for service…" />
          </label>
        ) : (
          <>
            <label className="space-y-1 text-sm">
              <span className="text-[#A1A1AA]">Customer name</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[#A1A1AA]">Phone (optional)</span>
              <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="087 123 4567" />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="text-[#A1A1AA]">What for</span>
              <input className={input} value={service} onChange={(e) => setService(e.target.value)} placeholder="Cut and blow-dry, boiler service, NCT pre-check…" />
            </label>
          </>
        )}

        <label className="space-y-1 text-sm">
          <span className="text-[#A1A1AA]">Date</span>
          <input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        {block ? (
          <label className="flex min-h-[44px] items-center gap-2 self-end text-sm">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-5 w-5 accent-[#D4FF3F]" />
            All day
          </label>
        ) : (
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">Time</span>
            <input type="time" step={300} className={input} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        )}

        {block && allDay && !b ? (
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">Last day off (optional)</span>
            <input type="date" className={input} value={lastDay} min={date} onChange={(e) => setLastDay(e.target.value)} />
          </label>
        ) : null}

        {block && !allDay ? (
          <>
            <label className="space-y-1 text-sm">
              <span className="text-[#A1A1AA]">From</span>
              <input type="time" step={300} className={input} value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-[#A1A1AA]">Until</span>
              <input type="time" step={300} className={input} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </label>
          </>
        ) : null}

        {!block ? (
          <label className="space-y-1 text-sm">
            <span className="text-[#A1A1AA]">How long</span>
            <select className={input} value={mins} onChange={(e) => setMins(Number(e.target.value))}>
              {[...new Set([...LENGTHS, mins])].sort((x, y) => x - y).map((m) => (
                <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} hour${m === 60 ? "" : "s"}`.replace(".5 hours", "½ hours")}</option>
              ))}
            </select>
          </label>
        ) : null}

        {b && !block && jobDetails(b).length ? (
          <div className="space-y-1 text-sm sm:col-span-2">
            <span className="text-[#A1A1AA]">From the call</span>
            <ul className="rounded-xl border border-[#1F1F23] px-3 py-2 text-[#D4D4D8]">
              {jobDetails(b).map((line) => <li key={line} className="[overflow-wrap:anywhere]">{line}</li>)}
            </ul>
          </div>
        ) : null}

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="text-[#A1A1AA]">Notes (optional)</span>
          <input className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>

      {badEnd ? <p className="text-sm text-[#FF8A3D]">The end time has to be after the start.</p> : null}
      {!badEnd && clashes.length ? (
        <p className="text-sm text-[#FFB27A]">
          Overlaps {clashes.map((c) => `${dublinTime(c.starts_at)} ${isBlock(c) ? "time off" : c.customer_name}`).join(", ")}.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap gap-2">
          {b && b.status === "pending" ? (
            <button className={btnLine} disabled={busy} onClick={() => setStatus("confirmed")}>Confirm booking</button>
          ) : null}
          {b ? (
            <button className={`${btnLine} border-[#5C2A1A] text-[#FF8A3D]`} disabled={busy} onClick={() => setStatus("cancelled")}>
              {block ? "Remove time off" : "Cancel booking"}
            </button>
          ) : null}
        </span>
        <span className="flex gap-2">
          <button className={btnLine} onClick={props.onClose}>Close</button>
          <button className={btnLime} disabled={!valid || busy} onClick={save}>{busy ? "Saving…" : b ? "Save changes" : block ? "Block it off" : "Add booking"}</button>
        </span>
      </div>
    </section>
  );
}
