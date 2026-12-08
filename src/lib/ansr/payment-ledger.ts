// Elite card payments: the billing trail, shared by the business Payments tab and admin.
// Every payment has its own reference, the money split and an append-only event log.
import { download, toCsv } from "@/lib/ansr/kb-export";

export type LedgerPayment = {
  id: string;
  business_id: string;
  reference: string | null;
  caller_name: string | null;
  caller_phone: string | null;
  caller_email: string | null;
  receipt_url: string | null;
  receipt_number: string | null;
  receipt_sent_at: string | null;
  description: string;
  kind: string;
  amount_cents: number;
  fee_cents: number;
  fee_held_cents: number;
  fee_returned_cents: number;
  card_fee_cents: number | null;
  card_fee_exact: boolean | null;
  platform_fee_cents: number | null;
  phone_fee_cents: number | null;
  ansr_margin_cents: number | null;
  net_cents: number | null;
  refunded_cents: number;
  status: string;
  card_brand: string | null;
  card_last4: string | null;
  card_country: string | null;
  failure_reason: string | null;
  stripe_payment_intent: string | null;
  stripe_charge: string | null;
  stripe_transfer: string | null;
  stripe_application_fee: string | null;
  dispute_status: string | null;
  disputed_cents: number;
  booking_id: string | null;
  call_id: string | null;
  created_at: string;
  paid_at: string | null;
};

export type LedgerEvent = {
  id: number;
  payment_id: string;
  reference: string | null;
  event: string;
  amount_cents: number | null;
  stripe_object: string | null;
  actor: string;
  detail: Record<string, any>;
  created_at: string;
};

export const LEDGER_COLUMNS =
  "id, business_id, reference, caller_name, caller_phone, caller_email, receipt_url, receipt_number, receipt_sent_at, description, kind, amount_cents, fee_cents, fee_held_cents, fee_returned_cents, card_fee_cents, card_fee_exact, platform_fee_cents, phone_fee_cents, ansr_margin_cents, net_cents, refunded_cents, status, card_brand, card_last4, card_country, failure_reason, stripe_payment_intent, stripe_charge, stripe_transfer, stripe_application_fee, dispute_status, disputed_cents, booking_id, call_id, created_at, paid_at";

export const PAID = new Set(["paid", "partly_refunded", "refunded"]);
export const isPaid = (p: LedgerPayment) => PAID.has(p.status);

export const eur = (c: number | null | undefined) =>
  c == null ? "—" : (c < 0 ? "−€" : "€") + (Math.abs(c) / 100).toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const plain = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));
export const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** What ANSR's own fee is, apart from the card fee (what the business sees). */
export const ansrFee = (p: LedgerPayment) => (p.card_fee_cents == null ? null : p.fee_cents - p.card_fee_cents);
/** What the business ends up with after fees and refunds. */
export const keeps = (p: LedgerPayment) => (isPaid(p) ? p.amount_cents - p.fee_cents - p.refunded_cents : 0);

export function actorLabel(a: string) {
  if (a === "system") return "ANSR";
  if (a === "stripe") return "Stripe";
  const m = a.match(/\(([^)]+)\)/);
  return m ? m[1] : a.startsWith("user:") ? "Team member" : a;
}

/**
 * Plain-English line for one event. `staff` shows internal detail (status changes,
 * Stripe object IDs); businesses never see phone-network or internal wording.
 */
export function eventLine(e: LedgerEvent, staff = false): string | null {
  const d = e.detail ?? {};
  switch (e.event) {
    case "created":
      return `Payment of ${eur(e.amount_cents)} started on the call${d.description ? ` (${d.description})` : ""}`;
    case "card_requested":
      return `Caller asked to type their card${d.attempt > 1 ? ` (try ${d.attempt})` : ""}`;
    case "card_failed":
      return `Card details not completed${d.reason ? `: ${d.reason}` : ""}`;
    case "declined":
      return `Card declined${d.decline_code ? ` (${d.decline_code})` : d.reason ? `: ${d.reason}` : ""}`;
    case "charged":
      return `Charged ${eur(e.amount_cents)}${d.card_brand ? ` on ${String(d.card_brand).toUpperCase()}` : ""}${d.card_last4 ? ` ending ${d.card_last4}` : ""}`;
    case "fee_held":
      return `Fees held: ${eur(e.amount_cents)}`;
    case "fee_returned":
      return `Unused fees returned: ${eur(e.amount_cents)}`;
    case "fee_return_failed":
      return staff ? `Fee give-back failed${d.error ? `: ${d.error}` : ""}` : null;
    case "refunded":
      if (e.amount_cents == null) return staff ? `Stripe confirmed refunds total` : null;
      return `Refunded ${eur(e.amount_cents)} to the caller`;
    case "refund_failed":
      return `Refund failed${d.error ? `: ${d.error}` : d.reason ? `: ${d.reason}` : ""}`;
    case "dispute":
      return `Card dispute: ${String(d.status ?? "").replace(/_/g, " ")}${d.reason ? ` (${String(d.reason).replace(/_/g, " ")})` : ""}${e.amount_cents ? ` · ${eur(e.amount_cents)}` : ""}`;
    case "receipt_sent":
      return `Receipt emailed to ${d.email ?? "the caller"}`;
    case "receipt_failed":
      return `Receipt couldn't be sent${d.email ? ` to ${d.email}` : ""}`;
    case "note":
      return d.text ? String(d.text) : staff ? "note" : null;
    case "status_changed":
      return staff ? `Status ${d.from} → ${d.to}` : null;
    default:
      return staff ? e.event : null;
  }
}

// Spreadsheet-safe text: a cell starting with = + - @ could run as a formula in Excel.
const safe = (v: string | null | undefined) => {
  const s = v ?? "";
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};

/** Monthly statement for a business (their own figures only). */
export function businessStatementCsv(rows: LedgerPayment[]) {
  const head = [
    "Reference", "Date", "Status", "Caller", "Caller phone", "Caller email", "Receipt number", "Description", "Type", "Card", "Amount (EUR)",
    "Card fee (EUR)", "ANSR fee (EUR)", "Total fees (EUR)", "Refunded (EUR)", "You receive (EUR)", "Dispute", "Stripe payment ID",
  ];
  const body = rows.map((p) => [
    p.reference, (p.paid_at ?? p.created_at).replace("T", " ").slice(0, 19), p.status, safe(p.caller_name), safe(p.caller_phone),
    safe(p.caller_email), p.receipt_number ?? "",
    safe(p.description), p.kind, p.card_last4 ? `${(p.card_brand ?? "card").toUpperCase()} ••${p.card_last4}` : "",
    plain(p.amount_cents), isPaid(p) ? plain(p.card_fee_cents) : "", isPaid(p) ? plain(ansrFee(p)) : "", isPaid(p) ? plain(p.fee_cents) : "",
    plain(p.refunded_cents), isPaid(p) ? plain(keeps(p)) : "0.00", p.dispute_status ?? "", p.stripe_payment_intent ?? "",
  ]);
  const paid = rows.filter(isPaid);
  const sum = (f: (p: LedgerPayment) => number | null) => plain(paid.reduce((n, p) => n + (f(p) ?? 0), 0));
  body.push([]);
  body.push(["TOTAL", "", `${paid.length} paid`, "", "", "", "", "", "", "", sum((p) => p.amount_cents), sum((p) => p.card_fee_cents), sum(ansrFee), sum((p) => p.fee_cents), sum((p) => p.refunded_cents), sum(keeps), "", ""]);
  return toCsv([head, ...body]);
}

/** Full ledger for ANSR staff, including the cost split and margin. */
export function adminLedgerCsv(rows: LedgerPayment[], nameOf: (bid: string) => string) {
  const head = [
    "Reference", "Created", "Paid", "Business", "Business ID", "Status", "Caller", "Caller phone", "Caller email", "Receipt number", "Receipt sent", "Description", "Type",
    "Card", "Card country", "Amount", "Fee held", "Fee returned", "ANSR fee kept", "Card fee", "Card fee exact", "Stripe platform fee",
    "Phone fee", "ANSR margin", "Business net", "Refunded", "Business keeps", "Dispute", "Disputed", "Stripe payment", "Stripe charge",
    "Stripe transfer", "Stripe application fee", "Booking ID", "Call ID", "Failure reason",
  ];
  const body = rows.map((p) => [
    p.reference, p.created_at, p.paid_at ?? "", safe(nameOf(p.business_id)), p.business_id, p.status, safe(p.caller_name), safe(p.caller_phone),
    safe(p.caller_email), p.receipt_number ?? "", p.receipt_sent_at ?? "",
    safe(p.description), p.kind, p.card_last4 ? `${(p.card_brand ?? "card").toUpperCase()} ••${p.card_last4}` : "", p.card_country ?? "",
    plain(p.amount_cents), plain(p.fee_held_cents), plain(p.fee_returned_cents), plain(p.fee_cents), plain(p.card_fee_cents),
    p.card_fee_exact == null ? "" : p.card_fee_exact ? "yes" : "estimate", plain(p.platform_fee_cents), plain(p.phone_fee_cents),
    plain(p.ansr_margin_cents), plain(p.net_cents), plain(p.refunded_cents), isPaid(p) ? plain(keeps(p)) : "", p.dispute_status ?? "",
    plain(p.disputed_cents), p.stripe_payment_intent ?? "", p.stripe_charge ?? "", p.stripe_transfer ?? "", p.stripe_application_fee ?? "",
    p.booking_id ?? "", p.call_id ?? "", safe(p.failure_reason),
  ]);
  return toCsv([head, ...body]);
}

export function eventsCsv(events: LedgerEvent[], staff: boolean) {
  const head = ["Reference", "Time", "Event", "What happened", "Amount (EUR)", "By", ...(staff ? ["Stripe object", "Detail"] : [])];
  const body = events
    .map((e) => ({ e, line: eventLine(e, staff) }))
    .filter((x) => x.line)
    .map(({ e, line }) => [
      e.reference, e.created_at, e.event, safe(line), plain(e.amount_cents), safe(actorLabel(e.actor)),
      ...(staff ? [e.stripe_object ?? "", safe(JSON.stringify(e.detail ?? {}))] : []),
    ]);
  return toCsv([head, ...body]);
}

export const saveCsv = (name: string, csv: string) => download(name, "﻿" + csv, "text/csv;charset=utf-8");

/** First and last moment of a month like "2026-12" (local time). */
export function monthRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return { from: new Date(y, m - 1, 1).toISOString(), to: new Date(y, m, 1).toISOString() };
}
export const thisMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export function lastMonths(n: number) {
  const out: [string, string][] = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push([`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`, x.toLocaleString("en-IE", { month: "long", year: "numeric" })]);
  }
  return out;
}
