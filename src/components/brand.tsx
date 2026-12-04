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
        src="/logo.png"
        alt="ANSR"
        className={cn("h-7 w-auto", invert && "invert")}
      />
    </Link>
  );
}

export function Mark({ className, invert }: { className?: string; invert?: boolean }) {
  return <Logo className={className} invert={invert} />;
}
