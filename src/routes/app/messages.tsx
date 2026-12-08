import { RealCalls } from "@/components/app/real-pages";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { useAppStore, useSessionUser } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export const Route = createFileRoute("/app/messages")({ component: MessagesPage });

// Real accounts see their own data; demo logins keep the demo page.
function MessagesPage() {
  const user = useSessionUser();
  if (user?.source === "supabase") return <RealCalls only="messages" />;
  return <Messages />;
}

function Messages() {
  const user = useSessionUser()!;
  const all = useAppStore((s) => s.tickets);
  const add = useAppStore((s) => s.addTicket);
  const mine = all.filter((t) => t.clientId === user.id);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    add({ clientId: user.id, subject: subject.trim(), body: body.trim(), status: "open", from: "customer" });
    setSubject("");
    setBody("");
    toast.success("Sent to ANSR");
  }

  return (
    <div>
      <h1 className="text-2xl font-medium tracking-tight">Messages</h1>
      <p className="mt-1 text-sm text-muted">Write to the desk. Replies land here.</p>
      <form onSubmit={send} className="mt-6 space-y-3 max-w-lg">
        <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" required />
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message" required rows={3} />
        <Button type="submit">Send</Button>
      </form>
      <ul className="mt-8 divide-y divide-line rounded-2xl border border-line">
        {mine.length === 0 ? (
          <li className="px-4 py-6 text-sm text-muted">No messages yet.</li>
        ) : (
          mine
            .slice()
            .reverse()
            .map((t) => (
              <li key={t.id} className="px-4 py-4">
                <p className="text-xs text-muted">
                  {(t.from ?? "admin") === "customer" ? "You" : "ANSR"} · {formatDateTime(t.createdAt)}
                </p>
                <p className="mt-1 font-medium">{t.subject}</p>
                <p className="mt-1 text-sm text-muted">{t.body}</p>
              </li>
            ))
        )}
      </ul>
    </div>
  );
}
