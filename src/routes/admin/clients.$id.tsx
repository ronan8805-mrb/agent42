import { createFileRoute } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/clients/$id")({
  component: ClientDetail,
});

function ClientDetail() {
  const { id } = Route.useParams();
  const users = useAppStore((s) => s.users);
  const numbers = useAppStore((s) => s.numbers);
  const setClientNumber = useAppStore((s) => s.setClientNumber);
  const client = users.find((u) => u.id === id);
  const number = numbers.find((n) => n.user_id === id)?.e164 || "";
  const [num, setNum] = useState(number);
  const [notes, setNotes] = useState(client?.notes || "");

  if (!client) return <p>Client not found</p>;

  function saveNumber() {
    setClientNumber(id, num);
    toast.success("Number saved");
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Clients</p>
        <h1 className="text-2xl font-semibold">{client.business_name || client.email}</h1>
        <p className="text-sm text-muted-foreground">{client.email} · since {new Date(client.created_at).toLocaleDateString()}</p>
      </div>

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Knowledge base</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm">
          {client.brief || "No knowledge base saved yet."}
        </p>
        {client.hours && <p className="mt-2 text-sm"><strong>Hours:</strong> {client.hours}</p>}
        {client.website && <p className="mt-1 text-sm"><strong>Website:</strong> {client.website}</p>}
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Assign number</h2>
        <div className="mt-3 flex gap-2">
          <Input value={num} onChange={(e) => setNum(e.target.value)} placeholder="+353 ..." />
          <Button onClick={saveNumber}>Save number</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">This appears on the client dashboard immediately.</p>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">Notes</h2>
        <Textarea className="mt-3" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button className="mt-3" onClick={() => toast.success("Notes saved")}>Save notes</Button>
      </section>
    </div>
  );
}
