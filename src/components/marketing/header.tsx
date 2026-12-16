import { Link, useRouterState } from "@tanstack/react-router";
import { useAppStore, useSessionUser } from "@/lib/store";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/language-switcher";

const NAV = [
  ["/#product", "Product"],
  ["/#how", "How it works"],
  ["/#pricing", "Pricing"],
  ["/industries", "Industries"],
  ["/contact", "Contact"],
] as const;

/** The same header as the homepage: logo, links, language, Log in, FREE TRIAL. */
export function MarketingHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const user = useSessionUser();
  const hydrated = useAppStore((s) => s.hydrated);
  const home = user?.role === "admin" ? "/admin" : "/app";

  return (
    <header className="border-b border-[#1F1F23] bg-[#0A0A0B] text-[#FAFAF9]">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-4 min-[400px]:px-5 sm:h-[76px] sm:gap-6 sm:px-8">
        <a href="/" className="flex shrink-0 items-center" aria-label="ANSR home">
          <img src="/brand/ansr-logo-white.png" alt="ANSR" className="h-6 w-auto min-[400px]:h-7 sm:h-[34px]" />
        </a>
        <nav className="hidden items-center gap-8 text-[15px] md:flex" aria-label="Main">
          {NAV.map(([to, label]) => (
            <a
              key={to}
              href={to}
              className={cn(
                "text-[#A1A1AA] no-underline transition-colors hover:text-[#FAFAF9]",
                to === "/industries" && pathname.startsWith("/industries") && "text-[#FAFAF9]",
              )}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-5">
          <LanguageSwitcher />
          {hydrated && user ? (
            <a href={home} className="text-[13px] font-semibold whitespace-nowrap text-[#FAFAF9] no-underline sm:text-[15px]">
              My dashboard
            </a>
          ) : (
            <Link to="/login" className="text-[13px] font-semibold whitespace-nowrap text-[#FAFAF9] no-underline sm:text-[15px]">
              Log in
            </Link>
          )}
          <Link
            to="/signup"
            className="inline-flex min-h-[34px] items-center rounded-full bg-[#D4FF3F] px-2.5 text-[12px] font-semibold whitespace-nowrap text-[#0A0A0B] no-underline hover:bg-[#E6FF85] min-[400px]:px-3 min-[400px]:text-[13px] sm:min-h-10 sm:px-[18px] sm:text-[14px]"
          >
            FREE TRIAL
          </Link>
        </div>
      </div>
    </header>
  );
}
