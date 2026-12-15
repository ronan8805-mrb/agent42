// Support tickets between a business and the ANSR team, stored in Supabase.
// Row-level security decides who sees what: a business sees its own tickets,
// staff (admins) see all of them. Who wrote a message is set by the database.
import { supabase } from "@/lib/supabase";

export type SupportStatus = "open" | "pending" | "resolved";
export type SupportTicket = {
  id: string;
  business_id: string;
  subject: string;
  status: SupportStatus;
  created_at: string;
  updated_at: string;
  last_message: string | null;
  last_from_staff: boolean;
  /** When each side last opened the conversation, and last wrote in it. */
  customer_seen_at: string | null;
  staff_seen_at: string | null;
  last_staff_at: string | null;
  last_customer_at: string | null;
};
export type SupportMessage = {
  id: string;
  ticket_id: string;
  from_staff: boolean;
  body: string;
  created_at: string;
};

const TICKET_COLS =
  "id, business_id, subject, status, created_at, updated_at, last_message, last_from_staff, customer_seen_at, staff_seen_at, last_staff_at, last_customer_at";

export async function listTickets(businessId?: string): Promise<SupportTicket[]> {
  let q = supabase.from("support_tickets").select(TICKET_COLS).order("updated_at", { ascending: false }).limit(200);
  if (businessId) q = q.eq("business_id", businessId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as SupportTicket[];
}

export async function listMessages(ticketId: string): Promise<SupportMessage[]> {
  const { data, error } = await supabase
    .from("support_messages")
    .select("id, ticket_id, from_staff, body, created_at")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as SupportMessage[];
}

export async function openTicket(businessId: string, subject: string, body: string): Promise<string> {
  const { data, error } = await supabase.rpc("open_support_ticket", { p_business: businessId, p_subject: subject, p_body: body });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function sendMessage(ticketId: string, body: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  const { error } = await supabase.from("support_messages").insert({ ticket_id: ticketId, body, author_id: u.user?.id });
  if (error) throw new Error(error.message);
}

const after = (a: string | null, b: string | null) => !!a && (!b || new Date(a).getTime() > new Date(b).getTime());
/** ANSR replied and the business hasn't opened it since. */
export const unreadForCustomer = (t: SupportTicket) => after(t.last_staff_at, t.customer_seen_at);
/** The business wrote and no one at ANSR has opened it since. */
export const unreadForStaff = (t: SupportTicket) => after(t.last_customer_at, t.staff_seen_at);
/** Has the other side opened the conversation since this message? */
export const seenSince = (seenAt: string | null, msgAt: string) => !!seenAt && new Date(seenAt).getTime() >= new Date(msgAt).getTime() - 1000;

/** Marks the conversation read (by staff or by the business, whoever is signed in). */
export async function markSeen(ticketId: string): Promise<void> {
  await supabase.rpc("mark_support_seen", { p_ticket: ticketId });
}

export async function setTicketStatus(ticketId: string, status: SupportStatus): Promise<void> {
  const { error } = await supabase.rpc("set_support_ticket_status", { p_ticket: ticketId, p_status: status });
  if (error) throw new Error(error.message);
}

/** Calls `onChange` whenever a ticket or message changes. Returns a stop function. */
export function watchSupport(onChange: () => void): () => void {
  const channel = supabase
    .channel(`support-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, onChange)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_messages" }, onChange)
    .subscribe();
  // Fallback in case live updates are blocked on the network.
  const poll = setInterval(onChange, 30000);
  return () => {
    clearInterval(poll);
    void supabase.removeChannel(channel);
  };
}

export const STATUS_LABEL: Record<SupportStatus, string> = {
  open: "Waiting for ANSR",
  pending: "ANSR replied",
  resolved: "Solved",
};
