import Link from "next/link";
import { PceaLogoMark } from "@/components/pcea-logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-4 text-center">
      <PceaLogoMark size={64} priority />
      <div>
        <h1 className="text-xl font-bold text-foreground">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The page you are looking for doesn&apos;t exist or has moved.
        </p>
      </div>
      <Link
        href="/dashboard"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Back to church home
      </Link>
    </div>
  );
}
