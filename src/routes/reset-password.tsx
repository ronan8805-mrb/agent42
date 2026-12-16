import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MarketingShell } from "@/components/marketing/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { supabase } from "@/lib/supabase";
import { loadSupabaseAccount, passwordProblem } from "@/lib/ansr/supabase-account";

export const Route = createFileRoute("/reset-password")({ component: ResetPassword });

type Stage = "checking" | "ready" | "invalid" | "saving";

function params() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const search = new URLSearchParams(window.location.search);
  const get = (k: string) => search.get(k) ?? hash.get(k);
  return { get, hasTokens: hash.has("access_token") };
}

function ResetPassword() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<Stage>("checking");
  const [why, setWhy] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  useEffect(() => {
    let done = false;
    const ok = () => {
      if (done) return;
      done = true;
      setStage("ready");
      // Tidy the address bar so the one-time link isn't left in it.
      window.history.replaceState(null, "", "/reset-password");
    };
    const bad = (msg: string) => {
      if (done) return;
      done = true;
      setWhy(msg);
      setStage("invalid");
    };

    const { get, hasTokens } = params();
    const err = get("error_description") || get("error");
    if (err) {
      bad(/expired|invalid/i.test(err) ? "This reset link has expired or was already used." : err.replace(/\+/g, " "));
      return;
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) ok();
    });

    (async () => {
      const tokenHash = get("token_hash");
      const code = get("code");
      if (tokenHash) {
        // Link from an email template that uses the token hash (works on any device).
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        return error ? bad("This reset link has expired or was already used.") : ok();
      }
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        return error
          ? bad("Open the newest reset email on the same phone or computer you asked from, or request a new link.")
          : ok();
      }
      // Classic link: Supabase reads the tokens from the address by itself.
      for (let i = 0; i < 20 && !done; i++) {
        const { data } = await supabase.auth.getSession();
        if (data.session && (hasTokens || i > 0)) return ok();
        await new Promise((r) => setTimeout(r, 250));
      }
      bad("This reset link has expired or was already used.");
    })();

    return () => sub.subscription.unsubscribe();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return toast.error("Use at least 8 characters.");
    if (!/[a-z]/i.test(pw) || !/[0-9]/.test(pw)) return toast.error("Use letters and at least one number.");
    if (pw !== pw2) return toast.error("The two passwords don't match.");
    setStage("saving");
    const { data, error } = await supabase.auth.updateUser({ password: pw });
    if (error) {
      setStage("ready");
      toast.error(/same/i.test(error.message) ? "That's your current password. Pick a new one." : passwordProblem(error.message));
      return;
    }
    await loadSupabaseAccount();
    const { data: me } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    toast.success("Password changed. You're signed in.");
    void navigate({ to: me?.role === "admin" ? "/admin" : "/app" });
  }

  return (
    <MarketingShell>
      <main id="content" className="mx-auto max-w-md px-6 py-20">
        <h1 className="text-3xl font-medium tracking-tight">Set a new password</h1>

        {stage === "checking" ? (
          <p className="mt-4 text-sm text-muted" role="status">
            Checking your reset link…
          </p>
        ) : stage === "invalid" ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-muted" role="alert">
              {why} Reset links work once and expire after an hour.
            </p>
            <Button asChild className="w-full">
              <Link to="/forgot">Send me a new link</Link>
            </Button>
            <p className="text-sm">
              <Link to="/login" className="text-muted hover:text-foreground">
                Back to sign in
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={save} className="mt-8 space-y-4">
            <Field id="pw" label="New password" hint="At least 8 characters, with letters and a number.">
              <Input id="pw" type="password" autoComplete="new-password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} />
            </Field>
            <Field id="pw2" label="Type it again">
              <Input id="pw2" type="password" autoComplete="new-password" required minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </Field>
            <Button type="submit" className="w-full" disabled={stage === "saving"}>
              {stage === "saving" ? "Saving…" : "Save new password"}
            </Button>
          </form>
        )}
      </main>
    </MarketingShell>
  );
}
