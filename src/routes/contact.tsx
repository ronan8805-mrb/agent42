import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { MarketingShell } from "@/components/marketing/shell";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/field";
import { useAppStore } from "@/lib/store";
import { RequireHydrated } from "@/components/require-hydrated";

type Search = { plan?: string };

export const Route = createFileRoute("/contact")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    plan: typeof s.plan === "string" ? s.plan : undefined,
  }),
  component: Contact,
});

function Contact() {
  const { plan } = Route.useSearch();
  const send = useAppStore((s) => s.sendMessage);
  const [done, setDone] = useState(false);

  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const msg = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      company: String(fd.get("company") ?? ""),
      plan: String(fd.get("plan") ?? plan ?? ""),
      message: String(fd.get("message") ?? ""),
    };
    setSending(true);
    // Goes to the ANSR team in master control → Enquiries.
    const { error } = await supabase.rpc("submit_contact_message", {
      p_name: msg.name,
      p_email: msg.email,
      p_company: msg.company,
      p_plan: msg.plan,
      p_message: msg.message,
    });
    setSending(false);
    if (error) {
      toast.error(error.message.replace(/^.*?:\s*/, ""));
      return;
    }
    send(msg);
    toast.success("Message sent. We'll write back.");
    setDone(true);
  }

  return (
    <MarketingShell>
      <RequireHydrated>
      <main id="content" className="mx-auto max-w-content px-6 py-20">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Contact</p>
        <h1 className="mt-3 max-w-xl text-4xl font-semibold tracking-tight">
          {plan === "enterprise" ? "More lines. Say how many." : "Write. We answer. That’s the joke."}
        </h1>
        <p className="mt-4 max-w-lg text-lg text-muted">
          {plan === "enterprise"
            ? "Several numbers, several sites. Short note. Reply in a working day — not a chatbot loop."
            : "Sales, support, or a quiet question. A person reads it."}
        </p>
        {done ? (
          <p className="mt-10 max-w-md rounded-2xl border border-line bg-mist p-6 text-sm">
            Thanks, we've got your message. We'll email you back, usually within one working day.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-10 max-w-lg space-y-4">
            <Field id="name" label="Name">
              <Input id="name" name="name" required autoComplete="name" />
            </Field>
            <Field id="email" label="Email">
              <Input id="email" name="email" type="email" required autoComplete="email" />
            </Field>
            <Field id="company" label="Company">
              <Input id="company" name="company" autoComplete="organization" />
            </Field>
            <Field id="plan" label="About">
              <Input
                id="plan"
                name="plan"
                defaultValue={plan === "enterprise" ? "Enterprise" : ""}
                placeholder="Starter or Pro"
              />
            </Field>
            <Field id="message" label="Message">
              <Textarea id="message" name="message" required rows={5} />
            </Field>
            <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send"}</Button>
          </form>
        )}
      </main>
      </RequireHydrated>
    </MarketingShell>
  );
}
