import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  to = "/",
}: {
  className?: string;
  to?: "/app" | "/admin" | "/";
}) {
  return (
    <Link to={to} className={cn("inline-flex items-center", className)}>
      <img
        src="/ansr-logo.svg"
        alt="ANSR"
        className="h-7 w-auto"
      />
    </Link>
  );
}

// Keep Mark for any other uses, but header uses Logo only
export function Mark({ className, invert }: { className?: string; invert?: boolean }) {
  return (
    <span
      className={cn(
        "grid size-7 place-items-center rounded-md text-[11px] font-semibold tracking-tight",
        invert ? "bg-paper text-ink" : "bg-ink text-paper dark:bg-paper dark:text-ink",
        className,
      )}
    >
      A
    </span>
  );
}
