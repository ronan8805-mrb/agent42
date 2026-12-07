import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { AdminConsole } from "@/components/admin/console";

export const Route = createFileRoute("/admin/")({ component: AdminHome });

function AdminHome() {
  const logout = useAppStore((s) => s.logout);
  const navigate = useNavigate();
  return <AdminConsole onLogout={() => void navigate({ to: "/" }).then(() => logout())} />;
}
