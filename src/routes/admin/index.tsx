import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAppStore } from "@/lib/store";
import { AdminPage } from "@/views/pages";

export const Route = createFileRoute("/admin/")({ component: AdminHome });

function AdminHome() {
  const logout = useAppStore((s) => s.logout);
  const navigate = useNavigate();
  return (
    <AdminPage
      onLogout={() => {
        void navigate({ to: "/" }).then(() => logout());
      }}
    />
  );
}
