import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The app name as text: "PCEA" in the display serif, then a small gold people
 * icon and "Connect". Sits beside <PceaMark />. `connectClassName` lets a
 * narrow header hide the "Connect" part on the smallest phones.
 */
export function PceaWordmark({
  className,
  nameClassName,
  connectClassName,
}: {
  className?: string;
  nameClassName?: string;
  connectClassName?: string;
}) {
  return (
    <span className={cn("flex items-center gap-2 leading-none", className)}>
      <span className={cn("font-display font-semibold tracking-tight text-foreground", nameClassName)}>PCEA</span>
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[0.8rem] font-semibold tracking-[0.01em] text-muted-foreground",
          connectClassName,
        )}
      >
        <Users aria-hidden="true" className="size-3.5 shrink-0 text-accent" strokeWidth={2.2} />
        Connect
      </span>
    </span>
  );
}
