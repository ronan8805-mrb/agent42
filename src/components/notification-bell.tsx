import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useAppStore, useSessionUser } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

type Note = { id: string; text: string; at: string };

export function NotificationBell() {
  const user = useSessionUser();
  const addTicket = useAppStore((s) => s.addTicket);
  const [notes, setNotes] = useState<Note[]>([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("tickets-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tickets" },
        (payload) => {
          const row = payload.new as {
            id: string;
            client_id: string;
            subject: string;
            body: string;
            from_role?: string;
            created_at?: string;
          };
          const from = row.from_role === "customer" ? "customer" : "admin";
          const mine = user.role === "admin" ? from === "customer" : row.client_id === user.id && from === "admin";
          if (!mine) return;
          addTicket({
            clientId: row.client_id,
            subject: row.subject,
            body: row.body,
            status: "open",
            from,
          });
          const text = from === "customer" ? `New message: ${row.subject}` : `ANSR replied: ${row.subject}`;
          setNotes((n) => [{ id: row.id, text, at: row.created_at ?? new Date().toISOString() }, ...n].slice(0, 12));
          setUnread((u) => u + 1);
          toast(text);
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, addTicket]);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setUnread(0);
        }}
        className="relative grid size-9 place-items-center rounded-full border border-line"
        aria-label="Notifications"
      >
        <Bell className="size-4" />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#E85D4C] text-[10px] font-semibold text-white">
            {unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-line bg-card p-3 shadow-lg">
          <p className="text-xs font-medium text-muted">Notifications</p>
          <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
            {notes.length === 0 ? (
              <li className="text-sm text-muted">Nothing new.</li>
            ) : (
              notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-mist px-3 py-2">
                  <p className="text-sm">{n.text}</p>
                  <p className="text-[11px] text-muted">{formatDateTime(n.at)}</p>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
