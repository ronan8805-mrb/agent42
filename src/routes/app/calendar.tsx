import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { useSessionUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/app/calendar")({ component: Calendar });

function Calendar() {
  const user = useSessionUser()!;
  const [title, setTitle] = useState("");
  const [when, setWhen] = useState("");

  async function book(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !when) return;
    const { error } = await supabase.from("bookings").insert({
      user_id: user.id,
      title,
      starts_at: new Date(when).toISOString(),
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Booked");
      setTitle("");
      setWhen("");
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold">ANSR Calendar</h1>
      <p className="mt-1 text-sm text-muted">Bookings the agent can see.</p>
      <form onSubmit={book} className="mt-6 space-y-3">
        <Field label="What">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </Field>
        <Field label="When">
          <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} required />
        </Field>
        <Button type="submit">Add booking</Button>
      </form>
    </div>
  );
}
