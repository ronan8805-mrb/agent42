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
        src={invert ? "/logo-white-transparent.png" : "/logo.png"}
        alt="ANSR"
        className={cn("w-auto", invert ? "h-9" : "h-7")}
      />
    </Link>
  );
}

export function Mark({ className, invert }: { className?: string; invert?: boolean }) {
  return <Logo className={className} invert={invert} />;
}
