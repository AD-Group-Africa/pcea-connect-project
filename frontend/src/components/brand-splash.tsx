import { PceaLogoMark } from "@/components/pcea-logo";
import { cn } from "@/lib/utils";

/**
 * Branded loading/splash state - the finalized app icon with a gentle pulse,
 * used as the route-level loading treatment so every async navigation shows
 * PCEA identity instead of a blank screen or a generic spinner.
 *
 * Respects prefers-reduced-motion: the pulse animation is disabled there.
 */
export function BrandSplash({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "flex min-h-[60vh] w-full flex-col items-center justify-center gap-4",
        className
      )}
    >
      <span className="motion-safe:animate-pulse">
        <PceaLogoMark size={56} priority />
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}
