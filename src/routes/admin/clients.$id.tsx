import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useAppStore } from "@/lib/store";
import type { Plan } from "@/lib/types";
import { formatDate, planLabel } from "@/lib/utils";

export const Route = createFileRoute("/admin/clients/$id")({
  component: ClientDetail,
});

function ClientDetail() {
  const { id } = Route.useParams();
  const user = useAppStore((s) => s.users.find((u) => u.id === id));
  const agent = useAppStore((s) => s.agents.find((a) => a.clientId === id));
  const numbers = useAppStore((s) => s.numbers.filter((n) => n.clientId === id));
  const pause = useAppStore((s) => s.pauseClient);
  const changePlan = useAppStore((s) => s.changePlan);
  const addNote = useAppStore((s) => s.addClientNote);
  const setNumber = useAppStore((s) => s.setClientNumber);

  if (!user || user.role !== "customer") throw notFound();

  const ready = Boolean(user.brief && user.hours);

  return (
    <div>
      <div className="mb-6 rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Knowledge base</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm">{user.companyDescription || user.brief || "Not filled yet"}</p>
        <p className="mt-3 text-sm"><strong>Hours:</strong> {user.hours || "Not set"}</p>
        <p className="mt-1 text-sm"><strong>Website:</strong> {user.website || "—"}</p>
        <p className="mt-1 text-sm"><strong>Industry:</strong> {user.industry || "—"}</p>
      </div>
      <div className="mb-6 rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Assign number</h2>
        <form onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const num = String(fd.get("number") || "").trim();
          if (num) {
            setNumber(user.id, num);
            toast.success("Number assigned");
          }
        }} className="mt-3 flex gap-2">
          <Input name="number" placeholder="+353 76 ..." defaultValue={numbers[0]?.e164 || ""} />
          <Button type="submit">Save number</Button>
        </form>
      </div>

    <div className="space-y-6">
      <p className="text-xs text-muted">
        <Link to="/admin/clients" className="hover:text-foreground">Clients</Link>
      </p>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">{user.company}</h1>
          <p className="text-sm text-muted">
            {user.name} · {user.email} · since {formatDate(user.createdAt)}
          </p>
          <p className="text-sm text-muted capitalize">{user.industry || "—"}</p>
        </div>
        <Badge variant="accent">{planLabel(user.plan)}</Badge>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <p className="text-sm font-medium">Knowledge base</p>
        <p className="mt-2 whitespace-pre-wrap text-sm">{user.brief || "Not filled yet."}</p>
        <p className="mt-3 text-xs text-muted">Website · {user.website || "—"}</p>
        <p className="text-xs text-muted">Hours · {user.hours || "—"}</p>
        <p className="mt-3 text-xs text-muted">
          {ready
            ? "Ready. Paste this into the Grok knowledge base, then assign a number."
            : "Waiting for them to save the knowledge base."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line p-5">
          <p className="text-xs text-muted">Agent</p>
          <p className="mt-2 font-medium">{agent?.name ?? "—"}</p>
          <p className="text-sm text-muted">
            {user.paused ? "Paused" : agent?.status ?? "—"} · {user.agentOn ? "On" : "Off"}
          </p>
          <Button
            className="mt-4"
            variant={user.paused ? "default" : "outline"}
            size="sm"
            onClick={() => {
              pause(user.id, !user.paused);
              toast.success(user.paused ? "Agent resumed" : "Agent paused");
            }}
          >
            {user.paused ? "Resume agent" : "Pause agent"}
          </Button>
        </div>

        <div className="rounded-2xl border border-line p-5">
          <p className="text-xs text-muted">Plan</p>
          <div className="mt-3">
            <Select
              value={user.plan}
              onValueChange={(v) => {
                changePlan(user.id, v as Plan);
                toast.success("Plan updated");
              }}
            >
              <SelectTrigger aria-label="Change plan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trial">Trial</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="pro">Pro</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line p-5">
        <p className="text-sm font-medium">Assign number</p>
        <p className="mt-1 text-xs text-muted">
          Paste the trial or live number from Grok. It appears on their dashboard immediately.
        </p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const e164 = String(new FormData(e.currentTarget).get("e164") ?? "").trim();
            if (!e164) return;
            setNumber(user.id, e164);
            toast.success("Number saved to their desk");
          }}
        >
          <Input
            name="e164"
            defaultValue={numbers[0]?.e164 ?? ""}
            placeholder="+353 76 123 4567"
            aria-label="Client number"
          />
          <Button type="submit" size="sm">Save number</Button>
        </form>
        <p className="mt-2 text-xs text-muted">
          {numbers[0]?.e164 ? "Live on their desk" : "They see Waiting for number to activate until you save"}
        </p>
      </div>

      <form
        className="max-w-xl space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          addNote(user.id, String(new FormData(e.currentTarget).get("notes") ?? ""));
          toast.success("Notes saved");
        }}
      >
        <label htmlFor="notes" className="text-sm font-medium">Notes</label>
        <Textarea id="notes" name="notes" defaultValue={user.notes ?? ""} rows={4} />
        <Button type="submit" size="sm">Save notes</Button>
      </form>
    </div>
  );
}
