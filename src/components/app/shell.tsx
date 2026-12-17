import { useRealtimeMessages } from "@/lib/use-realtime-messages";
import { Navigate, Outlet, useRouterState } from "@tanstack/react-router";
import { TrialStrip } from "@/components/app/trial-banner";
import { AppHeader } from "@/components/app/app-header";
import { TrialLocked, useTrialOver } from "@/components/app/trial-lock";
import { useAppStore, useSessionUser } from "@/lib/store";
import { setStaffView, staffViewing } from "@/lib/ansr/supabase-account";

export function AppShell() {
  const user = useSessionUser();
  const hydrated = useAppStore((s) => s.hydrated);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Called once, before any early return, so the hook order never changes.
  useRealtimeMessages();
  const trialOver = useTrialOver(user);

  if (!hydrated) {
  return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-muted">
        Opening the desk…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" />;
  if (user.role === "admin") {
    // Staff opening a customer's dashboard: the account check is still swapping them over to the
    // customer's view. Wait for it rather than bouncing back to admin (which would end the view).
    if (staffViewing()) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#0A0A0B] text-sm text-[#A1A1AA]">
          Opening their dashboard…
        </div>
      );
    }
    return <Navigate to="/admin" />;
  }

  // Trial over: everything is locked until a paid plan is picked (staff can still look in).
  if (trialOver && !user.staffView) return <TrialLocked user={user} />;

  const paused = user.paused;
  // The dashboard and knowledge base bring their own page layout under the shared header.
  const fullPage = pathname === "/app" || pathname === "/app/" || pathname === "/app/setup";

  // Every page: the same dark dashboard frame and the same header and tabs.
  return (
    <div className="dark" style={{ background: "#0A0A0B", color: "#FAFAF9", minHeight: "100vh" }}>
      {user.staffView ? (
        <div style={{ background: "#D4FF3F", color: "#0A0A0B" }} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm font-semibold">
          <span>ANSR staff view: {user.company || "this business"} · you're seeing exactly what they see. Changes you make here may not save.</span>
          <button onClick={() => void setStaffView(null)} className="rounded-full bg-[#0A0A0B] px-3 py-1 text-[#FAFAF9]">Exit to admin</button>
        </div>
      ) : null}
      {user.plan === "trial" ? <TrialStrip trialEndsAt={user.trialEndsAt} /> : null}
      <AppHeader />
      {paused ? (
        <div style={{ maxWidth: 1400, margin: "16px auto 0", padding: "0 28px", boxSizing: "border-box" }}>
          <div className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm">ANSR is paused. Update billing to switch it back on.</div>
        </div>
      ) : null}
      {fullPage ? (
        <div id="content"><Outlet /></div>
      ) : (
        <main id="content" className="bg-background text-foreground" style={{ maxWidth: 1400, margin: "0 auto", padding: "28px 28px 64px", boxSizing: "border-box" }}>
          <div className="space-y-6">
            <Outlet />
          </div>
        </main>
      )}
    </div>
  );
}
