import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export function useRealtimeMessages() {
  useEffect(() => {
    const channel = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "tickets" },
        (payload) => {
          const row = payload.new as { subject?: string; from?: string };
          const who = row.from === "customer" ? "Customer" : "ANSR";
          toast(`${who}: ${row.subject ?? "New message"}`);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);
}
