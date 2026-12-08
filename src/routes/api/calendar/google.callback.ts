import { createFileRoute } from "@tanstack/react-router";

// Google sends people back here after they tap "Allow" (Google only approves
// apps that return to the owner's own website). We pass Google's reply straight
// on to the google-calendar function, which saves the connection.
const FUNCTION_URL = "https://cmqkbhmlwpewdnvaatqz.supabase.co/functions/v1/google-calendar";

export const Route = createFileRoute("/api/calendar/google/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const search = new URL(request.url).search;
        return new Response(null, { status: 302, headers: { Location: FUNCTION_URL + search } });
      },
    },
  },
});
