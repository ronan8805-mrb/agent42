import { createFileRoute } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/setup")({
  component: SetupPage,
});

function SetupPage() {
  const session = useAppStore((s) => s.session);
  const [knowledge, setKnowledge] = useState("");
  const [hours, setHours] = useState("Mon-Fri 9am-5pm");
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!session) return;
    useAppStore.getState().updateUser(session.id, {
      companyDescription: knowledge,
      hours,
      briefSaved: true,
    });
    toast.success("Saved. Waiting for number to activate.");
    setSaved(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{session?.businessName || "Your business"}</h1>
        <p className="text-muted-foreground capitalize">{session?.industry || "Business"} · Setup</p>
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Knowledge base</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Describe your business, services, prices, and anything the receptionist should know.
        </p>
        <Textarea
          className="mt-3 min-h-[160px]"
          placeholder="We are a dental clinic in Dublin. We offer check-ups, cleanings, fillings, and emergency appointments. Prices start at €80 for a check-up..."
          value={knowledge}
          onChange={(e) => setKnowledge(e.target.value)}
        />
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Opening hours</h2>
        <Input
          className="mt-3"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          placeholder="Mon-Fri 9am-5pm, Sat 10am-2pm"
        />
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Calendar</h2>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" asChild>
            <a href="/app/calendar">Edit ANSR Calendar</a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/api/calendar/google/start">Connect Google Calendar</a>
          </Button>
        </div>
      </div>

      <Button onClick={save} disabled={saved}>
        {saved ? "Saved · Waiting for number" : "Save and request number"}
      </Button>
    </div>
  );
}
