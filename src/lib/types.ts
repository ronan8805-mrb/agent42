export type Role = "customer" | "admin";
export type Plan = "trial" | "starter" | "pro" | "elite" | "enterprise";
export type CallOutcome = "booked" | "message" | "transferred" | "missed";
export type InvoiceStatus = "paid" | "open" | "failed";
export type BookingStatus = "confirmed" | "pending" | "cancelled";
export type TicketStatus = "open" | "pending" | "resolved";
export type AgentStatus = "live" | "paused" | "setup";

export type User = {
  /** ANSR staff looking at a customer's account (admin → Open dashboard). */
  staffView?: boolean;
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  company: string;
  plan: Plan;
  trialEndsAt: string | null;
  /** Repeat sign-up: the free trial was ended straight away (staff can give one). */
  trialBlocked?: boolean;
  agentOn: boolean;
  numbers: string[];
  createdAt: string;
  country: string;
  industry: string;
  brandColor: string;
  notifyEmail: boolean;
  notifySms: boolean;
  notifyWeekly: boolean;
  paused?: boolean;
  notes?: string;
  brief?: string;
  website?: string;
  hours?: string;
  /** ANSR trade template id (see src/lib/ansr/trade-list.ts). */
  trade?: string;
  /** Knowledge base answers saved from /app/setup. */
  kb?: Record<string, unknown>;
  mobile?: string;
  phone?: string;
  /** Plan picked at sign-up; used while on the free trial. */
  chosenPlan?: "starter" | "pro" | "elite";
  /** Prepaid credit for minutes beyond the plan's included minutes. */
  credit?: CreditSettings;
  /** "supabase" for real accounts; demo accounts live only in this browser. */
  source?: "supabase" | "demo";
  /** The Supabase business this account belongs to. */
  businessId?: string;
  /** Days call recordings and raw transcripts are kept (30–365). */
  retentionDays?: number;
  /** Whether anonymised copies of calls may be used to improve ANSR. */
  shareForTraining?: boolean;
};

export type CreditSettings = {
  /** Balance in euro, incl. VAT. */
  bal: number;
  auto: boolean;
  /** Auto top-up amount in euro. */
  pack: number;
  /** Most auto top-up per month in euro; 0 means no limit. */
  limit: number;
};

export type Agent = {
  id: string;
  clientId: string;
  name: string;
  voice: string;
  accent: string;
  status: AgentStatus;
  greeting: string;
  knowledgeSummary: string;
  hours: string;
  language: string;
};

export type PhoneNumber = {
  id: string;
  clientId: string;
  e164: string;
  label: string;
  country: string;
};

export type Call = {
  id: string;
  clientId: string;
  from: string;
  to: string;
  startedAt: string;
  durationSec: number;
  outcome: CallOutcome;
  transcript: string;
  recordingUrl: string;
  sentiment: "positive" | "neutral" | "negative";
  callerName: string;
  summary: string;
  tools: string[];
};

export type Booking = {
  id: string;
  clientId: string;
  customerName: string;
  phone: string;
  service: string;
  startsAt: string;
  status: BookingStatus;
};

export type CalendarMode = "ansr" | "google" | null;

export type AvailabilityRule = {
  id: string;
  clientId: string;
  dayOfWeek: number; // 0=Sun .. 6=Sat
  startTime: string; // "09:00"
  endTime: string;   // "17:00"
  enabled: boolean;
};

export type Invoice = {
  id: string;
  clientId: string;
  period: string;
  serviceFee: number;
  minutes: number;
  minuteRate: number;
  extras: number;
  total: number;
  status: InvoiceStatus;
  issuedAt: string;
};

export type Message = {
  id: string;
  ticketId: string;
  from: "customer" | "admin";
  body: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  clientId: string;
  subject: string;
  body: string;
  status: TicketStatus;
  createdAt: string;
  from?: "customer" | "admin";
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: string;
  message: string;
  createdAt: string;
};

export type CartItem = {
  id: string;
  sku: "plan-pro" | "voice-clone" | "integrations";
  name: string;
  price: number;
  kind: "monthly" | "one-time";
};

export type Receipt = {
  id: string;
  items: CartItem[];
  cardLast4: string;
  total: number;
  createdAt: string;
};

export type CatalogSku = {
  sku: CartItem["sku"];
  name: string;
  price: number;
  kind: CartItem["kind"];
  description: string;
};
