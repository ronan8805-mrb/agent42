import { createFileRoute, redirect } from "@tanstack/react-router";

// "How it works" lives on the homepage.
export const Route = createFileRoute("/how-it-works")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "how" });
  },
});
