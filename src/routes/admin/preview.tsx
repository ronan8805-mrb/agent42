import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/views/pages";

// Every trade's dashboard on Starter and Pro, as customers see them.
export const Route = createFileRoute("/admin/preview")({
  component: () => <DashboardPage preview />,
});
