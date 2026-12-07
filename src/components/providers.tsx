import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { useAppStore } from "@/lib/store";

export function applyTheme(theme: "light" | "dark" | "system") {
  if (typeof document === "undefined") return;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem("agent42.theme");
  } catch {
    /* ignore */
  }
  const effective = stored === "light" || stored === "dark" ? stored : theme;
  // ANSR is dark by default everywhere; light only when chosen.
  const dark = effective !== "light";
  document.documentElement.classList.toggle("dark", dark);
}

export function AppProviders({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    void Promise.resolve(useAppStore.persist.rehydrate()).then(async () => {
      const s = useAppStore.getState();
      // Never let a slow or unreachable database hold the app on a loading screen.
      await Promise.race([
        Promise.resolve(s.loadRemote?.()).catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
      s.setHydrated();
      applyTheme(s.theme);
    });
  }, []);

  useEffect(() => {
    applyTheme(useAppStore.getState().theme);
  }, [pathname]);

  return (
    <>
      {children}
      <Toaster
        theme="system"
        position="bottom-right"
        toastOptions={{
          className:
            "!bg-card !text-card-fg !border-line !shadow-[var(--shadow-float)] !rounded-xl",
        }}
      />
    </>
  );
}
