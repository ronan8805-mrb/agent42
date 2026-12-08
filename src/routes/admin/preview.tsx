import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { DashboardPage } from "@/views/pages";

// Every trade's dashboard on Starter and Pro, as customers see them.
export const Route = createFileRoute("/admin/preview")({ component: Preview });

const PAGE_NAMES: Record<string, string> = {
  "/app/billing": "Billing and invoices",
  "/app/calls": "Calls",
  "/app/messages": "Messages",
  "/app/calendar": "Calendar and Connect your calendar",
  "/app/settings": "Settings",
  "/app/support": "Support",
  "/app/numbers": "Your number",
};

function Preview() {
  const navigate = useNavigate();
  // Admin accounts can't open customer pages (they'd be sent back to admin),
  // so links inside the preview explain that instead of bouncing.
  function onClickCapture(e: React.MouseEvent) {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href") ?? "";
    if (!href.startsWith("/app")) return;
    e.preventDefault();
    e.stopPropagation();
    if (href === "/app/setup") {
      void navigate({ to: "/admin/templates" });
      return;
    }
    const name = PAGE_NAMES[href.split("?")[0]] ?? "That page";
    toast.info(`${name} opens for a business when they're logged in. You're signed in as admin, so this preview stays on the dashboard.`);
  }
  return (
    <div onClickCapture={onClickCapture}>
      <DashboardPage preview />
    </div>
  );
}
