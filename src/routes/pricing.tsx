import { createFileRoute, redirect } from "@tanstack/react-router";

// Pricing lives on the homepage.
export const Route = createFileRoute("/pricing")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "pricing" });
  },
});
