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
      <img
        src={invert ? "/logo-white.png" : "/logo.png"}
        alt="ANSR"
        className="h-7 w-auto"
      />
    </Link>
  );
}

/** @deprecated Use Logo. Kept so older imports don't break. */
export function Mark({ className, invert }: { className?: string; invert?: boolean }) {
  return <Logo className={className} invert={invert} />;
}
