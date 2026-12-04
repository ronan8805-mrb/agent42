import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

export function useRealtimeMessages() {
  const addMessage = useAppStore((s) => s.addMessage);
  const session = useAppStore((s) => s.session);

  useEffect(() => {
    const channel = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as any;
          // Only notify if it's for the current user or admin
          if (session?.role === "admin" || row.client_id === session?.id) {
            addMessage({
              ticketId: row.ticket_id,
              from: row.from_role,
              body: row.body,
            });
            toast.message(row.from_role === "admin" ? "New message from ANSR" : "New message from customer", {
              description: row.body.slice(0, 80),
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.id, session?.role]);
}
