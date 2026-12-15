// "Phone alerts" switch, for ANSR staff (admin console) and for businesses (dashboard header).
// Turning it on saves this phone for the signed-in person; the voice server sends the alerts.
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { type PushState, pushState, turnOffPush, turnOnPush } from "@/lib/ansr/push";

export function PhoneAlerts({ onMessage, compact = false }: { onMessage: string; compact?: boolean }) {
  const [state, setState] = useState<PushState | "busy">("busy");
  useEffect(() => { void pushState().then(setState).catch(() => setState("unsupported")); }, []);
  const on = state === "on";
  async function toggle() {
    setState("busy");
    if (on) {
      await turnOffPush().catch(() => null);
      setState(await pushState().catch(() => "unsupported" as PushState));
      toast.success("Phone alerts off on this device.");
      return;
    }
    const r = await turnOnPush().catch((e) => ({ ok: false, error: String(e?.message ?? e) }));
    setState(await pushState().catch(() => "unsupported" as PushState));
    if (r.ok) toast.success(onMessage);
    else toast.error(r.error ?? "Couldn't turn on alerts.");
  }
  return (
    <button
      className={`inline-flex ${compact ? "min-h-8 px-3 text-[12px]" : "min-h-9 px-3.5 text-[13px]"} flex-none items-center gap-1.5 rounded-full font-semibold disabled:opacity-50 ${on ? "bg-[#D4FF3F] text-[#0A0A0B]" : "border border-[#3F3F46] text-[#FAFAF9]"}`}
      onClick={() => void toggle()}
      disabled={state === "busy"}
      aria-pressed={on}
      title={state === "needs-install" ? "On iPhone: Share → Add to Home Screen, then open ANSR from there" : on ? "Tap to turn off alerts on this device" : "Get a buzz on this phone for every call"}
    >
      <span aria-hidden="true">🔔</span>
      {state === "busy" ? "…" : on ? "Alerts on" : "Phone alerts"}
    </button>
  );
}
