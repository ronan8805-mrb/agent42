/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
// Live-app wrappers around the generated design views. Each wrapper extends the
// generated logic so customers only see their own trade and plan, and wires
// actions (sign-up, save, log out) to the app store.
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

export type PlanKey = "starter" | "pro";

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
      view: props.view || this.state.view,
    };
  }
  renderVals() {
    // Save prepaid credit changes (top-ups, auto top-up settings) to the account.
    const set = this.setState.bind(this);
    this.setState = (patch) => {
      set(patch);
      if (this.props.onCreditChange && CREDIT_KEYS.some((k) => k in patch)) {
        const next = { ...this.state, ...patch };
        this.props.onCreditChange({ bal: next.bal, auto: next.auto, pack: next.pack, limit: next.limit });
      }
    };
    const v = super.renderVals();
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
  credit?: { bal: number; auto: boolean; pack: number; limit: number };
  onCreditChange?: (c: { bal: number; auto: boolean; pack: number; limit: number }) => void;
  onTopUp?: (amount: number) => void;
  onLogout?: () => void;
}) {
  return <DashboardView {...props} Logic={LiveDashboard} />;
}

/* ---------------- Knowledge base ---------------- */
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
    const { __saved, __dirty, ...data } = this.state;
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
      gAccount: this.props.email || v.gAccount,
      homeHref: this.props.homeHref || "/app",
      homeLabel: this.props.homeLabel || "Dashboard",
    };
  }
}
export function KnowledgeBasePage(props: {
  trade?: string;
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
      plan: props.plan === "starter" ? "Starter" : "Pro",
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
  renderVals() {
    const v = super.renderVals();
    const s = this.state;
    const field = (k) => (e) => this.setState({ [k]: e.target.value, err1: "" });
    return {
      ...v,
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
              plan: s.plan === "Starter" ? "starter" : "pro",
              trial: s.trial,
              area: s.area,
            })
          : { ok: true };
        if (!res.ok) return this.setState({ busy: false, err4: res.error || "Something went wrong. Try again." });
        this.setState({ busy: false, err4: "", step: 5, needsConfirm: !!res.needsConfirm });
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
