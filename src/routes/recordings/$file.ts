import { createFileRoute } from "@tanstack/react-router";

// Call recordings, served from ansrmycall.com. The voice server keeps them (signed links that last an hour);
// this passes the signed link through and streams the audio back.
const VOICE_URL = (process.env.VOICE_URL || "https://agent42-production.up.railway.app").replace(/\/+$/, "");

export const Route = createFileRoute("/recordings/$file")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const file = String(params.file ?? "");
        const q = new URL(request.url).searchParams;
        const t = q.get("t") ?? "";
        const e = q.get("e") ?? "";
        if (!/^RE[0-9a-f]{32}\.mp3$/i.test(file) || !/^[A-Za-z0-9_-]{10,200}$/.test(t) || !/^\d{9,11}$/.test(e)) {
          return new Response("Not found", { status: 404 });
        }
        let r: Response;
        try {
          r = await fetch(`${VOICE_URL}/recordings/${file}?e=${e}&t=${encodeURIComponent(t)}`, { signal: AbortSignal.timeout(20_000) });
        } catch {
          return new Response("Recording not available right now", { status: 502 });
        }
        if (!r.ok || !r.body) return new Response("Not found", { status: 404 });
        return new Response(r.body, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600", "Content-Disposition": `inline; filename="${file}"` },
        });
      },
    },
  },
});
