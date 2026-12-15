// Phone alerts (web push) for ANSR staff and for businesses (every call, booking, credit warnings).
// On iPhone the site must be added to the Home Screen first (iOS 16.4+); Android Chrome works directly.
import { supabase } from "@/lib/supabase";


export type PushState = "unsupported" | "needs-install" | "blocked" | "off" | "on";

const isIos = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

function keyBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function pushState(): Promise<PushState> {
  if (typeof window === "undefined") return "unsupported";
  if (isIos() && !isStandalone()) return "needs-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Asks for permission, subscribes this phone and saves it for the signed-in person. */
export async function turnOnPush(): Promise<{ ok: boolean; error?: string }> {
  const state = await pushState();
  if (state === "needs-install") return { ok: false, error: "On iPhone, first add ANSR to your Home Screen (Share → Add to Home Screen), then open it from there." };
  if (state === "unsupported") return { ok: false, error: "This browser can't show alerts. Try Chrome on Android, or Safari from the Home Screen on iPhone." };
  if (state === "blocked") return { ok: false, error: "Alerts are blocked for ANSR. Allow notifications for this site in your phone's settings, then try again." };
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { ok: false, error: "Alerts weren't allowed." };
  // Public half of ANSR's alert keys (made by the voice server; the private half is in Vault).
  const { data: publicKey } = await supabase.rpc("push_vapid_public");
  if (!publicKey) return { ok: false, error: "Alerts are still being set up on the server. Try again in a minute." };
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(String(publicKey)) }));
  const j = sub.toJSON() as { endpoint: string; keys?: { p256dh?: string; auth?: string } };
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ok: false, error: "Log in first." };
  const { error } = await supabase.from("push_subscriptions").upsert(
    { user_id: u.user.id, endpoint: j.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "", user_agent: navigator.userAgent.slice(0, 200) },
    { onConflict: "endpoint" },
  );
  if (error) return { ok: false, error: "Couldn't save this phone. Try again." };
  return { ok: true };
}

export async function turnOffPush() {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  }
}
