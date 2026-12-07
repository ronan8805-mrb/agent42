import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { AdminPage } from "@/views/pages";

// The admin design with sample data (customers, Stripe billing, top-ups).
export const Route = createFileRoute("/admin/design")({ component: AdminDesign });

function AdminDesign() {
  const logout = useAppStore((s) => s.logout);
  const navigate = useNavigate();
  return <AdminPage onLogout={() => void navigate({ to: "/" }).then(() => logout())} />;
}
