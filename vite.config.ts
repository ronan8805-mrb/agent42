import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// `0.0.0.0:8080` is the live-preview contract — don't change host/port.
// The dev server starts once `src/router.tsx` and `src/routes/` exist — see
// AGENTS.md § "First scaffold".
export default defineConfig(({ command, isPreview }) => ({
  server: {
    host: "0.0.0.0",
    port: 8080,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 8081,
    strictPort: true,
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    ...(command === "build" || isPreview
      ? [
          nitro({
            preset: "vercel",
            // Security headers on every page (audit #14): no showing ANSR inside another
            // site (clickjacking), HTTPS only, no MIME sniffing, tidy referrers.
            routeRules: {
              "/**": {
                headers: {
                  "X-Frame-Options": "DENY",
                  "Content-Security-Policy": "frame-ancestors 'none'",
                  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
                  "X-Content-Type-Options": "nosniff",
                  "Referrer-Policy": "strict-origin-when-cross-origin",
                  "Permissions-Policy": "camera=(), geolocation=(), payment=(self)",
                },
              },
            },
          }),
        ]
      : []),
    viteReact(),
  ],
}));
