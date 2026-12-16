import TRADES_FULL from "./trades.json";
import DASH from "./dashboard.json";

/** Public trade pages (/industries/…) built from the same templates customers get. */
type Raw = {
  id: string;
  g: string;
  l: string;
  n?: string;
  d: [string, string][];
  c: [string, string[]][];
  q: [string, string][];
  r: [string, string, string[]?][];
};
const RAW = TRADES_FULL as unknown as Raw[];
const INS = DASH as unknown as { id: string; ins: { top: [string, number][]; tips: [string, string][] } }[];

const ACT: Record<string, string> = {
  book: "Book it in",
  put: "Urgent alert to your dashboard",
  msg: "Message to your dashboard",
  quote: "Take details for a quote",
  block: "Politely decline",
  emerg: "Tell them to ring 112",
  order: "Take the order",
};

const IMAGE: Record<string, string> = {
  salon: "salon", barber: "salon", beauty: "salon", massage: "alcove", groomer: "salon", gym: "alcove",
  garage: "trades", tyres: "trades", cvrt: "warehouse", plumber: "trades", electric: "trades", lock: "trades",
  taxi: "city-dusk", driving: "city-dusk", steel: "warehouse", carpenter: "trades",
  dental: "clinic", gp: "clinic", physio: "clinic", vet: "clinic",
  resto: "restaurant", takeaway: "restaurant", hotel: "hotel",
  solicitor: "office", accountant: "office", property: "property", clean: "alcove", laundry: "alcove", courier: "warehouse",
  optician: "clinic", chiro: "clinic", podiatry: "clinic", counsel: "office", aesthetics: "salon", pharmacy: "clinic", homecare: "clinic", nursing: "clinic", hearing: "clinic", therapy: "clinic", clinic: "clinic", tattoo: "salon", lashes: "salon", pest: "trades", boiler: "trades", solar: "trades", repair: "trades", carpet: "alcove", chimney: "trades", security: "trades", landscaper: "trades", painter: "trades", roofer: "trades", builder: "trades", scaffold: "warehouse", architect: "office", cardealer: "city-dusk", valeting: "city-dusk", carhire: "city-dusk", removals: "warehouse", skips: "warehouse", coach: "city-dusk", bikes: "city-dusk", parking: "city-dusk", kennels: "salon", petsitter: "salon", venue: "hotel", golf: "hotel", florist: "alcove", pub: "restaurant", caterer: "restaurant", holiday: "hotel", tours: "city-dusk", photo: "alcove", eventhire: "warehouse", recruit: "office", broker: "office", finance: "office", it: "office", storage: "warehouse", funeral: "office", creche: "alcove", tutor: "alcove", print: "warehouse", propmgmt: "property", agri: "warehouse", farmmach: "warehouse",
};

// Who calls each trade, in the words the trade uses (default: customers).
const CALLERS: Record<string, string> = {
  salon: "clients", barber: "clients", beauty: "clients", massage: "clients", gym: "members", tattoo: "clients", lashes: "clients",
  dental: "patients", gp: "patients", physio: "patients", optician: "patients", chiro: "patients", podiatry: "patients",
  counsel: "clients", aesthetics: "clients", pharmacy: "customers", homecare: "families", nursing: "families", hearing: "patients",
  therapy: "parents", clinic: "patients", vet: "pet owners", groomer: "dog owners", kennels: "pet owners", petsitter: "pet owners",
  resto: "diners", hotel: "guests", holiday: "guests", venue: "couples and event planners", golf: "members and visitors",
  solicitor: "clients", accountant: "clients", architect: "clients", recruit: "employers and candidates", broker: "clients",
  finance: "clients", it: "clients", funeral: "families", creche: "parents", tutor: "parents and students", propmgmt: "tenants and landlords",
  property: "buyers, sellers and tenants", steel: "contractors and clients", agri: "farmers", farmmach: "farmers", driving: "learners",
  cvrt: "hauliers", coach: "groups", photo: "couples and clients",
};
// Labels that already name a place ("Dental clinic") read better without "business".
const PLACE = /\b(clinic|practice|school|shop|centre|agency|home|club|venue|salon|restaurant|takeaway|pub|pharmacy|dealership|hotel|kennels|parking)\b/i;
// Trades whose own word for the business isn't "<label> business".
const PLACE_NAME: Record<string, string> = {
  vet: "your vet practice", solicitor: "your law firm", accountant: "your accountancy practice", architect: "your practice",
  counsel: "your practice", physio: "your clinic", chiro: "your clinic", podiatry: "your clinic", optician: "your practice",
  dental: "your dental practice", tutor: "your school", homecare: "your care service", funeral: "your funeral home",
  creche: "your crèche", broker: "your brokerage", finance: "your advice practice", recruit: "your agency",
  therapy: "your practice", hearing: "your hearing clinic", it: "your IT business", groomer: "your grooming salon",
};
// Vets sit with the other animal businesses rather than with human health.
const GROUP: Record<string, string> = { vet: "Pets" };

export type TradePage = {
  id: string;
  label: string;
  group: string;
  image: string;
  safety?: string;
  questions: string[];
  prices: { title: string; items: string[] }[];
  rules: { label: string; action: string }[];
  details: string[];
  topCalls: string[];
  tip?: string;
  /** "pet owners", "patients", "customers"... */
  callers: string;
  /** "your vet business", "your dental clinic" */
  place: string;
};

export const TRADE_PAGES: TradePage[] = RAW.filter((t) => t.id !== "other").map((t) => {
  const ins = INS.find((x) => x.id === t.id)?.ins;
  return {
    id: t.id,
    label: t.l,
    group: GROUP[t.id] ?? t.g,
    image: `/images/${IMAGE[t.id] ?? "handset"}.jpg`,
    safety: t.n,
    questions: t.q.map((x) => x[0]),
    prices: t.c.map(([title, items]) => ({ title, items })),
    rules: t.r.map(([label, def]) => ({ label, action: ACT[def] ?? def })),
    details: t.d.map((x) => x[0]),
    topCalls: (ins?.top ?? []).map((x) => x[0]),
    tip: ins?.tips?.[0]?.[1],
    callers: CALLERS[t.id] ?? "customers",
    place: PLACE_NAME[t.id] ?? (() => {
      const lower = t.l.replace(/\b\w+\b/g, (w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase()));
      return PLACE.test(t.l) ? `your ${lower}` : `your ${lower} business`;
    })(),
  };
});

export const TRADE_GROUPS = [...new Set(TRADE_PAGES.map((t) => t.group))].map((name) => ({
  name,
  trades: TRADE_PAGES.filter((t) => t.group === name),
}));
