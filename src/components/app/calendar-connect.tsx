// "Connect your calendar": Google now, Apple coming soon.
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useSessionUser } from "@/lib/store";

type Status = { available: boolean; connected: boolean; email: string | null; error: string | null };

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function CalIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

export function CalendarConnect() {
  const user = useSessionUser();
  const real = user?.source === "supabase";
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!real) return setStatus({ available: true, connected: false, email: null, error: null });
    const { data } = await supabase.functions.invoke("google-calendar", { body: { action: "status" } });
    setStatus((data as Status) ?? { available: false, connected: false, email: null, error: null });
  }

  useEffect(() => {
    void load();
    // Back from Google's "Allow" screen.
    const q = new URLSearchParams(window.location.search).get("calendar");
    if (q === "connected") toast.success("Google Calendar connected. ANSR's bookings will go straight into it.");
    else if (q === "cancelled") toast.info("Not connected. You can connect any time.");
    else if (q === "failed") toast.error("That didn't work. Please try again.");
    if (q) window.history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function connectGoogle() {
    if (!real) return toast.info("Calendar connection works on real ANSR accounts.");
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("google-calendar", { body: { action: "start" } });
    if (error || !data?.url) {
      setBusy(false);
      toast.info("Google Calendar is being switched on. Please check back soon.");
      return;
    }
    window.location.href = data.url;
  }

  async function disconnect() {
    setBusy(true);
    await supabase.functions.invoke("google-calendar", { body: { action: "disconnect" } });
    setBusy(false);
    toast.success("Google Calendar disconnected.");
    void load();
  }

  return (
    <section className="rounded-2xl border border-[#232328] bg-[#121214] p-5 text-[#FAFAF9]">
      {status?.connected ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white">
              <GoogleG />
            </span>
            <div>
              <p className="font-semibold">Google Calendar connected</p>
              <p className="text-sm text-[#8B8B93]">{status.email ?? "Your Google account"} · new bookings go straight in</p>
              {status.error ? <p className="mt-1 text-sm text-[#FFB27A]">{status.error}</p> : null}
            </div>
          </div>
          <button onClick={() => void disconnect()} disabled={busy} className="text-sm text-[#8B8B93] underline-offset-2 hover:underline">
            Disconnect
          </button>
        </div>
      ) : (
        <>
          <h2 className="text-lg font-semibold">Connect your calendar</h2>
          <p className="mt-1 text-sm text-[#A1A1AA]">Every booking ANSR makes goes straight into the calendar on your phone.</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <button
              onClick={() => void connectGoogle()}
              disabled={busy || status === null}
              className="flex min-h-[52px] items-center justify-center gap-3 rounded-full bg-white px-5 text-[15px] font-semibold text-[#1F1F1F] disabled:opacity-60"
            >
              <GoogleG />
              {busy ? "Opening Google…" : "Connect Google Calendar"}
            </button>
            <div className="flex flex-col items-center">
              <button
                disabled
                aria-describedby="apple-soon"
                className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-[#2A2A2F] px-5 text-[15px] font-semibold text-[#6B6B73]"
              >
                <CalIcon />
                Apple Calendar
              </button>
              <span id="apple-soon" className="mt-1 text-[11px] tracking-wide text-[#6B6B73]">
                Coming soon
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
