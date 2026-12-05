import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/calendar/google")({
  server: {
    handlers: {
      GET: async () => {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
          return new Response("Set GOOGLE_CLIENT_ID in environment", { status: 500 });
        }
        const redirect = "https://ansrmycall.com/api/calendar/google/callback";
        const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
        url.searchParams.set("client_id", clientId);
        url.searchParams.set("redirect_uri", redirect);
        url.searchParams.set("response_type", "code");
        url.searchParams.set("scope", "https://www.googleapis.com/auth/calendar");
        url.searchParams.set("access_type", "offline");
        url.searchParams.set("prompt", "consent");
        return Response.redirect(url.toString(), 302);
      },
    },
  },
});
