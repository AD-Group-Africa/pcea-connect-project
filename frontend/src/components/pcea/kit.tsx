import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks sample content. Deliberately visible - never disguised as verified data. */
export function DemoTag({ label = "Demonstration data", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold-soft px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-gold-ink",
        className
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

export function VerifiedTag({ label = "Verified by parish", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-success",
        className
      )}
    >
      <BadgeCheck className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

export function Pill({
  children,
  className,
  tone = "neutral",
}: {
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "royal" | "flame" | "gold" | "success";
}) {
  const tones = {
    neutral: "border-border bg-muted/60 text-muted-foreground",
    royal: "border-royal/20 bg-royal-soft text-royal",
    flame: "border-flame-red/20 bg-flame-red/8 text-flame-red",
    gold: "border-gold/40 bg-gold-soft text-gold-ink",
    success: "border-success/25 bg-success/10 text-success",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.7rem] font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex items-end justify-between gap-4", className)}>
      <div>
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h2 className="font-display text-xl font-semibold text-foreground sm:text-2xl">{title}</h2>
        {description ? (
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="shrink-0 text-sm font-medium text-royal underline-offset-4 hover:underline"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-border bg-card">
      <div className="pcea-container py-8 sm:py-10">
        <p className="eyebrow mb-2.5">{eyebrow}</p>
        <h1 className="font-display text-[1.9rem] font-semibold leading-[1.1] text-foreground sm:text-[2.5rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[0.95rem]">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-5">{children}</div> : null}
      </div>
    </div>
  );
}

/** Consistent empty state for lists whose real content is not yet connected. */
export function EmptyPanel({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: { label: string; href: string };
  icon?: ReactNode;
}) {
  return (
    <div className="surface flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon ? <div className="mb-3 text-royal/70">{icon}</div> : null}
      <p className="font-display text-lg font-semibold text-foreground">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action ? (
        <Link
          href={action.href}
          className="mt-4 text-sm font-medium text-royal underline-offset-4 hover:underline"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Small, honest status marker used for integrations that are prepared, not live. */
export function IntegrationState({
  status,
  children,
}: {
  status: "ready" | "prepared" | "unavailable";
  children: ReactNode;
}) {
  const map = {
    ready: { dot: "bg-success", text: "text-success", label: "Ready" },
    prepared: { dot: "bg-gold", text: "text-gold-ink", label: "Prepared" },
    unavailable: { dot: "bg-muted-foreground/50", text: "text-muted-foreground", label: "Unavailable" },
  } as const;
  const s = map[status];
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs font-medium", s.text)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden="true" />
      <span className="uppercase tracking-[0.08em]">{s.label}</span>
      <span className="font-normal normal-case tracking-normal text-muted-foreground">{children}</span>
    </span>
  );
}
