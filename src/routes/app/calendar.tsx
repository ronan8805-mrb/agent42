import { createFileRoute } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";

export const Route = createFileRoute("/app/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  const session = useAppStore((s) => s.session);
  const [events, setEvents] = useState([
    { id: "1", title: "Morning slot", time: "09:00", date: "2026-12-06" },
    { id: "2", title: "Afternoon slot", time: "14:00", date: "2026-12-06" },
  ]);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("10:00");

  function addEvent() {
    if (!title) return;
    setEvents([...events, { id: crypto.randomUUID(), title, time, date: "2026-12-06" }]);
    setTitle("");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">ANSR Calendar</h1>
      <p className="text-muted-foreground">In-house booking calendar. The receptionist can offer these slots.</p>

      <div className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Add a slot</h2>
        <div className="mt-3 flex gap-2">
          <Input placeholder="Slot name" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-32" />
          <Button onClick={addEvent}>Add</Button>
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Available slots</h2>
        <ul className="mt-3 space-y-2">
          {events.map((ev) => (
            <li key={ev.id} className="flex justify-between text-sm">
              <span>{ev.title}</span>
              <span className="text-muted-foreground">{ev.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
