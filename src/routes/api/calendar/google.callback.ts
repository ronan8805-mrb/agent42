import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/calendar/google/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const code = new URL(request.url).searchParams.get("code");
        if (!code) return new Response("Missing code", { status: 400 });
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret) {
          return new Response("Google credentials not set", { status: 500 });
        }
        const res = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: "https://ansrmycall.com/api/calendar/google/callback",
            grant_type: "authorization_code",
          }),
        });
        const data = await res.json();
        if (!res.ok) return new Response(JSON.stringify(data), { status: 400 });
        return new Response(
          `<html><body><p>Google Calendar connected. You can close this tab.</p><script>setTimeout(()=>location.href="/app/settings",1500)</script></body></html>`,
          { headers: { "Content-Type": "text/html" } },
        );
      },
    },
  },
});
