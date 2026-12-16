// The glowing bell on a business's dashboard: setup steps they haven't done yet
// (install ANSR on their phone, turn on phone alerts, send their calls to ANSR)
// and news of recent ANSR updates. It glows while anything is new or not done.
// What's been read or hidden is remembered per person in this browser.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Bell, Check, ChevronDown, MoreVertical, Plus, Share, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAppStore, useSessionUser } from "@/lib/store";
import { pushState, type PushState } from "@/lib/ansr/push";
import { PhoneAlerts } from "@/components/phone-alerts";
import { useSupportUnread } from "@/components/support/use-unread";
import { useTrialOver } from "@/components/app/trial-lock";
import { Link } from "@tanstack/react-router";

/* ---------------- News: add new items at the top ---------------- */
const NEWS: { id: string; date: string; title: string; body: string }[] = [
  {
    id: "2026-12-15-support-email",
    date: "15 Dec 2026",
    title: "Support replies now come by email too",
    body: "When ANSR support answers your message, you get an email with a link straight to the reply.",
  },
  {
    id: "2026-12-15-alerts",
    date: "15 Dec 2026",
    title: "Phone alerts for every call",
    body: "Turn on phone alerts to get a buzz for every call, booking, order, message and voicemail, plus warnings before your credit or minutes run out.",
  },
  {
    id: "2026-12-15-voicemail",
    date: "15 Dec 2026",
    title: "Voicemail backup",
    body: "If ANSR ever can't answer a call, the caller is asked to leave a voicemail. You get the recording by email and phone alert, so no call is lost.",
  },
];

type TaskId = "install" | "alerts" | "divert";
type Device = "iphone" | "android" | "computer";

const deviceOf = (): Device => {
  if (typeof navigator === "undefined") return "computer";
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  if (/android/i.test(ua)) return "android";
  return "computer";
};
const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

// Browser storage can be missing or refuse (private mode); then nothing is remembered.
function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
function writeList(key: string, v: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* not remembered */
  }
}

const pretty = (e164: string) => {
  const d = e164.replace(/^\+353/, "0");
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
};

const OPEN_EVENT = "ansr:open-guide";
const CHANGED_EVENT = "ansr:setup-changed";
/** Opens the bell's panel with one guide unfolded (used by the banner and anywhere else). */
export const openGuide = (id: TaskId) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));

const TASKS: { id: TaskId; title: string; sub: string }[] = [
  { id: "install", title: "Install ANSR on your phone", sub: "One tap to open your dashboard, like any other app" },
  { id: "alerts", title: "Turn on phone alerts", sub: "Never miss a call, even if you don't check your email" },
  { id: "divert", title: "Send your calls to ANSR", sub: "Ring you first, or go straight to ANSR: your choice" },
];

/** What's done, hidden and read, shared by the bell and the banner. */
function useSetup() {
  const user = useSessionUser();
  const numbers = useAppStore((s) => s.numbers);
  const uid = user?.id ?? "";
  const ansrNumber = useMemo(() => numbers.find((n) => n.clientId === uid)?.e164 ?? null, [numbers, uid]);
  const [seen, setSeen] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [push, setPush] = useState<PushState | null>(null);
  const [alertsAnywhere, setAlertsAnywhere] = useState(false);
  const [device, setDevice] = useState<Device>("computer");
  const [standalone, setStandalone] = useState(false);
  const seenKey = `ansr-updates-seen:${uid}`;
  const hiddenKey = `ansr-updates-hidden:${uid}`;

  const refresh = useCallback(() => {
    setSeen(readList(seenKey));
    setHidden(readList(hiddenKey));
    void pushState().then(setPush).catch(() => setPush("unsupported"));
    // Alerts count as on if this person turned them on on any phone or computer.
    void supabase
      .from("push_subscriptions")
      .select("endpoint", { count: "exact", head: true })
      .then(({ count }) => setAlertsAnywhere((count ?? 0) > 0));
  }, [seenKey, hiddenKey]);

  useEffect(() => {
    if (!uid) return;
    setDevice(deviceOf());
    setStandalone(isStandalone());
    refresh();
    window.addEventListener(CHANGED_EVENT, refresh);
    return () => window.removeEventListener(CHANGED_EVENT, refresh);
  }, [uid, refresh]);

  const save = (key: string, v: string[]) => {
    writeList(key, v);
    window.dispatchEvent(new Event(CHANGED_EVENT));
  };
  const done: Record<TaskId, boolean> = {
    install: standalone || hidden.includes("done:install"),
    alerts: push === "on" || alertsAnywhere,
    divert: hidden.includes("done:divert"),
  };
  const pending = TASKS.filter((t) => !done[t.id] && !hidden.includes(`hide:${t.id}`));
  // Auto top-up: suggested once a business is on a paid plan. "Not now" quiets it for 30 days.
  const snoozed = hidden.find((h) => h.startsWith("snooze:topup:"));
  const snoozedTill = snoozed ? Number(snoozed.split(":")[2]) : 0;
  const credit = user?.credit;
  const suggestTopup =
    !!user && user.source === "supabase" && !user.staffView && user.plan !== "trial" && !!credit && !credit.auto && Date.now() > snoozedTill;
  const unseenNews = NEWS.filter((n) => !seen.includes(n.id));
  return {
    user,
    ansrNumber,
    seen,
    hidden,
    push,
    device,
    done,
    pending,
    unseenNews,
    refresh,
    suggestTopup,
    topupPack: credit?.pack || 25,
    snoozeTopup: () =>
      save(hiddenKey, [...hidden.filter((h) => !h.startsWith("snooze:topup:")), `snooze:topup:${Date.now() + 30 * 86400_000}`]),
    mark: (entry: string) => save(hiddenKey, Array.from(new Set([...hidden, entry]))),
    unhideAll: () => save(hiddenKey, hidden.filter((h) => !h.startsWith("hide:"))),
    readNews: () => save(seenKey, Array.from(new Set([...seen, ...NEWS.map((n) => n.id)]))),
  };
}

export function UpdatesBell() {
  const st = useSetup();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { refresh } = st;

  useEffect(() => {
    const onOpen = (e: Event) => {
      setExpanded(String((e as CustomEvent).detail ?? ""));
      setOpen(true);
      refresh();
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [refresh]);

  const realBiz = st.user?.source === "supabase" && !st.user?.staffView ? st.user?.businessId : null;
  const replies = useSupportUnread(realBiz);
  const trialOver = useTrialOver(st.user);
  if (!st.user) return null;
  const { pending, unseenNews, done, device, push } = st;
  const count = pending.length + unseenNews.length + replies + (st.suggestTopup ? 1 : 0) + (trialOver ? 1 : 0);

  function close() {
    setOpen(false);
    // Opening the panel counts as reading the news; setup steps stay until done or hidden.
    if (unseenNews.length) st.readNews();
  }
  function toggleOpen() {
    if (open) return close();
    setOpen(true);
    refresh();
  }
  const finish = (entry: string) => {
    st.mark(entry);
    setExpanded(null);
  };

  const body = (id: TaskId) =>
    id === "install" ? (
      <>
        <InstallGuide device={device} />
        {done.install ? null : <TaskButtons onDone={() => finish("done:install")} onHide={() => finish("hide:install")} doneLabel="I've installed it" />}
      </>
    ) : id === "alerts" ? (
      <>
        <AlertsGuide device={device} push={push} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {push !== "needs-install" && !st.user?.staffView ? (
            <PhoneAlerts onMessage="Phone alerts on. You'll get a buzz for every call, booking, message and voicemail, plus credit and account warnings." />
          ) : null}
          {done.alerts ? null : (
            <button type="button" onClick={() => finish("hide:alerts")} className="min-h-9 rounded-full px-3 text-[13px] text-[#A1A1AA] hover:text-[#FAFAF9]">
              Not now
            </button>
          )}
        </div>
      </>
    ) : (
      <>
        <DivertGuide number={st.ansrNumber} device={device} />
        {done.divert ? null : <TaskButtons onDone={() => finish("done:divert")} onHide={() => finish("hide:divert")} doneLabel="My calls are set up" />}
      </>
    );

  return (
    <div className="relative">
      <style>{`
        @keyframes ansrGlow{0%,100%{box-shadow:0 0 0 0 rgba(212,255,63,.55)}50%{box-shadow:0 0 0 7px rgba(212,255,63,0)}}
        .ansr-glow{animation:ansrGlow 1.8s ease-in-out infinite;border-color:#D4FF3F!important;color:#D4FF3F}
        @keyframes ansrGlowRed{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 7px rgba(239,68,68,0)}}
        .ansr-glow-red{animation:ansrGlowRed 1.4s ease-in-out infinite;border-color:#EF4444!important;color:#EF4444}
        @media (prefers-reduced-motion:reduce){.ansr-glow,.ansr-glow-red{animation:none}}
      `}</style>
      <button
        type="button"
        onClick={toggleOpen}
        className={`relative grid size-9 place-items-center rounded-full border border-[#3F3F46] text-[#FAFAF9] ${trialOver ? "ansr-glow-red" : count ? "ansr-glow" : ""}`}
        aria-label={count ? `Updates and setup: ${count} new` : "Updates and setup"}
        aria-expanded={open}
      >
        <Bell className="size-4" />
        {count ? (
          <span className={`absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold ${trialOver ? "bg-[#EF4444] text-white" : "bg-[#D4FF3F] text-[#0A0A0B]"}`}>
            {count}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <button type="button" aria-label="Close updates" onClick={close} className="fixed inset-0 z-40 cursor-default bg-black/40 sm:bg-transparent" />
          <div
            role="dialog"
            aria-label="Updates and setup"
            className="fixed inset-x-2 top-16 z-50 max-h-[80vh] overflow-y-auto rounded-2xl border border-[#2A2A2F] bg-[#121214] p-4 text-[#FAFAF9] shadow-2xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-11 sm:w-[420px]"
          >
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">Updates and setup</p>
              <button type="button" onClick={close} aria-label="Close" className="grid size-8 place-items-center rounded-full text-[#A1A1AA] hover:text-[#FAFAF9]">
                <X className="size-4" />
              </button>
            </div>

            {trialOver ? (
              <Link
                to="/app/billing"
                onClick={close}
                role="alert"
                className="mt-3 flex items-center gap-3 rounded-xl border-2 border-[#EF4444] bg-[#2A0F0F] px-3.5 py-3 text-[#FAFAF9] no-underline"
              >
                <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-[#EF4444] text-[18px] font-extrabold text-white">!</span>
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">Free trial ended: ANSR isn't answering your calls</span>
                  <span className="block text-[12px] text-[#FCA5A5]">Pick a plan to switch your number back on. Tap here.</span>
                </span>
                <span className="rounded-full bg-[#EF4444] px-2 py-0.5 text-[10px] font-bold text-white">URGENT</span>
              </Link>
            ) : null}

            {replies ? (
              <Link
                to="/app/support"
                onClick={close}
                className="mt-3 flex items-center gap-3 rounded-xl border border-[#D4FF3F] bg-[#14170C] px-3.5 py-3 text-[#FAFAF9] no-underline"
              >
                <span aria-hidden="true" className="text-[18px]">💬</span>
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">
                    {replies === 1 ? "New reply from ANSR support" : `${replies} new replies from ANSR support`}
                  </span>
                  <span className="block text-[12px] text-[#A1A1AA]">Tap to read it</span>
                </span>
                <span className="rounded-full bg-[#D4FF3F] px-2 py-0.5 text-[10px] font-bold text-[#0A0A0B]">NEW</span>
              </Link>
            ) : null}

            {st.suggestTopup ? (
              <div className="relative mt-3 overflow-hidden rounded-xl border border-[#D4FF3F]/60 bg-[radial-gradient(120%_140%_at_0%_0%,#2A3510_0%,#14170C_45%,#0F0F11_100%)] p-3.5">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-[#D4FF3F] text-[18px] text-[#0A0A0B] shadow-[0_0_18px_rgba(212,255,63,.45)]">⚡</span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold">Never run out of minutes</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#C4C4CC]">
                      Switch on auto top-up and ANSR quietly adds €{st.topupPack} of credit when yours runs low, so your line never goes quiet and you never have to top up by hand. Change it or turn it off any time.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <Link
                        to="/app"
                        search={{ view: "usage" }}
                        onClick={close}
                        className="inline-flex min-h-9 items-center rounded-full bg-[#D4FF3F] px-3.5 text-[13px] font-semibold text-[#0A0A0B] no-underline"
                      >
                        Switch it on
                      </Link>
                      <button type="button" onClick={st.snoozeTopup} className="min-h-9 rounded-full px-3 text-[13px] text-[#A1A1AA] hover:text-[#FAFAF9]">
                        Not now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <section className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D4FF3F]">
                {pending.length ? "Finish setting up" : "How-to guides"}
              </p>
              <ul className="mt-2 space-y-2">
                {TASKS.map((t) => (
                  <Item
                    key={t.id}
                    id={t.id}
                    title={t.title}
                    sub={done[t.id] ? "Done ✓  Tap to see the steps again" : t.sub}
                    todo={pending.some((p) => p.id === t.id)}
                    expanded={expanded}
                    setExpanded={setExpanded}
                  >
                    {body(t.id)}
                  </Item>
                ))}
              </ul>
            </section>

            <section className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">What's new</p>
              <ul className="mt-2 space-y-2">
                {NEWS.map((n) => (
                  <li key={n.id} className="rounded-xl border border-[#232328] bg-[#0F0F11] px-3.5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] font-semibold">{n.title}</p>
                      {!st.seen.includes(n.id) ? <span className="mt-0.5 flex-none rounded-full bg-[#D4FF3F] px-1.5 py-0.5 text-[10px] font-bold text-[#0A0A0B]">NEW</span> : null}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#C4C4CC]">{n.body}</p>
                    <p className="mt-1 text-[11px] text-[#6B6B73]">{n.date}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** A tappable strip under the header for the next setup step; tapping opens its guide. */
export function SetupBanner() {
  const st = useSetup();
  const next = st.pending[0];
  if (!st.user || !next) return null;
  const icon = next.id === "install" ? "📲" : next.id === "alerts" ? "🔔" : "📞";
  return (
    <div className="border-b border-[#262E12] bg-[#14170C] text-[#FAFAF9]">
      <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-4 py-2 sm:px-7">
        <button type="button" onClick={() => openGuide(next.id)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 text-left">
          <span aria-hidden="true" className="text-[18px]">{icon}</span>
          <span className="min-w-0">
            <span className="block text-[14px] font-semibold">{next.title}</span>
            <span className="block truncate text-[12px] text-[#A1A1AA]">{next.sub}</span>
          </span>
          <span className="ml-auto flex-none rounded-full bg-[#D4FF3F] px-3 py-1 text-[12px] font-semibold text-[#0A0A0B]">Show me how</span>
        </button>
        <button type="button" onClick={() => st.mark(`hide:${next.id}`)} aria-label={`Hide: ${next.title}`} className="grid size-8 flex-none place-items-center rounded-full text-[#A1A1AA] hover:text-[#FAFAF9]">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------------- Pieces ---------------- */
function Item({
  id,
  title,
  sub,
  todo = true,
  expanded,
  setExpanded,
  children,
}: {
  id: string;
  title: string;
  sub: string;
  todo?: boolean;
  expanded: string | null;
  setExpanded: (v: string | null) => void;
  children: ReactNode;
}) {
  const on = expanded === id;
  return (
    <li className={todo ? "rounded-xl border border-[#3A4A14] bg-[#14170C]" : "rounded-xl border border-[#232328] bg-[#0F0F11]"}>
      <button type="button" onClick={() => setExpanded(on ? null : id)} aria-expanded={on} className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left">
        <span>
          <span className="block text-[14px] font-semibold">{title}</span>
          <span className="block text-[12px] text-[#A1A1AA]">{sub}</span>
        </span>
        <ChevronDown className={`size-4 flex-none text-[#D4FF3F] transition-transform ${on ? "rotate-180" : ""}`} />
      </button>
      {on ? <div className="border-t border-[#262E12] px-3.5 pb-3.5 pt-3">{children}</div> : null}
    </li>
  );
}

function TaskButtons({ onDone, onHide, doneLabel }: { onDone: () => void; onHide: () => void; doneLabel: string }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={onDone} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#D4FF3F] px-3.5 text-[13px] font-semibold text-[#0A0A0B]">
        <Check className="size-3.5" /> {doneLabel}
      </button>
      <button type="button" onClick={onHide} className="min-h-9 rounded-full px-3 text-[13px] text-[#A1A1AA] hover:text-[#FAFAF9]">
        Not now
      </button>
    </div>
  );
}

function Tabs({ device, children }: { device: Device; children: (d: Exclude<Device, "computer">) => ReactNode }) {
  const [d, setD] = useState<Exclude<Device, "computer">>(device === "android" ? "android" : "iphone");
  return (
    <div>
      {device === "computer" ? (
        <p className="mb-2 rounded-lg bg-[#1C1C20] px-3 py-2 text-[12px] text-[#C4C4CC]">
          Do this on your phone: open <b>ansrmycall.com</b> there and log in.
        </p>
      ) : null}
      <div className="mb-3 inline-flex rounded-full border border-[#2A2A2F] p-0.5 text-[12px]" role="tablist">
        {(["iphone", "android"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={d === k}
            onClick={() => setD(k)}
            className={`rounded-full px-3 py-1 font-semibold ${d === k ? "bg-[#FAFAF9] text-[#0A0A0B]" : "text-[#A1A1AA]"}`}
          >
            {k === "iphone" ? "iPhone" : "Android"}
          </button>
        ))}
      </div>
      {children(d)}
    </div>
  );
}

function Steps({ steps }: { steps: { text: ReactNode; pic: ReactNode }[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="grid grid-cols-[1fr_118px] items-center gap-3">
          <p className="text-[13px] leading-relaxed text-[#E4E4E7]">
            <span className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-[#D4FF3F] text-[11px] font-bold text-[#0A0A0B]">{i + 1}</span>
            {s.text}
          </p>
          {s.pic}
        </li>
      ))}
    </ol>
  );
}

/* Small drawn phone screens showing where to tap (the lime ring marks the spot). */
function Screen({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div role="img" aria-label={label} className="relative h-[92px] overflow-hidden rounded-[14px] border-2 border-[#3F3F46] bg-[#F4F4F5] text-[#0A0A0B]">
      {children}
    </div>
  );
}
const Ring = ({ children }: { children: ReactNode }) => (
  <span className="inline-grid size-6 place-items-center rounded-full outline outline-2 outline-offset-1 outline-[#84CC16] bg-white">{children}</span>
);
function SafariBar() {
  return (
    <Screen label="Safari: the Share button at the bottom of the screen">
      <div className="mx-2 mt-2 h-4 rounded bg-white text-center text-[8px] leading-4 text-[#71717A]">ansrmycall.com</div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-around bg-white py-1.5 text-[#2563EB]">
        <span className="text-[11px]">‹</span>
        <span className="text-[11px]">›</span>
        <Ring><Share className="size-3.5" /></Ring>
        <span className="text-[10px]">▢</span>
      </div>
    </Screen>
  );
}
function ChromeIosBar() {
  return (
    <Screen label="Chrome on iPhone: the Share button in the address bar">
      <div className="mx-2 mt-2 flex items-center gap-1 rounded-full bg-white px-2 py-1">
        <span className="flex-1 text-[8px] text-[#71717A]">ansrmycall.com</span>
        <Ring><Share className="size-3.5 text-[#2563EB]" /></Ring>
      </div>
    </Screen>
  );
}
function ChromeAndroidBar() {
  return (
    <Screen label="Chrome on Android: the three-dot menu at the top right">
      <div className="mx-2 mt-2 flex items-center gap-1 rounded-full bg-white px-2 py-1">
        <span className="flex-1 text-[8px] text-[#71717A]">ansrmycall.com</span>
        <Ring><MoreVertical className="size-3.5" /></Ring>
      </div>
    </Screen>
  );
}
function MenuRow({ label, icon }: { label: string; icon: ReactNode }) {
  return (
    <Screen label={`Menu: ${label}`}>
      <div className="absolute inset-x-1.5 bottom-1.5 space-y-1 rounded-lg bg-white p-1.5 text-[8px]">
        <div className="rounded px-1.5 py-1 text-[#71717A]">Copy</div>
        <div className="flex items-center justify-between rounded bg-[#ECFCCB] px-1.5 py-1 font-semibold outline outline-2 outline-[#84CC16]">
          {label} {icon}
        </div>
      </div>
    </Screen>
  );
}
function HomeIcon() {
  return (
    <Screen label="The ANSR app on your home screen">
      <div className="grid h-full grid-cols-3 place-items-center bg-gradient-to-b from-[#1E3A8A] to-[#0F172A] px-2">
        <span className="size-6 rounded-md bg-white/20" />
        <span className="flex flex-col items-center">
          <img src="/icons/icon-192.png" alt="" className="size-8 rounded-lg outline outline-2 outline-offset-1 outline-[#D4FF3F]" />
          <span className="mt-0.5 text-[7px] text-white">ANSR</span>
        </span>
        <span className="size-6 rounded-md bg-white/20" />
      </div>
    </Screen>
  );
}
function AlertsButtonPic() {
  return (
    <Screen label="The Phone alerts button at the top of your ANSR dashboard">
      <div className="flex h-full items-center justify-center bg-[#0A0A0B]">
        <span className="rounded-full border border-[#3F3F46] px-2 py-1 text-[9px] font-semibold text-white outline outline-2 outline-offset-2 outline-[#D4FF3F]">🔔 Phone alerts</span>
      </div>
    </Screen>
  );
}
function AllowPic() {
  return (
    <Screen label="Your phone asks to allow notifications: tap Allow">
      <div className="flex h-full items-center justify-center bg-[#71717A]/40 p-2">
        <div className="w-full rounded-lg bg-white p-1.5 text-center text-[7px]">
          <p className="font-semibold">"ANSR" would like to send you notifications</p>
          <div className="mt-1 grid grid-cols-2 gap-1 text-[8px]">
            <span className="text-[#2563EB]">Don't allow</span>
            <span className="rounded font-bold text-[#2563EB] outline outline-2 outline-[#84CC16]">Allow</span>
          </div>
        </div>
      </div>
    </Screen>
  );
}

function InstallGuide({ device }: { device: Device }) {
  const [browser, setBrowser] = useState<"safari" | "chrome">("safari");
  return (
    <Tabs device={device}>
      {(d) =>
        d === "iphone" ? (
          <div>
            <div className="mb-3 flex gap-2 text-[12px]">
              {(["safari", "chrome"] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrowser(b)}
                  className={`rounded-full border px-2.5 py-0.5 ${browser === b ? "border-[#D4FF3F] text-[#D4FF3F]" : "border-[#2A2A2F] text-[#A1A1AA]"}`}
                >
                  {b === "safari" ? "Safari" : "Chrome"}
                </button>
              ))}
            </div>
            <Steps
              steps={[
                browser === "safari"
                  ? { text: <>Open <b>ansrmycall.com</b> in Safari and tap the <b>Share</b> button at the bottom.</>, pic: <SafariBar /> }
                  : { text: <>Open <b>ansrmycall.com</b> in Chrome and tap the <b>Share</b> button in the address bar.</>, pic: <ChromeIosBar /> },
                { text: <>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</>, pic: <MenuRow label="Add to Home Screen" icon={<Plus className="size-2.5" />} /> },
                { text: <>Open ANSR from the new icon on your home screen and log in.</>, pic: <HomeIcon /> },
              ]}
            />
          </div>
        ) : (
          <Steps
            steps={[
              { text: <>Open <b>ansrmycall.com</b> in Chrome and tap <b>⋮</b> at the top right.</>, pic: <ChromeAndroidBar /> },
              { text: <>Tap <b>Add to home screen</b> (or <b>Install app</b>), then <b>Install</b>.</>, pic: <MenuRow label="Add to home screen" icon={<Plus className="size-2.5" />} /> },
              { text: <>Open ANSR from the new icon on your home screen.</>, pic: <HomeIcon /> },
            ]}
          />
        )
      }
    </Tabs>
  );
}

function AlertsGuide({ device, push }: { device: Device; push: PushState | null }) {
  return (
    <div>
      {push === "needs-install" ? (
        <p className="mb-3 rounded-lg border border-[#FFB27A]/40 bg-[#FFB27A]/10 px-3 py-2 text-[12px] text-[#FFD7B8]">
          On iPhone, alerts only work from the ANSR app on your home screen. Do "Install ANSR on your phone" first, then open ANSR from the icon.
        </p>
      ) : null}
      {push === "blocked" ? (
        <p className="mb-3 rounded-lg border border-[#FFB27A]/40 bg-[#FFB27A]/10 px-3 py-2 text-[12px] text-[#FFD7B8]">
          Alerts are blocked on this phone. Allow notifications for ANSR in your phone's settings, then come back and tap Phone alerts.
        </p>
      ) : null}
      <Tabs device={device}>
        {(d) => (
          <Steps
            steps={[
              {
                text:
                  d === "iphone" ? (
                    <>Open ANSR from your <b>home screen icon</b> (not Safari) and tap <b>🔔 Phone alerts</b> at the top.</>
                  ) : (
                    <>Open ANSR on your phone and tap <b>🔔 Phone alerts</b> at the top.</>
                  ),
                pic: <AlertsButtonPic />,
              },
              { text: <>Tap <b>Allow</b> when your phone asks. The button turns lime: <b>Alerts on</b>.</>, pic: <AllowPic /> },
            ]}
          />
        )}
      </Tabs>
      <p className="mt-3 text-[12px] text-[#A1A1AA]">
        You'll get a buzz for every call, urgent call, booking, message and voicemail, plus credit and trial warnings. Do it on every phone that should get them.
      </p>
    </div>
  );
}

function Code({ code, label, dial: canDial }: { code: string; label: string; dial: boolean }) {
  const dial = `tel:${code.replace(/#/g, "%23")}`;
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#0A0A0B] px-3 py-2">
      <span>
        <span className="block text-[12px] text-[#A1A1AA]">{label}</span>
        <span className="block font-mono text-[14px] font-semibold tracking-wide text-[#FAFAF9]">{code}</span>
      </span>
      {canDial ? (
        <a href={dial} className="flex-none rounded-full border border-[#3F3F46] px-3 py-1 text-[12px] font-semibold">
          Dial
        </a>
      ) : null}
    </div>
  );
}

function DivertGuide({ number, device }: { number: string | null; device: Device }) {
  if (!number)
    return <p className="text-[13px] text-[#C4C4CC]">Your ANSR number is being set up. These steps will show your codes as soon as it's ready.</p>;
  const n = number.replace(/^\+353/, "0");
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-[#E4E4E7]">
        Your ANSR number is <b>{pretty(number)}</b>. Dial one of these from your business mobile and press call:
      </p>
      <Code dial={device === "android"} label="Ring me for 20 seconds first, then ANSR answers" code={`**61*${n}**20#`} />
      <Code dial={device === "android"} label="ANSR answers every call straight away" code={`**21*${n}#`} />
      <Code dial={device === "android"} label="ANSR answers when I'm on another call" code={`**67*${n}#`} />
      <Code dial={device === "android"} label="ANSR answers when my phone is off or has no signal" code={`**62*${n}#`} />
      <p className="text-[12px] leading-relaxed text-[#A1A1AA]">
        Your phone shows a message when it's on. To check, dial <b className="font-mono">*#61#</b>. To turn all of them off, dial{" "}
        <b className="font-mono">##002#</b>. If a code doesn't work, turn off Wi-Fi calling and try again.
        {device === "iphone" ? " On iPhone, type the code into the Phone keypad yourself." : ""}
        {device === "android"
          ? " Or in settings: Phone app → ⋮ → Settings → Supplementary services → Call forwarding → Voice call."
          : ""}
      </p>
    </div>
  );
}
