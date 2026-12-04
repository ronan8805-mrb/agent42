import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/field";
import { useAppStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export const Route = createFileRoute("/admin/tickets")({ component: Tickets });

function Tickets() {
  const tickets = useAppStore((s) => s.tickets);
  const messages = useAppStore((s) => s.messages || []);
  const users = useAppStore((s) => s.users);
  const setStatus = useAppStore((s) => s.setTicketStatus);
  const add = useAppStore((s) => s.addTicket);
  const addMessage = useAppStore((s) => s.addMessage);
  const [open, setOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const clients = users.filter((u) => u.role === "customer");

  function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    add({
      clientId: String(fd.get("client") ?? clients[0]?.id ?? ""),
      subject: String(fd.get("subject") ?? ""),
      body: String(fd.get("body") ?? ""),
      status: "open",
    });
    toast.success("Ticket opened");
    setOpen(false);
  }

  function sendReply(ticketId: string) {
    if (!replyText.trim()) return;
    addMessage({
      ticketId,
      from: "admin",
      body: replyText.trim(),
    });
    setReplyText("");
    setReplyTo(null);
    toast.success("Reply sent");
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium tracking-tight">Tickets</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">New ticket</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New ticket</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-3">
              <Field id="client" label="Client">
                <select id="client" name="client" className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.company || c.name}</option>
                  ))}
                </select>
              </Field>
              <Field id="subject" label="Subject">
                <Input id="subject" name="subject" required />
              </Field>
              <Field id="body" label="Note">
                <Textarea id="body" name="body" rows={4} />
              </Field>
              <Button type="submit" className="w-full">Create</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 space-y-4">
        {tickets.map((t) => {
          const client = users.find((u) => u.id === t.clientId);
          const thread = messages.filter((m) => m.ticketId === t.id);
          return (
            <div key={t.id} className="rounded-2xl border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{t.subject}</h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {client?.company || client?.name || "Unknown"} · {formatDateTime(t.createdAt)}
                  </p>
                </div>
                <Badge variant={t.status === "resolved" ? "secondary" : "default"}>{t.status}</Badge>
              </div>
              <p className="mt-3 text-sm">{t.body}</p>

              {thread.length > 0 && (
                <div className="mt-4 space-y-2 border-t pt-3">
                  {thread.map((m) => (
                    <div key={m.id} className={`text-sm ${m.from === "admin" ? "text-right" : ""}`}>
                      <span className="text-xs text-muted-foreground">{m.from === "admin" ? "You" : "Customer"} · {formatDateTime(m.createdAt)}</span>
                      <p className="mt-0.5">{m.body}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center gap-2">
                {t.status !== "resolved" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus(t.id, "resolved")}>Resolve</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setReplyTo(replyTo === t.id ? null : t.id)}>Reply</Button>
              </div>

              {replyTo === t.id && (
                <div className="mt-3 flex gap-2">
                  <Input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Reply to customer..." />
                  <Button size="sm" onClick={() => sendReply(t.id)}>Send</Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
