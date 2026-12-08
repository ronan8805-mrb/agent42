import { createFileRoute, redirect } from "@tanstack/react-router";

// Old admin page. Support tickets now live in master control → Support.
export const Route = createFileRoute("/admin/tickets")({
  beforeLoad: () => {
    throw redirect({ to: "/admin" });
  },
});
