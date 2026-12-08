import { createFileRoute, redirect } from "@tanstack/react-router";

// Old admin page from the previous site. Everything it did now lives in master control.
export const Route = createFileRoute("/admin/clients/$id")({
  beforeLoad: () => {
    throw redirect({ to: "/admin" });
  },
});
