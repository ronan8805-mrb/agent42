import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/lib/store";
import type { PhoneNumber, Plan, User } from "@/lib/types";

/**
 * Real accounts live in Supabase (Auth + the tables in supabase/migrations).
 * This module signs people up, in and out, and copies their account into the
 * app store so every page can read it. The browser only keeps a cached copy
 * and the Supabase session; the database is the source of truth.
 */

export type SignupDetails = {
  name: string;
  business: string;
  email: string;
  mobile: string;
  password: string;
  phone: string;
  website: string;
  trade: string;
  plan: "starter" | "pro" | "elite";
  area: string;
};

export async function signUpWithSupabase(d: SignupDetails): Promise<{ ok: boolean; error?: string; needsConfirm?: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: d.email.trim(),
    password: d.password,
    options: {
      emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/login` : undefined,
      // The database turns these into the business, its knowledge base and credit account.
      data: {
        full_name: d.name,
        mobile: d.mobile,
        business_name: d.business,
        trade: d.trade,
        chosen_plan: d.plan,
        business_phone: d.phone,
        website: d.website,
        area_code: d.area,
      },
    },
  });
  if (error) return { ok: false, error: friendly(error.message) };
  // Supabase returns a user with no identities when the email is already registered.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { ok: false, error: "That email already has an account. Log in instead." };
  }
  if (!data.session) return { ok: true, needsConfirm: true };
  await loadSupabaseAccount();
  return { ok: true };
}

export async function signInWithSupabase(email: string, password: string): Promise<{ ok: boolean; error?: string; role?: "admin" | "customer" }> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: friendly(error.message) };
  const user = await loadSupabaseAccount();
  if (!user) return { ok: false, error: "We couldn't open your account. Try again." };
  return { ok: true, role: user.role };
}

export async function signOutOfSupabase() {
  await supabase.auth.signOut();
  clearSupabaseUsers();
}

export async function sendPasswordReset(email: string): Promise<string | null> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined,
  });
  return error ? friendly(error.message) : null;
}

function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "That email and password don't match an account.";
  if (/email not confirmed/i.test(msg)) return "Confirm your email first: we sent you a link when you signed up.";
  if (/already registered/i.test(msg)) return "That email already has an account. Log in instead.";
  return passwordProblem(msg);
}

/** Supabase's password rules (8+ characters, letters and a number, not in a known data breach), in plain words. */
export function passwordProblem(msg: string) {
  if (/weak|easy to guess|pwned|leaked/i.test(msg)) return "That password has shown up in a data breach elsewhere, so it isn't safe. Pick a different one.";
  if (/at least one character of each|should contain/i.test(msg)) return "Your password needs letters and at least one number.";
  if (/password/i.test(msg) && /at least/i.test(msg)) return "Your password needs at least 8 characters.";
  return msg;
}

function clearSupabaseUsers() {
  useAppStore.setState((s) => {
    const real = new Set(s.users.filter((u) => u.source === "supabase").map((u) => u.id));
    return {
      users: s.users.filter((u) => !real.has(u.id)),
      numbers: s.numbers.filter((n) => !real.has(n.clientId)),
      sessionUserId: s.sessionUserId && real.has(s.sessionUserId) ? null : s.sessionUserId,
    };
  });
}

/** Reads the signed-in account from Supabase into the app store. */
export async function loadSupabaseAccount(): Promise<User | null> {
  const { data: sess } = await supabase.auth.getSession();
  const session = sess.session;
  if (!session) {
    clearSupabaseUsers();
    return null;
  }
  const uid = session.user.id;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  const { data: memberships } = await supabase.from("business_members").select("business_id, role").eq("user_id", uid);
  // Staff opening a customer's dashboard from admin: load that business instead of their own.
  const viewAs = profile?.role === "admin" ? staffViewing() : null;
  const businessId = (viewAs ?? memberships?.[0]?.business_id) as string | undefined;

  let business: Record<string, any> | null = null;
  let kb: Record<string, any> | null = null;
  let credit: Record<string, any> | null = null;
  let numbers: Record<string, any>[] = [];
  if (businessId) {
    const [b, k, c, n] = await Promise.all([
      supabase.from("businesses").select("*").eq("id", businessId).maybeSingle(),
      supabase.from("knowledge_bases").select("*").eq("business_id", businessId).maybeSingle(),
      supabase.from("credit_accounts").select("*").eq("business_id", businessId).maybeSingle(),
      supabase.from("phone_numbers").select("*").eq("business_id", businessId),
    ]);
    business = b.data;
    kb = k.data;
    credit = c.data;
    numbers = n.data ?? [];
  }

  const user: User = {
    id: uid,
    name: profile?.full_name ?? session.user.user_metadata?.full_name ?? "",
    email: session.user.email ?? profile?.email ?? "",
    password: "",
    role: profile?.role === "admin" && !viewAs ? "admin" : "customer",
    staffView: !!viewAs,
    company: business?.name ?? session.user.user_metadata?.business_name ?? "",
    plan: ((business?.plan as Plan) ?? "trial") as Plan,
    trialEndsAt: business?.plan === "trial" ? business?.trial_ends_at ?? null : null,
    trialBlocked: business?.plan === "trial" && !!business?.trial_blocked,
    agentOn: business?.status !== "paused",
    paused: business?.status === "paused",
    numbers: numbers.map((x) => x.id),
    createdAt: profile?.created_at ?? new Date().toISOString(),
    country: "Ireland",
    industry: business?.trade ?? "",
    trade: business?.trade ?? undefined,
    chosenPlan: business?.chosen_plan === "starter" || business?.chosen_plan === "elite" ? business.chosen_plan : "pro",
    brandColor: "#0F766E",
    notifyEmail: true,
    notifySms: false,
    notifyWeekly: true,
    mobile: profile?.mobile ?? undefined,
    phone: business?.business_phone ?? undefined,
    website: business?.website ?? undefined,
    kb: kb?.data && Object.keys(kb.data).length ? kb.data : undefined,
    credit: credit
      ? {
          bal: credit.balance_cents / 100,
          auto: credit.auto_topup,
          pack: credit.topup_pack_cents / 100,
          limit: credit.monthly_limit_cents / 100,
        }
      : undefined,
    source: "supabase",
    businessId,
    retentionDays: business?.recording_retention_days ?? 90,
    shareForTraining: business?.share_for_training ?? true,
  };
  const phoneNumbers: PhoneNumber[] = numbers.map((x) => ({
    id: x.id,
    clientId: uid,
    e164: x.e164,
    label: x.label,
    country: "IE",
  }));

  useAppStore.setState((s) => ({
    users: [...s.users.filter((u) => u.id !== uid), user],
    numbers: [...s.numbers.filter((n) => n.clientId !== uid), ...phoneNumbers],
    sessionUserId: uid,
  }));
  if (user.role === "admin") await loadAllBusinessesForAdmin();
  return user;
}

const VIEW_KEY = "ansr.viewAs";
/** The business a staff member is looking at, if any. */
export function staffViewing(): string | null {
  try { return typeof window !== "undefined" ? window.localStorage.getItem(VIEW_KEY) : null; } catch { return null; }
}
/** Staff: open a customer's dashboard (logged), or pass null to go back to admin. */
export async function setStaffView(businessId: string | null) {
  try {
    if (businessId) window.localStorage.setItem(VIEW_KEY, businessId);
    else window.localStorage.removeItem(VIEW_KEY);
  } catch { /* storage blocked */ }
  if (businessId) await supabase.rpc("admin_view_account", { p_business: businessId });
  window.location.assign(businessId ? "/app" : "/admin");
}

/** Staff only: every business as a client row for the admin pages. */
async function loadAllBusinessesForAdmin() {
  const [{ data: businesses }, { data: members }, { data: profiles }] = await Promise.all([
    // ANSR's own lines (the demo line) aren't customers.
    supabase.from("businesses").select("*").eq("internal", false).order("created_at", { ascending: false }),
    supabase.from("business_members").select("business_id, user_id, role"),
    supabase.from("profiles").select("id, full_name, email, mobile"),
  ]);
  if (!businesses) return;
  const ownerOf = (bid: string) => {
    const m = members?.find((x) => x.business_id === bid && x.role === "owner");
    return profiles?.find((p) => p.id === m?.user_id);
  };
  const clients: User[] = businesses.map((b) => {
    const owner = ownerOf(b.id);
    return {
      id: b.id,
      name: owner?.full_name ?? "",
      email: owner?.email ?? "",
      password: "",
      role: "customer",
      company: b.name,
      plan: b.plan as Plan,
      trialEndsAt: b.plan === "trial" ? b.trial_ends_at : null,
      agentOn: b.status !== "paused",
      paused: b.status === "paused",
      numbers: [],
      createdAt: b.created_at,
      country: "Ireland",
      industry: b.trade,
      trade: b.trade,
      chosenPlan: b.chosen_plan,
      brandColor: "#0F766E",
      notifyEmail: true,
      notifySms: false,
      notifyWeekly: true,
      mobile: owner?.mobile ?? undefined,
      phone: b.business_phone ?? undefined,
      website: b.website ?? undefined,
      source: "supabase",
      businessId: b.id,
    };
  });
  const ids = new Set(clients.map((c) => c.id));
  useAppStore.setState((s) => ({ users: [...s.users.filter((u) => !ids.has(u.id)), ...clients] }));
}

let watching = false;
/** Keeps the app in step with the Supabase session (sign-in, sign-out, other tabs). */
export function watchSupabaseSession() {
  if (watching) return;
  watching = true;
  supabase.auth.onAuthStateChange((event) => {
    // Never call Supabase from inside this callback directly (it can deadlock).
    setTimeout(() => {
      if (event === "SIGNED_OUT") clearSupabaseUsers();
      else if (event === "PASSWORD_RECOVERY") {
        // The /reset-password page asks for the new password.
        if (window.location.pathname !== "/reset-password") window.location.assign("/reset-password");
      }
      else if (event === "SIGNED_IN" || event === "USER_UPDATED") void loadSupabaseAccount();
    }, 0);
  });
}
