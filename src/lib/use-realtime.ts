import { useEffect } from "react";
import { supabase } from "./supabase";
import { useAppStore } from "./store";
import { toast } from "sonner";

export function useRealtimeMessages() {
  const add = useAppStore((s) => s.addTicket);

  useEffect(() => {
    const channel = supabase
      .channel("tickets")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tickets" },
        (payload) => {
          const row = payload.new as {
            id: string;
            client_id: string;
            subject: string;
            body: string;
            status: string;
            created_at: string;
            from_side?: string;
          };
          add({
            id: row.id,
            clientId: row.client_id,
            subject: row.subject,
            body: row.body,
            status: row.status as "open" | "pending" | "resolved",
            createdAt: row.created_at,
            from: row.from_side ?? "customer",
          } as never);
          toast("New message", { description: row.subject });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [add]);
}
