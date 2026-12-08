import { RealCalendar } from "@/components/app/real-pages";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { useAppStore, useSessionUser } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/calendar")({ component: CalendarPage });

// Real accounts see their own data; demo logins keep the demo page.
function CalendarPage() {
  const user = useSessionUser();
  if (user?.source === "supabase") return <RealCalendar />;
  return <Calendar />;
}

function Calendar() {
  const user = useSessionUser()!;
  const bookings = useAppStore((s) => s.bookings.filter((b) => b.clientId === user.id));
  const add = useAppStore((s) => s.addBooking);
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");
  const [phone, setPhone] = useState("");

  const sorted = [...bookings].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));

  function book(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !when) return;
    add({
      clientId: user.id,
      customerName: title,
      phone: phone || "—",
      service: title,
      startsAt: new Date(when).toISOString(),
      status: "confirmed",
    });
    toast.success("Booking added");
    setTitle("");
    setWhen("");
    setPhone("");
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">ANSR Calendar</h1>
      <p className="mt-1 text-sm text-muted">Bookings the agent can see and confirm.</p>

      <form onSubmit={book} className="mt-6 grid gap-3 rounded-2xl border border-line p-5 sm:grid-cols-2">
        <Field id="cal-title" label="Customer / service">
          <Input id="cal-title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Declan Walsh – check-up" />
        </Field>
        <Field id="cal-phone" label="Phone">
          <Input id="cal-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+353..." />
        </Field>
        <Field id="cal-when" label="When">
          <Input id="cal-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
        </Field>
        <div className="flex items-end">
          <Button type="submit" className="w-full">Add booking</Button>
        </div>
      </form>

      <div className="mt-6 space-y-2">
        {sorted.length === 0 ? (
          <p className="rounded-2xl border border-line px-4 py-8 text-center text-sm text-muted">No bookings yet.</p>
        ) : (
          sorted.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <p className="font-medium">{b.customerName}</p>
                <p className="text-xs text-muted">{formatDateTime(b.startsAt)} · {b.phone}</p>
              </div>
              <Badge variant="outline">{b.status}</Badge>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
