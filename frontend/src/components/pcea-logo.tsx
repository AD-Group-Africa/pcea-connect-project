import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The PCEA Connect app mark - the "Word and Flame" symbol (the burning bush
 * rising from the open Bible, with the cross at its heart) on navy, served from
 * /public and reused at app-icon, splash, error and loading-screen sizes.
 */
export function PceaLogoMark({
  size = 28,
  className,
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/pcea-app-icon.png"
      alt=""
      width={size}
      height={size}
      priority={priority}
      sizes={`${size}px`}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    />
  );
}

/** Logo + wordmark lock-up used in headers, landing and auth screens. */
export function PceaLogoLockup({
  className,
  markSize = 28,
}: {
  className?: string;
  markSize?: number;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <PceaLogoMark size={markSize} />
      <span className="text-lg font-bold leading-none tracking-tight text-foreground">
        PCEA <span className="text-accent">Church App</span>
      </span>
    </span>
  );
}
