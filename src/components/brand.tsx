import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  to = "/",
  invert,
}: {
  className?: string;
  to?: "/app" | "/admin" | "/";
  invert?: boolean;
}) {
  return (
    <Link to={to} className={cn("inline-flex items-center", className)}>
      {invert ? (
        <img src="/brand/ansr-logo-white.png" alt="ANSR" className="h-8 w-auto" />
      ) : (
        <>
          <img src="/brand/ansr-logo-dark.png" alt="ANSR" className="h-7 w-auto dark:hidden" />
          <img src="/brand/ansr-logo-white.png" alt="ANSR" className="hidden h-7 w-auto dark:block" />
        </>
      )}
    </Link>
  );
}

export function Mark({ className, invert }: { className?: string; invert?: boolean }) {
  return <Logo className={className} invert={invert} />;
}
