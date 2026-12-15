import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { AppProviders } from "@/components/providers";
import { SiteLanguage } from "@/components/language-switcher";
import { HelpWidget } from "@/components/help-widget";
import { AppErrorComponent } from "@/lib/error-component";
import { NotFoundPage } from "@/components/not-found";
import appCss from "../styles.css?url";

const APP_NAME = "ANSR";
const DESCRIPTION =
  "ANSR is the receptionist that never sleeps. Answers calls, books appointments, and briefs you — 24/7.";
const THEME_BOOT = `(function(){try{var t=localStorage.getItem("agent42.theme");if(t==="light"){document.documentElement.classList.remove("dark")}else{document.documentElement.classList.add("dark")}}catch(e){}})();`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      {
        name: "description",
        content: DESCRIPTION,
      },
      { name: "theme-color", content: "#0A0A0B" },
      { name: "apple-mobile-web-app-title", content: APP_NAME },
      { name: "apple-mobile-web-app-status-bar-style", content: "black" },
      { name: "application-name", content: APP_NAME },
      { property: "og:site_name", content: APP_NAME },
      { property: "og:title", content: "ANSR, the AI receptionist that never misses a call" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: "https://www.ansrmycall.com/og.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://www.ansrmycall.com/og.jpg" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/icons/icon-192.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  errorComponent: AppErrorComponent,
  notFoundComponent: NotFoundPage,
  component: RootDocument,
});

function RootDocument() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="antialiased">
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <AppProviders>
          <Outlet />
          <SiteLanguage />
          <HelpWidget />
        </AppProviders>
        <Scripts />
      </body>
    </html>
  );
}
