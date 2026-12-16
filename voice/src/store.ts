// Everything the voice server reads from and writes to Supabase, in one place.
// Uses the service role key, so this file must only ever run on the server.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Answering = "full" | "messages_only" | "off";
export type Plan = "trial" | "starter" | "pro" | "elite";

export type Business = {
  id: string;
  name: string;
  trade: string;
  plan: Plan;
  chosen_plan: "starter" | "pro" | "elite";
  status: string;
  website: string | null;
  business_phone: string | null;
  /** 'cartesia' speaks with a Cartesia voice (e.g. the Irish Siobhan); otherwise Grok's own voice. */
  voice_engine?: string | null;
  /** ANSR's own lines (the demo line): never billed. Only staff can set it. */
  internal?: boolean;
};

export type Context = {
  business: Business;
  kbData: Record<string, unknown> | null;
  pricesOn: boolean;
  calendar: string | null;
  googleConnected: boolean;
  payments: { charges_enabled: boolean; mode: "off" | "deposit" | "full"; deposit_cents: number } | null;
  /** Backup fact sheet from the business's website (empty if never read). */
  siteFacts?: string;
};

export type WebsiteRow = {
  business_id: string;
  url: string;
  weekly?: boolean;
  status: "ok" | "failed" | "reading";
  error?: string | null;
  facts?: string;
  extracted?: unknown;
  pages?: unknown;
  pages_read?: number;
  pdfs_read?: number;
  read_at?: string | null;
};

export type SetupCallRow = {
  name: string;
  phone: string;
  email?: string | null;
  business_name?: string | null;
  trade?: string | null;
  preferred?: string | null;
  source: "website" | "dashboard" | "demo line";
  staff_note?: string | null;
};

export type BookingRow = {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  service: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string;
};

export type DueReminder = {
  id: string;
  business_id: string;
  booking_id: string;
  customer_phone: string;
  attempts: number;
};

export interface Store {
  numberByE164(e164: string): Promise<{ id: string; business_id: string } | null>;
  businessNumber(businessId: string): Promise<{ id: string; e164: string } | null>;
  canAnswer(businessId: string): Promise<Answering>;
  /** Elite reminder calls: included reminder minutes left, or credit for at least 2 outbound minutes. */
  canCallOut(businessId: string): Promise<boolean>;
  context(businessId: string): Promise<Context | null>;
  createCall(row: Record<string, unknown>): Promise<string>;
  updateCall(id: string, patch: Record<string, unknown>): Promise<void>;
  /** Staff alerts queued by the database. */
  pendingNotifications(limit: number): Promise<import("./notify.ts").Notification[]>;
  /** Marks a notification sent (with the staff alert's words, shown in master control's bell) or failed. */
  markNotification(id: string, r: { sent: boolean; error?: string; staff?: { title: string; body: string; url: string } | null }): Promise<void>;
  businessBrief(businessId: string): Promise<import("./notify.ts").Brief | null>;
  /** ANSR staff's phones signed up for alerts. */
  staffContacts(): Promise<{ subs: { endpoint: string; p256dh: string; auth: string }[] }>;
  deletePushSubscription(endpoint: string): Promise<void>;
  /** Phones of the business's own people (owner and staff) that turned on alerts. */
  memberPushSubs(businessId: string): Promise<{ endpoint: string; p256dh: string; auth: string }[]>;
  /** Queues a staff alert (sent by the notify loop). */
  queueNotification(kind: string, businessId: string | null, details: Record<string, unknown>): Promise<void>;
  /** Marks the business's first answered call; true only the very first time (for the "here's what ANSR did" email). */
  claimFirstCall(businessId: string): Promise<{ plan: string; trialEndsAt: string | null } | null>;
  /** The phone-alert key pair, made and saved on first use (the private key lives only in Vault). */
  pushKeys(make: () => { publicKey: string; privateKey: string }): Promise<{ publicKey: string; privateKey: string } | null>;
  /** Where to email the business: the account owners' addresses. */
  ownerEmails(businessId: string): Promise<string[]>;
  /** The call a Twilio recording belongs to, with its business's retention period (null if none). */
  recordingCall(recordingSid: string): Promise<{ callId: string; startedAt: string; retentionDays: number } | null>;
  billCall(id: string): Promise<string | null>;
  bookingsBetween(businessId: string, from: Date, to: Date): Promise<BookingRow[]>;
  googleBusy(businessId: string, from: Date, to: Date): Promise<{ start: string; end: string }[]>;
  insertBooking(row: Record<string, unknown>): Promise<string>;
  upcomingBookingsFor(businessId: string, phone: string): Promise<BookingRow[]>;
  booking(id: string): Promise<(BookingRow & { business_id: string; details?: Record<string, unknown>; bookedOnCall?: { summary: string | null; details: Record<string, unknown> | null } }) | null>;
  updateBooking(id: string, patch: Record<string, unknown>): Promise<void>;
  createCallPayment(args: Record<string, unknown>): Promise<string>;
  claimDueReminders(limit: number): Promise<DueReminder[]>;
  updateReminder(id: string, patch: Record<string, unknown>): Promise<void>;
  /** Who is signed in with this Supabase session token, and whether they may edit this business. */
  canEditBusiness(token: string, businessId: string): Promise<boolean>;
  /** Whether this Supabase session token belongs to ANSR staff; their user id if so. */
  staffUser(token: string): Promise<string | null>;
  /** A website enquiry, and saving a staff reply to it (then marked answered). */
  enquiry(id: string): Promise<{ id: string; name: string; email: string; message: string } | null>;
  saveEnquiryReply(id: string, body: string, staffId: string): Promise<void>;
  /** A free setup call request (the demo line saves them here; staff answer them in master control). */
  insertSetupCall(row: SetupCallRow): Promise<void>;
  setupCall(id: string): Promise<(SetupCallRow & { id: string; status: string }) | null>;
  updateSetupCall(id: string, patch: Record<string, unknown>): Promise<void>;
  /** A call's business and recording link (for minting a short-lived playback link). */
  callRecording(callId: string): Promise<{ business_id: string; recording_url: string | null } | null>;
  website(businessId: string): Promise<WebsiteRow | null>;
  saveWebsite(row: WebsiteRow): Promise<void>;
  /** Websites due their weekly re-read (Pro, Elite and trial accounts with weekly on). */
  websitesDue(limit: number): Promise<{ business_id: string; url: string; trade: string; kb: Record<string, unknown> | null }[]>;
}

export function supabaseStore(url: string, serviceKey: string): Store {
  const db: SupabaseClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  const ok = <T>(r: { data: T; error: { message: string } | null }, what: string): T => {
    if (r.error) throw new Error(`${what}: ${r.error.message}`);
    return r.data;
  };

  return {
    async numberByE164(e164) {
      const r = await db.from("phone_numbers").select("id, business_id").eq("e164", e164).eq("active", true).maybeSingle();
      return ok(r, "phone number");
    },
    async businessNumber(businessId) {
      const r = await db.from("phone_numbers").select("id, e164").eq("business_id", businessId).eq("active", true)
        .order("created_at", { ascending: true }).limit(1).maybeSingle();
      return ok(r, "business number");
    },
    async canAnswer(businessId) {
      const r = await db.rpc("can_answer", { p_business: businessId });
      return (ok(r, "can_answer") as Answering | null) ?? "off";
    },
    async canCallOut(businessId) {
      const r = await db.rpc("can_call_out", { p_business: businessId });
      return (ok(r, "can_call_out") as boolean | null) === true;
    },
    async context(businessId) {
      const [b, kb, pay, cal, site] = await Promise.all([
        db.from("businesses").select("id, name, trade, plan, chosen_plan, status, website, business_phone, voice_engine, internal").eq("id", businessId).maybeSingle(),
        db.from("knowledge_bases").select("data, prices_on, calendar").eq("business_id", businessId).maybeSingle(),
        db.from("payment_settings").select("charges_enabled, mode, deposit_cents").eq("business_id", businessId).maybeSingle(),
        db.from("calendar_connections").select("provider").eq("business_id", businessId).maybeSingle(),
        db.from("business_websites").select("facts, status").eq("business_id", businessId).maybeSingle(),
      ]);
      const business = ok(b, "business") as Business | null;
      if (!business) return null;
      const k = ok(kb, "knowledge base") as { data: Record<string, unknown>; prices_on: boolean; calendar: string | null } | null;
      return {
        business,
        kbData: k?.data ?? null,
        pricesOn: k?.prices_on ?? true,
        calendar: k?.calendar ?? null,
        googleConnected: !!ok(cal, "calendar connection"),
        payments: (ok(pay, "payment settings") as Context["payments"]) ?? null,
        // A missing table or row must never stop a call: the site is only backup.
        siteFacts: site.error ? "" : String((site.data as { facts?: string } | null)?.facts ?? ""),
      };
    },
    async createCall(row) {
      const r = await db.from("calls").insert(row).select("id").single();
      return (ok(r, "create call") as { id: string }).id;
    },
    async pendingNotifications(limit) {
      const r = await db.from("admin_notifications").select("id, kind, business_id, details, created_at, attempts")
        .is("sent_at", null).lt("attempts", 5).order("created_at").limit(limit);
      return (ok(r, "notifications") ?? []) as import("./notify.ts").Notification[];
    },
    async markNotification(id, res) {
      if (res.sent) {
        const words = res.staff ? { title: res.staff.title.slice(0, 200), body: res.staff.body.slice(0, 500), url: res.staff.url } : {};
        await db.from("admin_notifications").update({ sent_at: new Date().toISOString(), error: null, ...words }).eq("id", id);
      } else {
        const cur = await db.from("admin_notifications").select("attempts").eq("id", id).maybeSingle();
        await db.from("admin_notifications").update({ attempts: ((cur.data as { attempts?: number } | null)?.attempts ?? 0) + 1, error: res.error?.slice(0, 300) ?? null }).eq("id", id);
      }
    },
    async businessBrief(businessId) {
      const [b, m, n] = await Promise.all([
        db.from("businesses").select("name, trade, plan").eq("id", businessId).maybeSingle(),
        db.from("business_members").select("user_id, role").eq("business_id", businessId),
        db.from("phone_numbers").select("e164").eq("business_id", businessId).eq("active", true).maybeSingle(),
      ]);
      const biz = ok(b, "business") as { name: string; trade: string; plan: string } | null;
      if (!biz) return null;
      const members = (ok(m, "members") as { user_id: string; role: string }[] | null) ?? [];
      const owner = members.find((x) => x.role === "owner") ?? members[0];
      type Prof = { full_name: string | null; email: string | null; mobile: string | null };
      const p: Prof | null = owner
        ? (ok(await db.from("profiles").select("full_name, email, mobile").eq("id", owner.user_id).maybeSingle(), "profile") as Prof | null)
        : null;
      return { name: biz.name, trade: biz.trade, plan: biz.plan, ownerName: p?.full_name ?? null, ownerEmail: p?.email ?? null, ownerMobile: p?.mobile ?? null, number: (n.data as { e164?: string } | null)?.e164 ?? null };
    },
    async staffContacts() {
      const a = await db.from("profiles").select("id").eq("role", "admin");
      const ids = ((ok(a, "staff") as { id: string }[] | null) ?? []).map((x) => x.id);
      if (!ids.length) return { subs: [] };
      const s = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", ids);
      return { subs: (ok(s, "push subscriptions") as { endpoint: string; p256dh: string; auth: string }[] | null) ?? [] };
    },
    async memberPushSubs(businessId) {
      const m = await db.from("business_members").select("user_id").eq("business_id", businessId);
      const ids = ((ok(m, "members") as { user_id: string }[] | null) ?? []).map((x) => x.user_id);
      if (!ids.length) return [];
      const s = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", ids);
      return (ok(s, "push subscriptions") as { endpoint: string; p256dh: string; auth: string }[] | null) ?? [];
    },
    async queueNotification(kind, businessId, details) {
      ok(await db.from("admin_notifications").insert({ kind, business_id: businessId, details }), "queue notification");
    },
    async claimFirstCall(businessId) {
      const r = await db.from("businesses").update({ first_call_at: new Date().toISOString() })
        .eq("id", businessId).is("first_call_at", null).select("plan, trial_ends_at").maybeSingle();
      const row = ok(r, "first call") as { plan: string; trial_ends_at: string | null } | null;
      return row ? { plan: row.plan, trialEndsAt: row.trial_ends_at } : null;
    },
    async deletePushSubscription(endpoint) {
      await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
    },
    async pushKeys(make) {
      const priv = (await db.rpc("push_vapid_private")).data as string | null;
      const pub = (await db.rpc("push_vapid_public")).data as string | null;
      if (priv && pub) return { publicKey: pub, privateKey: priv };
      const k = make();
      const saved = await db.rpc("push_keys_save", { p_public: k.publicKey, p_private: k.privateKey });
      if (saved.error) return null;
      // Another server may have saved first: read back what's stored.
      const p2 = (await db.rpc("push_vapid_private")).data as string | null;
      return p2 ? { publicKey: saved.data as string, privateKey: p2 } : null;
    },
    async ownerEmails(businessId) {
      const m = await db.from("business_members").select("user_id, role").eq("business_id", businessId);
      const ids = (ok(m, "members") as { user_id: string; role: string }[] | null ?? []).map((x) => x.user_id);
      if (!ids.length) return [];
      const p = await db.from("profiles").select("email").in("id", ids);
      return [...new Set((ok(p, "profiles") as { email: string | null }[] | null ?? []).map((x) => x.email?.trim()).filter((e): e is string => !!e && e.includes("@")))].slice(0, 5);
    },
    async recordingCall(recordingSid) {
      const r = await db.from("calls").select("id, started_at, businesses!inner(recording_retention_days)")
        .like("recording_url", `%/recordings/${recordingSid}.mp3%`).limit(1).maybeSingle();
      const row = ok(r, "recording call") as { id: string; started_at: string; businesses: { recording_retention_days: number } } | null;
      return row ? { callId: row.id, startedAt: row.started_at, retentionDays: row.businesses.recording_retention_days } : null;
    },
    async updateCall(id, patch) {
      ok(await db.from("calls").update(patch).eq("id", id), "update call");
    },
    async billCall(id) {
      const r = await db.rpc("bill_call", { p_call: id });
      return ok(r, "bill_call") as string | null;
    },
    async bookingsBetween(businessId, from, to) {
      const r = await db.from("bookings").select("id, customer_name, customer_phone, service, starts_at, ends_at, status")
        .eq("business_id", businessId).neq("status", "cancelled")
        .gte("starts_at", new Date(from.getTime() - 12 * 3600_000).toISOString()).lt("starts_at", to.toISOString())
        .order("starts_at");
      return ok(r, "bookings") as BookingRow[];
    },
    async googleBusy(businessId, from, to) {
      const res = await fetch(`${url}/functions/v1/google-calendar`, {
        method: "POST",
        // New sb_secret_ keys go in apikey (the gateway turns them into a server token);
        // x-ansr-server-key is what the calendar function checks.
        headers: {
          apikey: serviceKey,
          "x-ansr-server-key": serviceKey,
          ...(serviceKey.startsWith("eyJ") ? { Authorization: `Bearer ${serviceKey}` } : {}),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "busy", business_id: businessId, from: from.toISOString(), to: to.toISOString() }),
      });
      if (!res.ok) return [];
      const j = (await res.json()) as { busy?: { start: string; end: string }[] };
      return j.busy ?? [];
    },
    async insertBooking(row) {
      const r = await db.from("bookings").insert(row).select("id").single();
      return (ok(r, "create booking") as { id: string }).id;
    },
    async upcomingBookingsFor(businessId, phone) {
      const r = await db.from("bookings").select("id, customer_name, customer_phone, service, starts_at, ends_at, status")
        .eq("business_id", businessId).eq("customer_phone", phone).neq("status", "cancelled")
        .gte("starts_at", new Date().toISOString()).order("starts_at").limit(5);
      return ok(r, "caller bookings") as BookingRow[];
    },
    async booking(id) {
      const r = await db.from("bookings").select("id, business_id, customer_name, customer_phone, service, starts_at, ends_at, status, details, call_id").eq("id", id).maybeSingle();
      const b = ok(r, "booking") as (BookingRow & { business_id: string; details?: Record<string, unknown>; call_id?: string | null; bookedOnCall?: { summary: string | null; details: Record<string, unknown> | null } }) | null;
      if (b?.call_id) {
        // What was said on the call that made the booking, for the reminder call.
        const c = await db.from("calls").select("summary, details").eq("id", b.call_id).maybeSingle();
        if (!c.error && c.data) b.bookedOnCall = c.data as { summary: string | null; details: Record<string, unknown> | null };
      }
      return b;
    },
    async updateBooking(id, patch) {
      ok(await db.from("bookings").update(patch).eq("id", id), "update booking");
    },
    async createCallPayment(args) {
      const r = await db.rpc("create_call_payment", args);
      return ok(r, "create_call_payment") as string;
    },
    async claimDueReminders(limit) {
      // Pick due rows, then claim each one only if nobody else has (status still queued).
      const r = await db.from("reminder_calls").select("id, business_id, booking_id, customer_phone, attempts")
        .eq("status", "queued").lte("due_at", new Date().toISOString()).order("due_at").limit(limit);
      const due = ok(r, "due reminders") as DueReminder[];
      const claimed: DueReminder[] = [];
      for (const d of due) {
        const c = await db.from("reminder_calls")
          .update({ status: "calling", attempts: d.attempts + 1, updated_at: new Date().toISOString() })
          .eq("id", d.id).eq("status", "queued").select("id");
        if ((ok(c, "claim reminder") as unknown[]).length) claimed.push({ ...d, attempts: d.attempts + 1 });
      }
      return claimed;
    },
    async updateReminder(id, patch) {
      ok(await db.from("reminder_calls").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id), "update reminder");
    },
    async canEditBusiness(token, businessId) {
      if (!token || !/^[0-9a-f-]{36}$/i.test(businessId)) return false;
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user) return false;
      const uid = data.user.id;
      const [m, p] = await Promise.all([
        db.from("business_members").select("role").eq("business_id", businessId).eq("user_id", uid).maybeSingle(),
        db.from("profiles").select("role").eq("id", uid).maybeSingle(),
      ]);
      return !!m.data || (p.data as { role?: string } | null)?.role === "admin";
    },
    async staffUser(token) {
      if (!token) return null;
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user) return null;
      const p = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
      return (p.data as { role?: string } | null)?.role === "admin" ? data.user.id : null;
    },
    async enquiry(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const r = await db.from("contact_messages").select("id, name, email, message").eq("id", id).maybeSingle();
      return ok(r, "enquiry") as { id: string; name: string; email: string; message: string } | null;
    },
    async insertSetupCall(row) {
      ok(await db.from("setup_calls").insert(row), "setup call");
    },
    async setupCall(id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const r = await db.from("setup_calls").select("id, name, phone, email, business_name, trade, preferred, source, status").eq("id", id).maybeSingle();
      return ok(r, "setup call") as (SetupCallRow & { id: string; status: string }) | null;
    },
    async updateSetupCall(id, patch) {
      ok(await db.from("setup_calls").update(patch).eq("id", id), "update setup call");
    },
    async saveEnquiryReply(id, body, staffId) {
      ok(await db.from("contact_replies").insert({ message_id: id, body, sent_by: staffId }), "save enquiry reply");
      ok(await db.from("contact_messages").update({ handled: true }).eq("id", id), "mark enquiry answered");
    },
    async callRecording(callId) {
      if (!/^[0-9a-f-]{36}$/i.test(callId)) return null;
      const r = await db.from("calls").select("business_id, recording_url").eq("id", callId).maybeSingle();
      return ok(r, "call recording") as { business_id: string; recording_url: string | null } | null;
    },
    async website(businessId) {
      const r = await db.from("business_websites").select("*").eq("business_id", businessId).maybeSingle();
      return ok(r, "website") as WebsiteRow | null;
    },
    async saveWebsite(row) {
      ok(await db.from("business_websites").upsert({ ...row, updated_at: new Date().toISOString() }), "save website");
      if (row.status === "ok" && row.url) await db.from("businesses").update({ website: row.url }).eq("id", row.business_id);
    },
    async websitesDue(limit) {
      const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
      const r = await db.from("business_websites").select("business_id, url, businesses!inner(trade, plan)")
        .eq("weekly", true).lt("read_at", weekAgo).in("businesses.plan", ["pro", "elite", "trial"])
        .order("read_at").limit(limit);
      const rows = ok(r, "websites due") as unknown as { business_id: string; url: string; businesses: { trade: string } }[];
      const out = [];
      for (const w of rows) {
        const k = await db.from("knowledge_bases").select("data").eq("business_id", w.business_id).maybeSingle();
        out.push({ business_id: w.business_id, url: w.url, trade: w.businesses.trade, kb: (k.data as { data?: Record<string, unknown> } | null)?.data ?? null });
      }
      return out;
    },
  };
}
