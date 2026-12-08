import { createFileRoute, redirect } from "@tanstack/react-router";

// The Journal had placeholder posts from the old site; hidden until there are real ones.
export const Route = createFileRoute("/blog/$slug")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
