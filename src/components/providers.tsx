import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { useAppStore } from "@/lib/store";
import { loadSupabaseAccount, watchSupabaseSession } from "@/lib/ansr/supabase-account";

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
      // Real accounts come from Supabase. Never wait more than a few seconds.
      await Promise.race([
        loadSupabaseAccount().catch(() => null),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
      watchSupabaseSession();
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
