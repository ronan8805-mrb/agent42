// "Who's online" for ANSR staff. While a dashboard is open and on screen, it tells the
// database "I'm here" every minute (and on every page change). Staff see anyone seen in
// the last 2 minutes as online.
import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const ONLINE_MS = 2 * 60_000;
export const isOnline = (at: string | null | undefined, now = Date.now()) => !!at && now - new Date(at).getTime() < ONLINE_MS;

/** "Online", "5 min ago", "3 h ago", "2 days ago", or "Never". */
export function lastSeen(at: string | null | undefined, now = Date.now()) {
  if (!at) return "Never";
  const s = Math.max(0, (now - new Date(at).getTime()) / 1000);
  if (s < ONLINE_MS / 1000) return "Online";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} day${s < 172800 ? "" : "s"} ago`;
}

const PAGE: [RegExp, string][] = [
  [/^\/app\/calls/, "Calls"],
  [/^\/app\/messages/, "Messages"],
  [/^\/app\/(calendar|bookings)/, "Calendar"],
  [/^\/app\/reminders/, "Reminders"],
  [/^\/app\/payments/, "Payments"],
  [/^\/app\/numbers/, "Your number"],
  [/^\/app\/billing/, "Billing"],
  [/^\/app\/setup/, "Knowledge base"],
  [/^\/app\/support/, "Support"],
  [/^\/app\/settings/, "Settings"],
  [/^\/app/, "Dashboard"],
  [/^\/admin/, "Admin"],
];
const pageName = (path: string) => PAGE.find(([re]) => re.test(path))?.[1] ?? "Website";

/** Mount on signed-in pages. `enabled` false (e.g. staff viewing a customer) sends nothing. */
export function usePresence(enabled: boolean) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (!enabled) return;
    const page = pageName(path);
    const ping = () => {
      if (document.visibilityState === "visible") void supabase.rpc("touch_presence", { p_page: page }).then(() => null);
    };
    ping();
    const t = setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [enabled, path]);
}
