/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
// Live-app wrappers around the generated design views. Each wrapper extends the
// generated logic so customers only see their own trade and plan, and wires
// actions (sign-up, save, log out) to the app store.
import { OUTCOME, ago, dayLabel, hhmm, isToday, mmss, prettyPhone, sameDay, type RealBooking, type RealCall, type RealUsage } from "@/lib/ansr/activity";
import { Logic as DashboardLogic } from "./generated/Dashboard.logic";
import { DashboardView } from "./generated/Dashboard.view";
import { Logic as KbLogic } from "./generated/PricePage.logic";
import { PricePageView } from "./generated/PricePage.view";
import { Logic as SignupLogic } from "./generated/Signup.logic";
import { SignupView } from "./generated/Signup.view";
import { Logic as AdminLogic } from "./generated/Admin.logic";
import { AdminView } from "./generated/Admin.view";
import { MainView } from "./generated/Main.view";
import { TRADES } from "@/lib/ansr/trade-list";
import { supabase } from "@/lib/supabase";
import { toggleRecording } from "@/lib/ansr/recording";
import { realStats } from "@/lib/ansr/real-stats";
import { fillBlanks, learnedCards, type FillCounts, type ReadResponse } from "@/lib/ansr/site-fill";

const VOICE_URL = (import.meta.env.VITE_VOICE_URL as string | undefined) || "https://agent42-production.up.railway.app";

export type PlanKey = "starter" | "pro" | "elite";

/* ---------------- Dashboard ---------------- */
const CREDIT_KEYS = ["bal", "auto", "pack", "limit"];
class LiveDashboard extends DashboardLogic {
  constructor(props) {
    super(props);
    this.state = {
      ...this.state,
      ...(props.credit || {}),
      ind: props.trade || this.state.ind,
      plan: props.plan || this.state.plan,
      elite: !!props.elite,
      view: props.view || this.state.view,
    };
  }
  renderVals() {
    // Save prepaid credit changes (top-ups, auto top-up settings) to the account.
    if (!this.__wrapped) {
      const set = this.setState.bind(this);
      this.setState = (patch) => {
        set(patch);
        if (this.props.onCreditChange && CREDIT_KEYS.some((k) => k in patch)) {
          const next = { ...this.state, ...patch };
          this.props.onCreditChange({ bal: next.bal, auto: next.auto, pack: next.pack, limit: next.limit });
        }
      };
      this.__wrapped = true;
    }
    const base = super.renderVals();
    // Real accounts: their own calls and bookings replace the sample data.
    const v = this.props.real ? { ...base, ...realVals(base, this.props.real, this.state, (p) => this.setState(p)) } : base;
    // Statistics: the business's own figures. On a trial they can flip to the example to see a busy month.
    if (this.props.real) {
      const R = this.props.real;
      const ex = !!R.trial && !!this.state.showExample;
      Object.assign(v, ex ? {} : realStats(R.calls, R.bookings), {
        statsSample: ex ? "Example figures, not yours" : R.calls.length ? "Your own calls, updated live" : "Your own calls: none yet",
        exToggle: !!R.trial,
        exLabel: ex ? "Show my figures" : "Show an example",
        exPressed: ex ? "true" : "false",
        exBg: ex ? "#D4FF3F" : "transparent",
        exFg: ex ? "#0A0A0B" : "#D4FF3F",
        toggleEx: () => this.setState({ showExample: !ex }),
      });
    }
    return {
      ...v,
      showPreview: !!this.props.preview,
      bizLabel: this.props.business || v.bizLabel,
      // Real accounts pay for top-ups by card; the wrapper handles it.
      buyOpts: this.props.onTopUp
        ? v.buyOpts.map((b, i) => ({ ...b, buy: () => this.props.onTopUp([10, 25, 50, 100][i]) }))
        : v.buyOpts,
      canLogout: !!this.props.onLogout,
      logout: () => this.props.onLogout?.(),
    };
  }
}
export function DashboardPage(props: {
  trade?: string;
  plan?: PlanKey;
  business?: string;
  preview?: boolean;
  view?: "home" | "usage" | "stats";
  elite?: boolean;
  credit?: { bal: number; auto: boolean; pack: number; limit: number };
  onCreditChange?: (c: { bal: number; auto: boolean; pack: number; limit: number }) => void;
  onTopUp?: (amount: number) => void;
  onLogout?: () => void;
  real?: RealData;
}) {
  return <DashboardView {...props} Logic={LiveDashboard} />;
}


/* ---------------- Real data for real accounts ---------------- */
type RealData = { calls: RealCall[]; bookings: RealBooking[]; usage?: RealUsage | null; onUrgentDone: (id: string) => void; trial?: boolean };

/** The account's real minutes this period: answering (inbound) and, on Elite, reminder calls (outbound). */
function usageVals(u: RealUsage, bal: number) {
  const fmtE = (x: number) => "€" + x.toFixed(2).replace(/\.00$/, "");
  const rate = (u.extra_rate_cents ?? 15) / 100;
  const used = u.minutes_used;
  const incl = u.included_minutes;
  const pct = incl ? Math.min(100, Math.round((used / incl) * 100)) : 0;
  const extra = Math.max(0, used - incl);
  const color = (x: number, of: number) => (x >= of ? "#FF8A3D" : x >= of * 0.8 ? "#FFB27A" : "#D4FF3F");
  const name = u.plan === "elite" ? "Elite" : u.plan === "pro" ? "Pro" : u.plan === "starter" ? "Starter" : "Free trial";
  const hasOut = u.outbound_included_minutes > 0 || u.outbound_rate_cents > 0;
  const oUsed = u.outbound_minutes_used;
  const oIncl = u.outbound_included_minutes;
  const oRate = u.outbound_rate_cents / 100;
  const oPct = oIncl ? Math.min(100, Math.round((oUsed / oIncl) * 100)) : 0;
  const left = Math.max(0, incl - used);
  return {
    uPlanNote: `${name} · ${incl} answering minutes included${u.plan === "trial" ? "" : `, then ${Math.round(rate * 100)}c a minute`} · resets each billing month`,
    uUsed: used.toLocaleString("en-IE"),
    uIncl: String(incl),
    uPct: String(pct),
    uW: pct + "%",
    uColor: color(used, incl),
    uMini: [
      { label: "Left", value: left.toLocaleString("en-IE") + " min", color: used >= incl ? "#FFB27A" : "#FAFAF9" },
      ...(hasOut ? [{ label: "Reminders left", value: Math.max(0, oIncl - oUsed).toLocaleString("en-IE") + " min", color: oUsed >= oIncl ? "#FFB27A" : "#FAFAF9" }] : []),
      { label: "Credit", value: fmtE(bal), color: bal < 5 ? "#FF8A3D" : "#D4FF3F" },
    ],
    uStats: [
      { label: "Minutes left", value: left.toLocaleString("en-IE"), sub: extra ? `+${extra} extra (${fmtE(extra * rate)})` : "this billing month", color: used >= incl ? "#FFB27A" : "#FAFAF9" },
      { label: "Credit", value: fmtE(bal), sub: `≈${Math.floor(bal / rate).toLocaleString("en-IE")} extra answering min`, color: bal < 5 ? "#FF8A3D" : "#D4FF3F" },
      hasOut
        ? { label: "Reminder minutes left", value: Math.max(0, oIncl - oUsed).toLocaleString("en-IE"), sub: `of ${oIncl} included`, color: oUsed >= oIncl ? "#FFB27A" : "#FAFAF9" }
        : { label: "Used", value: used.toLocaleString("en-IE"), sub: "answering minutes", color: "#FAFAF9" },
    ],
    fUseSum: `${used.toLocaleString("en-IE")} / ${incl} min · ${fmtE(bal)} credit`,
    hasOut,
    oUsed: oUsed.toLocaleString("en-IE"),
    oIncl: String(oIncl),
    oPct: String(oPct),
    oW: oPct + "%",
    oColor: color(oUsed, oIncl),
    oNote: `Calls ANSR makes to remind your customers · ${oIncl} minutes included, then ${Math.round(oRate * 100)}c a minute`,
    uRates: [
      { label: "Answering calls (inbound)", value: `${Math.round(rate * 100)}c a minute`, sub: `after your ${incl} included minutes` },
      ...(hasOut ? [{ label: "Reminder calls (outbound)", value: `${Math.round(oRate * 100)}c a minute`, sub: `after your ${oIncl} included minutes` }] : []),
    ],
  };
}
const PILL: Record<string, string> = OUTCOME;
const DID: Record<string, string> = {
  booked: "Booked them in.",
  order: "Took the order.",
  urgent: "Flagged it as urgent and alerted you.",
  message: "Took a message for you.",
  quote: "Took the details for a quote.",
  answered: "Answered their question.",
  declined: "Politely declined (sales call).",
  missed: "The caller hung up before ANSR could help.",
};

function realVals(v: any, R: RealData, st: any, setState: (p: any) => void) {
  const now = new Date();
  const todayCalls = R.calls.filter((c) => isToday(c.started_at));
  const weekAgo = Date.now() - 7 * 864e5;
  const weekCalls = R.calls.filter((c) => new Date(c.started_at).getTime() >= weekAgo);
  const urgentCalls = R.calls.filter((c) => c.urgent && !c.urgent_done_at);
  const n = (x: number, one: string, many = one + "s") => `${x} ${x === 1 ? one : many}`;

  const urgent = urgentCalls.map((c, i) => ({
    i,
    title: c.summary?.split(/[.!?]/)[0] || "Urgent call",
    detail: (c.caller_name || "Caller") + (c.summary ? " · " + c.summary : ""),
    ago: ago(c.started_at),
    phone: prettyPhone(c.caller_number),
    tel: "tel:" + c.caller_number,
    done: () => R.onUrgentDone(c.id),
  }));

  const calls = R.calls.slice(0, 15).map((c) => {
    const key = "r:" + c.id;
    const open = !!(st.open || {})[key];
    const o = c.outcome || "answered";
    const extra = Object.entries(c.details || {})
      .filter(([, x]) => x !== null && x !== "" && typeof x !== "object")
      .map(([k, x]) => ({ k: k.replace(/_/g, " "), v: String(x) }));
    return {
      who: c.caller_name || "Unknown caller",
      phone: prettyPhone(c.caller_number),
      tel: "tel:" + c.caller_number,
      what: c.summary || PILL[o] || "Call",
      pill: PILL[o] || o,
      good: o === "booked" || o === "order",
      hot: o === "urgent" || c.urgent,
      plain: !(o === "booked" || o === "order" || o === "urgent" || c.urgent),
      time: isToday(c.started_at) ? hhmm(c.started_at) : dayLabel(c.started_at) + " " + hhmm(c.started_at),
      len: mmss(c.duration_sec || 0),
      playing: st.playingRec === key,
      paused: st.playingRec !== key,
      open,
      expanded: open ? "true" : "false",
      sumLabel: open ? "Hide summary" : "Summary",
      play: () => {
        if (c.recording_url) void toggleRecording(key, c.id, (k) => setState({ playingRec: k }));
      },
      toggle: () => setState({ open: { ...(st.open || {}), [key]: !open } }),
      summary: [
        { k: "Caller", v: (c.caller_name || "Unknown") + " · " + prettyPhone(c.caller_number) },
        { k: "What they wanted", v: c.summary || "—" },
        ...extra,
        { k: "What ANSR did", v: DID[o] || "Handled the call." },
      ],
    };
  });

  // Calendar: the selected day of the coming week.
  const dayOffset = typeof st.day === "number" ? st.day : 0;
  const dayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
  const onDay = (d: Date) => R.bookings.filter((b) => sameDay(new Date(b.starts_at), d));
  const dayBookings = onDay(dayDate);
  const hrs = dayBookings.map((b) => new Date(b.starts_at).getHours());
  const start = Math.min(9, ...hrs);
  const end = Math.max(17, ...hrs.map((h) => h + 1));
  const hours = [];
  for (let h = start; h <= end; h++) {
    const events = dayBookings
      .filter((b) => new Date(b.starts_at).getHours() === h)
      .map((b) => ({ time: hhmm(b.starts_at), title: b.service || "Booking", who: b.customer_name + (b.customer_phone ? " · " + prettyPhone(b.customer_phone) : "") }));
    hours.push({ label: String(h).padStart(2, "0") + ":00", events, free: events.length === 0 });
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const count = onDay(d).length;
    return {
      day: i === 0 ? "Today" : d.toLocaleDateString("en-IE", { weekday: "short" }),
      date: String(d.getDate()),
      count: count + " booked",
      on: dayOffset === i,
      off: dayOffset !== i,
      pick: () => setState({ day: i }),
    };
  });

  // Today's table, in the trade's own columns.
  const cols: string[] = v.todayCols || [];
  const todays = onDay(now);
  const todayRows = todays.map((b) => {
    const cells = [hhmm(b.starts_at), b.customer_name + (b.customer_phone ? "\n" + prettyPhone(b.customer_phone) : ""), b.service || ""];
    const rest = Object.values(b.details || {}).filter((x) => typeof x !== "object").map(String);
    while (cells.length < cols.length) cells.push(rest.shift() ?? "");
    return { cells: cells.slice(0, Math.max(cols.length, 1)) };
  });

  const booked = weekCalls.filter((c) => c.outcome === "booked" || c.outcome === "order").length;
  const messages = weekCalls.filter((c) => c.outcome === "message" || c.outcome === "quote").length;
  const kpis = [
    { label: "Calls this week", value: String(weekCalls.length), sub: "answered by ANSR" },
    { label: "Booked or ordered", value: String(booked), sub: "this week" },
    { label: "Messages taken", value: String(messages), sub: "this week" },
    { label: "Urgent calls", value: String(weekCalls.filter((c) => c.urgent).length), sub: "this week" },
  ];

  return {
    showSample: false,
    // The ANSR/Google switch is for the design preview; real accounts connect on the Calendar page.
    calSources: [],
    fCalSum: "Bookings ANSR makes · tap to see",
    urgent,
    noUrgent: urgent.length === 0,
    urgentCount: urgent.length ? n(urgent.length, "needs you", "need you") : "All clear",
    fUrgSum: urgent.length ? (urgent.length === 1 ? "1 needs you now" : `${urgent.length} need you now`) : "Nothing urgent right now",
    starterUrgent: urgent[0] ? urgent[0].title + " · " + urgent[0].ago : "none yet",
    calls,
    noCalls: calls.length === 0,
    fCallsSum: R.calls.length ? n(todayCalls.length, "call") + " today · tap to see" : "No calls yet",
    hours,
    week,
    todayRows,
    noToday: todayRows.length === 0,
    hasToday: todayRows.length > 0,
    fDaySum: todayRows.length ? `${todayRows.length} booked in today` : "Nothing booked today yet",
    kpis,
    fStatsSum: `${weekCalls.length} calls this week · ${booked} booked`,
    asked: [],
    hasAsked: false,
    gaps: [],
    hasGaps: false,
    ...(R.usage ? usageVals(R.usage, R.usage.balance_cents != null ? R.usage.balance_cents / 100 : Number(st.bal) || 0) : {}),
  };
}

/* ---------------- Knowledge base ---------------- */
// LiveKb's website-reader methods are added on its prototype further down; the interface
// below declares them for TypeScript. That merge is deliberate.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
class LiveKb extends KbLogic {
  constructor(props) {
    super(props);
    const saved = props.saved || {};
    const biz = { ...(this.state.biz || {}) };
    if (props.business && !biz.name) biz.name = props.business;
    this.state = {
      ...this.state,
      biz,
      ...saved,
      ind: props.trade || saved.ind || this.state.ind,
      plan: props.plan || this.state.plan,
      __saved: false,
    };
  }
  renderVals() {
    // Any edit after saving marks the page as unsaved again.
    if (!this.__wrapped) {
      const set = this.setState.bind(this);
      this.setState = (patch) => set("__saved" in patch ? patch : { ...patch, __saved: false, __dirty: true });
      this.__wrapped = true;
    }
    const v = super.renderVals();
    const { __saved, __dirty, __reading, __siteError, __clearAsk, ...data } = this.state;
    return {
      ...v,
      showPreview: !!this.props.preview,
      canSave: !!this.props.onSave,
      saveLabel: __saved ? "Saved" : "Save",
      saveNote: __saved ? "All changes saved. ANSR is using them." : __dirty ? "You have unsaved changes" : "Edit anything, then save",
      saveColor: __saved ? "#D4FF3F" : __dirty ? "#FFB27A" : "#A1A1AA",
      saveBorder: __dirty && !__saved ? "#FFB27A" : "#2A2A2F",
      save: async () => {
        try {
          await this.props.onSave?.(data);
          this.setState({ __saved: true, __dirty: false });
        } catch {
          /* the page shows its own error */
        }
      },
      // Extra fields kept under `extra` in the saved knowledge base.
      ...Object.fromEntries(
        ["StaffCal", "BookHours", "BookGap", "BookAhead", "Notes"].flatMap((k) => {
          const key = k[0].toLowerCase() + k.slice(1);
          const extra = this.state.extra || {};
          return [
            ["x" + k, extra[key] || ""],
            ["setX" + k, (e) => this.setState({ extra: { ...(this.state.extra || {}), [key]: e.target.value }, __saved: false })],
          ];
        }),
      ),
      ...this.siteVals(v),
      clearIdle: !this.state.__clearAsk,
      clearAsk: !!this.state.__clearAsk,
      askClear: () => this.setState({ __clearAsk: true, __saved: this.state.__saved }),
      cancelClear: () => this.setState({ __clearAsk: false, __saved: this.state.__saved }),
      doClear: async () => {
        // Empties this trade's prices, answers, details and own questions. Business details, rules and calendar stay.
        const id = this.state.ind;
        const drop = (o: Record<string, unknown> | undefined) => { const c = { ...(o || {}) }; delete c[id]; return c; };
        const cleared = { data: drop(this.state.data), ans: drop(this.state.ans), trade: drop(this.state.trade), myq: drop(this.state.myq), siteRead: undefined, scanned: false };
        const { __saved, __dirty, __reading, __siteError, __clearAsk, ...rest } = { ...this.state, ...cleared };
        this.setState({ ...cleared, __clearAsk: false, sel: null, __saved: false });
        try {
          await this.props.onSave?.(rest);
          this.setState({ __saved: true, __dirty: false });
        } catch { /* the page shows its own error */ }
      },
      gAccount: this.props.email || v.gAccount,
      homeHref: this.props.homeHref || "/app",
      homeLabel: this.props.homeLabel || "Dashboard",
    };
  }
}
// Website reader: reads the real site on the voice server, fills the blanks, saves.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
interface LiveKb {
  siteVals(v: Record<string, any>): Record<string, unknown>;
  readWebsite(): Promise<void>;
}
LiveKb.prototype.siteVals = function (this: any, v: Record<string, any>) {
  const st = this.state;
  const r = st.siteRead as (ReadResponse & { counts: FillCounts; at: string }) | undefined;
  const busy = !!st.__reading;
  const host = (r?.url || st.web || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const when = r?.at ? new Date(r.at).toLocaleDateString("en-IE", { day: "numeric", month: "short" }) : "";
  // Preview pages and old saves (before the real reader) keep the design's sample cards.
  if (!this.props.businessId) return {};
  return {
    scan: () => void this.readWebsite(),
    scanBusy: busy,
    scanOpacity: busy ? 0.6 : 1,
    scanLabel: busy ? "Reading…" : r ? "Read it again" : "Read my website",
    scanned: !!r && !busy,
    webStatus: busy ? "Reading…" : r ? `Read ${when}` : "Not read yet",
    webError: st.__siteError || "",
    webErrorOn: !!st.__siteError && !busy,
    readSummary: r ? `What ANSR found on ${host} (${r.pages} ${r.pages === 1 ? "page" : "pages"}${r.pdfs ? `, ${r.pdfs} PDF${r.pdfs === 1 ? "" : "s"}` : ""}):` : v.readSummary,
    learned: r ? learnedCards(r) : [],
    ...questionVals(st, r, v),
  };
};
/** After a read: website-based questions first, unanswered sample questions folded away. */
function questionVals(st: any, r: any, v: Record<string, any>) {
  const ind = st.ind;
  const fold: number[] | undefined = r?.trade === ind ? r.foldQs : undefined;
  if (!fold) return {};
  const set = new Set(fold);
  const all = (v.questions ?? []) as { value: string }[];
  const shown = all.filter((_, i) => !set.has(i));
  const more = all.filter((_, i) => set.has(i));
  return {
    ownTop: true,
    ownBottom: false,
    ownTitle: "Based on your website",
    ownNote: "Questions your callers are likely to ask, answered from your site. Change, remove or add any.",
    qIntro: "What ANSR tells callers. Change anything into your own words.",
    stdOn: shown.length > 0,
    stdTitle: "Common questions your website answers",
    questions: shown,
    moreQs: more,
    moreQsOn: more.length > 0,
    moreQsTitle: `Other things callers often ask (optional, ${more.length})`,
  };
}
LiveKb.prototype.readWebsite = async function (this: any) {
  const url = String(this.state.web || "").trim();
  if (!url) { this.setState({ __siteError: "Type your website address first.", __saved: this.state.__saved }); return; }
  this.setState({ __reading: true, __siteError: "", __saved: this.state.__saved });
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Please sign in again.");
    const ind = this.cur();
    const cats = this.dataFor(ind);
    const items = cats.flatMap((c: { items: { name: string }[] }) => c.items.map((i) => i.name)).filter(Boolean);
    const res = await fetch(`${VOICE_URL}/site/read`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ business_id: this.props.businessId, url, trade: ind.id, items, weekly: this.state.weekly !== false }),
    });
    const started = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(started.error || "Couldn't read your website. Please try again.");
    // The voice server reads in the background; watch for the result (up to 5 minutes).
    const since = Date.now() - 5_000;
    let j: any = null;
    for (let i = 0; i < 100 && !j; i++) {
      await new Promise((r) => setTimeout(r, 3_000));
      const { data: w } = await supabase.from("business_websites")
        .select("status, error, extracted, url, pages_read, pdfs_read, updated_at")
        .eq("business_id", this.props.businessId).maybeSingle();
      if (!w || w.status === "reading" || new Date(w.updated_at).getTime() < since) continue;
      if (w.status === "failed") throw new Error(w.error || "Couldn't read your website. Please try again.");
      j = { url: w.url, pages: w.pages_read, pdfs: w.pdfs_read, extracted: w.extracted };
    }
    if (!j) throw new Error("Still reading after 5 minutes. Refresh the page in a little while to see it.");
    const { facts: _facts, ...extracted } = j.extracted ?? {};
    j.extracted = extracted;
    const { patch, counts, foldQs } = fillBlanks(this.state, ind, cats, j.extracted, j.url);
    const siteRead = { url: j.url, pages: j.pages, pdfs: j.pdfs, extracted: j.extracted, counts, foldQs, trade: ind.id, at: new Date().toISOString() };
    const next = { ...this.state, ...patch, web: this.state.web, scanned: true, siteRead, __reading: false };
    const { __saved, __dirty, __reading, __siteError, __clearAsk, ...save } = next;
    this.setState({ ...patch, scanned: true, siteRead, __reading: false, __saved: false });
    await this.props.onSave?.(save);
    this.setState({ __saved: true, __dirty: false });
  } catch (e) {
    this.setState({ __reading: false, __siteError: e instanceof Error ? e.message : "Couldn't read your website.", __saved: this.state.__saved });
  }
};

export function KnowledgeBasePage(props: {
  trade?: string;
  businessId?: string;
  plan?: PlanKey;
  business?: string;
  email?: string;
  preview?: boolean;
  saved?: Record<string, unknown>;
  onSave?: (data: Record<string, unknown>) => void | Promise<void>;
  homeHref?: string;
  homeLabel?: string;
}) {
  return <PricePageView {...props} Logic={LiveKb} />;
}

/* ---------------- Sign-up ---------------- */
export type SignupInput = {
  name: string;
  business: string;
  email: string;
  mobile: string;
  password: string;
  phone: string;
  website: string;
  trade: string;
  plan: PlanKey;
  trial: boolean;
  area: string;
};
class LiveSignup extends SignupLogic {
  constructor(props) {
    super(props);
    const sub = !!props.sub;
    this.state = {
      ...this.state,
      plan: props.plan === "starter" ? "Starter" : props.plan === "elite" ? "Elite" : "Pro",
      sub,
      trial: !sub,
      trade: TRADES.some((t) => t.id === props.trade) ? props.trade : this.state.trade,
      fName: "",
      fEmail: "",
      fMobile: "",
      fPw: "",
      fAgree: false,
      fPhone: "",
      fWeb: "",
      err1: "",
      err4: "",
      busy: false,
      needsConfirm: false,
    };
  }
  componentWillUnmount() {
    this.numberStop = true;
  }
  /** The number is bought or reused within a minute of sign-up: show it as soon as it's there. */
  async waitForNumber() {
    for (let i = 0; i < 60 && !this.numberStop; i++) {
      const { data: u } = await supabase.auth.getUser();
      if (u.user) {
        const { data: m } = await supabase.from("business_members").select("business_id").eq("user_id", u.user.id).limit(1).maybeSingle();
        if (m?.business_id) {
          const { data: n } = await supabase.from("phone_numbers").select("e164").eq("business_id", m.business_id).eq("active", true).maybeSingle();
          if (n?.e164) return this.setState({ realNumber: n.e164 });
        }
      }
      await new Promise((r) => setTimeout(r, 4000));
    }
    if (!this.numberStop) this.setState({ numberSlow: true });
  }
  renderVals() {
    const v = super.renderVals();
    const s = this.state;
    const field = (k) => (e) => this.setState({ [k]: e.target.value, err1: "" });
    const local = s.realNumber ? s.realNumber.replace(/^\+353/, "0") : "";
    const numberVals = s.realNumber
      ? {
          numberShow: local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : local,
          numberDial: local,
          numNote: "Your ANSR number is live. Ring it to hear how it answers.",
        }
      : s.needsConfirm
        ? { numberShow: "On its way", numberDial: "your ANSR number", numNote: "Confirm your email, and we'll email you your number within a few minutes." }
        : s.step === 5
          ? {
              numberShow: s.numberSlow ? "Nearly there" : "Getting your number…",
              numberDial: "your ANSR number",
              numNote: s.numberSlow ? "It's taking longer than usual. We'll email it to you the moment it's ready." : "This takes under a minute. We'll also email it to you.",
            }
          : {};
    return {
      ...v,
      ...numberVals,
      fName: s.fName,
      fEmail: s.fEmail,
      fMobile: s.fMobile,
      fPw: s.fPw,
      fAgree: s.fAgree,
      fPhone: s.fPhone,
      fWeb: s.fWeb,
      err1: s.err1,
      err4: s.err4,
      setName: field("fName"),
      setEmail: field("fEmail"),
      setMobile: field("fMobile"),
      setPw: field("fPw"),
      setPhone: field("fPhone"),
      setWeb: field("fWeb"),
      setAgree: (e) => this.setState({ fAgree: e.target.checked, err1: "" }),
      createAccount: () => {
        const email = s.fEmail.trim();
        let err = "";
        if (!s.fName.trim()) err = "Enter your name.";
        else if (!(s.biz || "").trim()) err = "Enter your business name.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err = "Enter a valid work email.";
        else if (s.fPw.length < 8) err = "Your password needs at least 8 characters.";
        else if (!/[a-z]/i.test(s.fPw) || !/[0-9]/.test(s.fPw)) err = "Your password needs letters and at least one number.";
        else if (!s.fAgree) err = "Tick the box to agree to the terms and privacy policy.";
        if (err) return this.setState({ err1: err });
        this.setState({ err1: "", step: 2 });
      },
      finish: async () => {
        if (s.busy) return;
        this.setState({ busy: true, err4: "" });
        const res = this.props.onCreate
          ? await this.props.onCreate({
              name: s.fName.trim(),
              business: (s.biz || "").trim(),
              email: s.fEmail.trim(),
              mobile: s.fMobile.trim(),
              password: s.fPw,
              phone: s.fPhone.trim(),
              website: s.fWeb.trim(),
              trade: s.trade,
              plan: s.plan === "Starter" ? "starter" : s.plan === "Elite" ? "elite" : "pro",
              trial: s.trial,
              area: s.area,
            })
          : { ok: true };
        if (!res.ok) return this.setState({ busy: false, err4: res.error || "Something went wrong. Try again." });
        this.setState({ busy: false, err4: "", step: 5, needsConfirm: !!res.needsConfirm });
        if (!res.needsConfirm) this.waitForNumber();
      },
      payLabel: s.busy ? "Creating your account…" : v.payLabel,
      // Card payments are not live yet: every new account starts on the free trial.
      paidLine: s.needsConfirm
        ? "Your free trial is ready. We've emailed you a link: confirm your email, then log in"
        : v.paidLine,
    };
  }
}
export function SignupPage(props: {
  plan?: PlanKey;
  sub?: boolean;
  trade?: string;
  onCreate?: (input: SignupInput) => Promise<{ ok: boolean; error?: string; needsConfirm?: boolean }>;
}) {
  return <SignupView {...props} Logic={LiveSignup} />;
}

/* ---------------- Admin ---------------- */
class LiveAdmin extends AdminLogic {
  renderVals() {
    const v = super.renderVals();
    return {
      ...v,
      canLogout: !!this.props.onLogout,
      logout: () => this.props.onLogout?.(),
    };
  }
}
export function AdminPage(props: { onLogout?: () => void }) {
  return <AdminView {...props} Logic={LiveAdmin} />;
}

/* ---------------- Homepage ---------------- */
export function HomePage() {
  return <MainView />;
}
