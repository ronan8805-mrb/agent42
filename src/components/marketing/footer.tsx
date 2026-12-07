const COLS = [
  {
    title: "Product",
    links: [
      ["/#how", "How it works"],
      ["/#pricing", "Pricing"],
      ["/industries", "Industries"],
      ["/signup", "Free trial"],
    ],
  },
  {
    title: "Company",
    links: [
      ["/about", "About"],
      ["/blog", "Journal"],
      ["/contact", "Contact"],
      ["/login", "Log in"],
    ],
  },
  {
    title: "Legal",
    links: [
      ["/legal/privacy", "Privacy"],
      ["/legal/terms", "Terms"],
    ],
  },
] as const;

export function MarketingFooter() {
  return (
    <footer className="border-t border-[#1F1F23] bg-[#0A0A0B] text-[#FAFAF9]">
      <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-8 px-5 py-12 sm:grid-cols-4 sm:px-8">
        <div className="col-span-2 sm:col-span-1">
          <img src="/brand/ansr-logo-white.png" alt="ANSR" className="h-[26px] w-auto" />
          <p className="mt-3 max-w-xs text-sm text-[#8B8B93]">The AI receptionist for every call.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="text-xs font-semibold tracking-[0.1em] text-[#D4FF3F] uppercase">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([to, label]) => (
                <li key={label}>
                  <a href={to} className="text-[#A1A1AA] no-underline hover:text-[#FAFAF9]">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1200px] items-center justify-between border-t border-[#1F1F23] px-5 py-5 text-xs text-[#6B6B73] sm:px-8">
        <span>© {new Date().getFullYear()} ANSR</span>
        <span>ansrmycall.com</span>
      </div>
    </footer>
  );
}
