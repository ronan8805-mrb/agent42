import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppStore, useSessionUser } from "@/lib/store";
import { planLabel } from "@/lib/utils";
import { INDUSTRIES } from "@/lib/seed";

export const Route = createFileRoute("/app/")({ component: Overview });

const INDUSTRY_WIDGETS: Record<string, { title: string; items: string[] }> = {
  salons: { title: "Salon desk", items: ["Colour bookings", "Patch tests", "Gift vouchers", "Stylist schedules"] },
  restaurants: { title: "Restaurant desk", items: ["Table bookings", "Allergen notes", "Walk-ins", "Private dining"] },
  trades: { title: "Trades desk", items: ["Call-outs", "Job windows", "Quotes", "Coverage areas"] },
  retail: { title: "Retail desk", items: ["Stock checks", "Click & collect", "Opening hours", "Returns"] },
  clinics: { title: "Clinic desk", items: ["Appointments", "New patients", "Prescriptions", "Insurance"] },
  other: { title: "Your desk", items: ["Bookings", "Enquiries", "Hours", "Services"] },
};

function Overview() {
  const user = useSessionUser()!;
  const number = useAppStore((s) => s.numbers.find((n) => n.clientId === user.id));
  const saveBrief = useAppStore((s) => s.saveBrief);
  const industry = INDUSTRIES.find((i) => i.slug === user.industry);
  const widgets = INDUSTRY_WIDGETS[user.industry] ?? INDUSTRY_WIDGETS.other;
  const ready = Boolean(user.brief && user.hours);
  const [readyUi, setReadyUi] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setReadyUi(true), 400);
    return () => window.clearTimeout(t);
  }, []);

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    saveBrief(user.id, {
      brief: String(fd.get("brief") ?? "").trim(),
      website: String(fd.get("website") ?? "").trim(),
      hours: String(fd.get("hours") ?? "").trim(),
    });
    toast.success("Saved. Waiting for number to activate.");
  }

  if (!readyUi) return <div className="h-40 animate-pulse rounded-2xl bg-elevated" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{user.company}</h1>
          <p className="text-sm text-muted">{industry?.title ?? user.industry} · {user.email}</p>
        </div>
        <Badge variant="accent">{planLabel(user.plan)}</Badge>
      </div>

      <div className="rounded-2xl border border-line px-5 py-4">
        <p className="text-xs text-muted">Number</p>
        <p className="mt-1 font-medium tracking-wide">
          {number?.e164 ? number.e164 : ready ? "Waiting for number to activate" : "Save your knowledge base first"}
        </p>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <p className="text-sm font-medium">{widgets.title}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {widgets.items.map((item) => (
            <li key={item} className="rounded-xl bg-elevated px-3 py-2 text-sm">{item}</li>
          ))}
        </ul>
      </div>

      <form onSubmit={onSave} className="max-w-xl space-y-3 rounded-2xl border border-line p-5">
        <p className="text-sm font-medium">Knowledge base</p>
        <p className="text-xs text-muted">Describe the business, services, and anything the receptionist must know. Required before the number activates.</p>
        <textarea
          name="brief"
          defaultValue={user.brief ?? ""}
          required
          rows={4}
          placeholder="What does the business do? Services, prices, rules…"
          className="flex w-full rounded-xl border border-line bg-elevated px-3.5 py-2 text-sm"
        />
        <input
          name="website"
          defaultValue={user.website ?? ""}
          placeholder="Website, if you have one"
          className="flex h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm"
        />
        <input
          name="hours"
          defaultValue={user.hours ?? ""}
          required
          placeholder="Opening times, e.g. Mon–Fri 9–5, Sat 10–2"
          className="flex h-11 w-full rounded-xl border border-line bg-elevated px-3.5 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save and wait for number</Button>
          <Button type="button" variant="outline" asChild>
            <Link to="/app/calendar">Edit ANSR calendar</Link>
          </Button>
          <Button type="button" variant="outline" asChild>
            <a href="/api/calendar/google">Connect Google Calendar</a>
          </Button>
        </div>
      </form>
    </div>
  );
}
