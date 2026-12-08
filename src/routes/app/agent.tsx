import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Agent page. ANSR is set up through the knowledge base.
export const Route = createFileRoute("/app/agent")({
  beforeLoad: () => {
    throw redirect({ to: "/app/setup" });
  },
});
