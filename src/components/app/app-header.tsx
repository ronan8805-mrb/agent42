// The one header every dashboard page uses: logo, business name and the section tabs,
// styled exactly like the designed dashboard (dark, lime underline on the current tab).
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { SetupBanner, UpdatesBell } from "@/components/app/updates-bell";
import { PhoneAlerts } from "@/components/phone-alerts";
import { useAppStore, useSessionUser } from "@/lib/store";
import { tradeOf } from "@/lib/ansr/account";
import { usePresence } from "@/lib/ansr/presence";
import { useSupportUnread } from "@/components/support/use-unread";

// What each trade calls its diary (same words as the dashboard design).
const DIARY: Record<string, string> = {
  takeaway: "Orders", resto: "Bookings", hotel: "Bookings", taxi: "Bookings", garage: "Jobs", lock: "Jobs", plumber: "Jobs",
  electric: "Jobs", clean: "Jobs", courier: "Collections", laundry: "Collections", tyres: "Jobs", property: "Viewings",
  homecare: "Visits", nursing: "Tours", cardealer: "Test drives", carhire: "Hires", removals: "Moves", skips: "Jobs", coach: "Trips", scaffold: "Hires", eventhire: "Hires", pest: "Jobs", boiler: "Jobs", solar: "Surveys", repair: "Jobs", carpet: "Jobs", chimney: "Jobs", security: "Jobs", landscaper: "Jobs", painter: "Jobs", roofer: "Jobs", builder: "Jobs", valeting: "Jobs", bikes: "Jobs", pub: "Bookings", holiday: "Bookings", tours: "Bookings", parking: "Bookings", kennels: "Bookings", venue: "Show-rounds", golf: "Tee times", florist: "Orders", caterer: "Orders", print: "Orders", agri: "Jobs", farmmach: "Jobs", it: "Jobs", propmgmt: "Jobs", petsitter: "Visits", photo: "Shoots", tutor: "Lessons", counsel: "Sessions", therapy: "Sessions",
};

type Tab = { label: string; to: string; search?: { view: "usage" | "stats" }; match: (path: string, view?: string) => boolean };

const CSS = `
.ahnav{display:flex;flex-wrap:wrap;gap:6px 22px;font-size:15px;align-items:center;max-width:100%}
.ahnav>*{white-space:nowrap}
.ahtab{background:none;border:none;padding:8px 0;color:#A1A1AA;font-size:15px;cursor:pointer;font-family:Inter,sans-serif;text-decoration:none;border-bottom:2px solid transparent}
.ahtab:hover{color:#FAFAF9}
.ahtab.ahon{color:#FAFAF9;font-weight:600;border-bottom-color:#D4FF3F}
.ahnew{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:#D4FF3F;color:#0A0A0B;font-size:10px;font-weight:800;letter-spacing:.04em;vertical-align:2px;animation:ahpulse 1.8s ease-in-out infinite}
.ahtab.ahhas{color:#D4FF3F;border-color:#D4FF3F}
.ahnav>.ahtab.ahhas:not(.ahon){border-color:#D4FF3F!important;color:#D4FF3F!important}
.ahtab.ahon .ahnew{background:#0A0A0B;color:#D4FF3F}
@keyframes ahpulse{0%,100%{box-shadow:0 0 0 0 rgba(212,255,63,.5)}50%{box-shadow:0 0 0 5px rgba(212,255,63,0)}}
@media (prefers-reduced-motion:reduce){.ahnew{animation:none}}
main#content{font-family:Inter,system-ui,sans-serif}
main#content h1{font-family:'Space Grotesk',Inter,sans-serif;font-size:40px;line-height:1.05;letter-spacing:-.03em;font-weight:600}
@media (max-width:760px){main#content h1{font-size:32px}}
@media (max-width:760px){.ahnav{gap:6px!important;width:100%}.ahnav>.ahtab{font-size:13px;padding:7px 12px;border:1px solid #2A2A2F;border-radius:999px;line-height:1.2;color:#C4C4CC}.ahnav>.ahtab.ahon{background:#D4FF3F;color:#0A0A0B;border-color:#D4FF3F}}
`;

export function AppHeader() {
  const user = useSessionUser();
  const logout = useAppStore((s) => s.logout);
  const navigate = useNavigate();
  const { pathname, view } = useRouterState({
    select: (s) => ({ pathname: s.location.pathname.replace(/\/$/, "") || "/", view: (s.location.search as { view?: string }).view }),
  });
  const real = !!user && user.source === "supabase" && !!user.businessId && !user.staffView;
  const unread = useSupportUnread(real ? user?.businessId : null);
  usePresence(real);
  if (!user) return null;
  const diary = DIARY[tradeOf(user)] ?? "Calendar";
  const home = (p: string) => p === "/app";
  const tabs: Tab[] = [
    { label: "Dashboard", to: "/app", match: (p, v) => home(p) && !v },
    { label: "Usage", to: "/app", search: { view: "usage" }, match: (p, v) => home(p) && v === "usage" },
    { label: "Statistics", to: "/app", search: { view: "stats" }, match: (p, v) => home(p) && v === "stats" },
    { label: "Calls", to: "/app/calls", match: (p) => p.startsWith("/app/calls") },
    { label: "Messages", to: "/app/messages", match: (p) => p.startsWith("/app/messages") },
    { label: diary, to: "/app/calendar", match: (p) => p.startsWith("/app/calendar") || p.startsWith("/app/bookings") },
    { label: "Reminders", to: "/app/reminders", match: (p) => p.startsWith("/app/reminders") },
    { label: "Payments", to: "/app/payments", match: (p) => p.startsWith("/app/payments") },
    { label: "Your number", to: "/app/numbers", match: (p) => p.startsWith("/app/numbers") },
    { label: "Billing", to: "/app/billing", match: (p) => p.startsWith("/app/billing") },
    { label: "Knowledge base", to: "/app/setup", match: (p) => p.startsWith("/app/setup") },
    { label: "Support", to: "/app/support", match: (p) => p.startsWith("/app/support") },
    { label: "Settings", to: "/app/settings", match: (p) => p.startsWith("/app/settings") },
  ];
  return (
    <header style={{ borderBottom: "1px solid #1F1F23", background: "#0A0A0B", color: "#FAFAF9", fontFamily: "Inter,system-ui,sans-serif" }}>
      <style>{CSS}</style>
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "12px 28px", boxSizing: "border-box", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "10px 16px", minHeight: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Link to="/app" aria-label="ANSR dashboard">
            <img src="/brand/ansr-logo-white.png" alt="ANSR" style={{ height: 30, width: "auto", display: "block" }} />
          </Link>
          <span style={{ color: "#3F3F46" }}>/</span>
          <span style={{ fontSize: 15, color: "#A1A1AA" }}>{user.company}</span>
          <UpdatesBell />
          {user.staffView ? null : (
            <PhoneAlerts compact onMessage="Phone alerts on. You'll get a buzz for every call, booking, message and voicemail, plus credit and account warnings." />
          )}
        </div>
        <nav className="ahnav" aria-label="Dashboard sections">
          {tabs.map((t) => {
            const on = t.match(pathname, view);
            return (
              <Link
                key={t.label}
                to={t.to}
                search={t.search ?? {}}
                // Our own matching decides the highlighted tab (Calendar also covers Bookings, and so on).
                activeOptions={{ exact: true, includeSearch: true }}
                className={`ahtab${on ? " ahon" : ""}${t.to === "/app/support" && unread ? " ahhas" : ""}`}
                aria-label={t.to === "/app/support" && unread ? `Support: ${unread} new repl${unread === 1 ? "y" : "ies"}` : undefined}
              >
                {t.label}
                {t.to === "/app/support" && unread ? <span className="ahnew">NEW{unread > 1 ? ` ${unread}` : ""}</span> : null}
              </Link>
            );
          })}
          <button
            type="button"
            className="ahtab"
            onClick={() => {
              void navigate({ to: "/" }).then(() => logout());
              toast.success("Signed out");
            }}
          >
            Log out
          </button>
        </nav>
      </div>
      <SetupBanner />
    </header>
  );
}
