import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The PCEA Connect logo, "Word and Flame": the burning bush rising from the open
 * Bible, with the cross at its heart.
 *
 * - `tile` (default): the logo on its navy rounded square, the same as the
 *   installed app icon. Use it on light backgrounds, where the white Bible and
 *   cross need the navy behind them.
 * - `symbol`: the logo on a transparent background. Use it on navy or other dark
 *   backgrounds, including the faint watermarks on banners.
 *
 * Size it with a height class (for example `h-10 w-auto`); the width follows.
 */
export function PceaMark({
  variant = "tile",
  className,
  priority = false,
}: {
  variant?: "tile" | "symbol";
  className?: string;
  priority?: boolean;
}) {
  const tile = variant === "tile";
  return (
    <Image
      src={tile ? "/pcea-app-icon.png" : "/pcea-mark.png"}
      alt=""
      aria-hidden="true"
      width={tile ? 512 : 640}
      height={tile ? 512 : 604}
      priority={priority}
      className={cn("shrink-0 select-none", className)}
      draggable={false}
    />
  );
}
