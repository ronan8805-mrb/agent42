import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeBasePage } from "@/views/pages";

// All 26 trade knowledge bases, with the trade and plan switches shown.
export const Route = createFileRoute("/admin/templates")({
  component: () => <KnowledgeBasePage preview homeHref="/admin" homeLabel="Admin" />,
});
