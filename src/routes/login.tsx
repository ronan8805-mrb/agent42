import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useAppStore, useSessionUser } from "@/lib/store";
import { RequireHydrated } from "@/components/require-hydrated";
import { signInWithSupabase } from "@/lib/ansr/supabase-account";

export const Route = createFileRoute("/login")({ component: Login });

const CSS = `body{margin:0;background:#0A0A0B}
.ansr-login a{color:#D4FF3F}.ansr-login a:hover{color:#E6FF85}
.ansr-login input::placeholder{color:#6B6B73}
.ansr-login input:focus,.ansr-login button:focus-visible,.ansr-login a:focus-visible{outline:2px solid #D4FF3F;outline-offset:2px}`;

const field: CSSProperties = {
  minHeight: 48,
  background: "#0A0A0B",
  border: "1px solid #2A2A2F",
  borderRadius: 12,
  padding: "0 14px",
  color: "#FAFAF9",
  fontSize: 16,
};
const label: CSSProperties = { display: "flex", flexDirection: "column", gap: 6, fontSize: 14, color: "#A1A1AA" };

function Login() {
  const login = useAppStore((s) => s.login);
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);

  // Already signed in (the phone app always opens here): go straight to the dashboard.
  const user = useSessionUser();
  const hydrated = useAppStore((s) => s.hydrated);
  useEffect(() => {
    if (user) void navigate({ to: user.role === "admin" ? "/admin" : "/app", replace: true });
  }, [user, navigate]);
  // Until the account check finishes, show a holding screen rather than a login form that may not be needed.
  if (user || !hydrated) {
    return (
      <div style={{ background: "#0A0A0B", color: "#A1A1AA", minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "Inter,system-ui,sans-serif", fontSize: 14 }}>
        Opening ANSR…
      </div>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // A plain username (no @) signs in as username@ansrmycall.com, e.g. "admin".
    const typed = String(fd.get("email") ?? "").trim();
    const email = typed.includes("@") ? typed : `${typed.toLowerCase()}@ansrmycall.com`;
    const password = String(fd.get("password") ?? "");
    setError("");
    setBusy(true);
    // Demo accounts (…@agent42.dev) live in this browser only; everyone else signs in with Supabase.
    if (/@agent42\.dev$/i.test(email.trim())) {
      const result = login(email, password);
      setBusy(false);
      if (!result.ok) return setError(result.error);
      const user = useAppStore.getState().sessionUser();
      void navigate({ to: user?.role === "admin" ? "/admin" : "/app" });
      return;
    }
    const res = await signInWithSupabase(email, password);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Couldn't log in.");
    void navigate({ to: res.role === "admin" ? "/admin" : "/app" });
  }

  return (
    <div
      className="ansr-login"
      style={{ background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif", minHeight: "100vh", display: "flex", flexDirection: "column" }}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <header style={{ borderBottom: "1px solid #1F1F23" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 28px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 72 }}>
          <a href="/" style={{ display: "flex", alignItems: "center" }}>
            <img src="/brand/ansr-logo-white.png" alt="ANSR home" style={{ height: 30, width: "auto", display: "block" }} />
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <LanguageSwitcher />
            <a href="/signup" style={{ fontSize: 15, fontWeight: 600, textDecoration: "none", letterSpacing: ".02em", whiteSpace: "nowrap" }}>
              FREE TRIAL
            </a>
          </div>
        </div>
      </header>
      <main id="content" style={{ flex: 1, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "64px 20px" }}>
        <div style={{ width: "100%", maxWidth: 420, background: "#121214", border: "1px solid #232328", borderRadius: 24, padding: 32, boxSizing: "border-box" }}>
          <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: 34, lineHeight: 1.1, letterSpacing: "-.02em", fontWeight: 600, margin: "0 0 8px" }}>Log in</h1>
          <p style={{ fontSize: 15, color: "#A1A1AA", margin: "0 0 24px", lineHeight: 1.5 }}>
            Go to your dashboard, calls, recordings and knowledge base.
          </p>
          <RequireHydrated>
            <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <label style={label}>
                Email or username
                <input name="email" type="text" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoComplete="username" placeholder="you@yourbusiness.ie" style={field} />
              </label>
              <label style={label}>
                Password
                <input name="password" type="password" required autoComplete="current-password" placeholder="Your password" style={field} />
              </label>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, gap: 12, flexWrap: "wrap" }}>
                <label style={{ display: "flex", gap: 8, alignItems: "center", color: "#A1A1AA" }}>
                  <input type="checkbox" defaultChecked style={{ width: 18, height: 18, accentColor: "#D4FF3F" }} /> Keep me logged in
                </label>
                <a href="/forgot" style={{ textDecoration: "none", fontWeight: 600 }}>
                  Forgot password?
                </a>
              </div>
              {error ? (
                <p role="alert" style={{ margin: 0, fontSize: 14, color: "#FFB27A", fontWeight: 600 }}>
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={busy}
                style={{ minHeight: 52, borderRadius: 999, border: "none", background: "#D4FF3F", color: "#0A0A0B", fontWeight: 600, fontSize: 16, cursor: "pointer", fontFamily: "Inter,sans-serif", marginTop: 4 }}
              >
                {busy ? "Logging in…" : "Log in"}
              </button>
              <p style={{ fontSize: 14, color: "#A1A1AA", margin: "8px 0 0", textAlign: "center" }}>
                New to ANSR?{" "}
                <a href="/signup" style={{ fontWeight: 600, textDecoration: "none" }}>
                  Start a free trial: 24 hours or 60 minutes
                </a>
              </p>
            </form>
          </RequireHydrated>
        </div>
      </main>
    </div>
  );
}
