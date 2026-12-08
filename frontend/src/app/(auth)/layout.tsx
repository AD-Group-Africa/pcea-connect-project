import Link from "next/link";
import { PceaMark } from "@/components/brand/pcea-mark";

const POINTS = [
  "One account for worship, giving, fellowship and your membership card.",
  "Verified church membership is confirmed by your parish - never self-issued.",
  "Shared identity with PCEA Works when it launches.",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[0.95fr_1.05fr]">
      {/* Brand panel */}
      {/* Stays the height of the window while the form scrolls, so the quote never drifts away from the logo. */}
      <aside className="royal-panel relative hidden flex-col justify-between overflow-hidden p-10 lg:sticky lg:top-0 lg:flex lg:h-dvh xl:p-14">
        <PceaMark variant="symbol" className="pointer-events-none absolute -bottom-12 -right-16 h-[22rem] w-auto opacity-[0.13]" />
        <Link href="/" className="relative flex items-center gap-3">
          <PceaMark variant="symbol" className="h-12 w-auto" priority />
          <span className="flex flex-col leading-none">
            <span className="font-display text-xl font-semibold text-white">PCEA</span>
            <span className="mt-1 text-[0.55rem] font-semibold uppercase tracking-[0.18em] text-white/60">
              Presbyterian Church of East Africa
            </span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <div className="gold-rule mb-6" />
          <p className="font-display text-[2.1rem] font-semibold leading-[1.12] text-white">
            “Unless the Lord builds the house, the builders labour in vain.”
          </p>
          <p className="mt-3 text-xs uppercase tracking-[0.16em] text-white/50">Psalm 127 : 1</p>

          <ul className="mt-9 space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex gap-2.5 text-sm leading-relaxed text-white/70">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#E8B71B]" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[0.65rem] uppercase tracking-[0.16em] text-white/35">
          Faith · Love · Hope
        </p>
      </aside>

      {/* Form panel */}
      <div className="flex flex-col bg-background">
        {/* Phones and tablets: the form starts near the top, so short forms leave no empty band above.
            Larger screens: centred beside the brand panel, with less padding on short laptop screens. */}
        <div className="flex flex-1 items-start justify-center px-5 py-6 sm:px-8 sm:py-12 lg:items-center lg:py-6 [@media(min-height:820px)]:lg:py-10">
          <div className="w-full max-w-md">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <PceaMark className="h-10 w-auto" priority />
              <div>
                <p className="font-display text-lg font-semibold leading-none text-foreground">PCEA</p>
                <p className="mt-1 text-[0.55rem] uppercase tracking-[0.16em] text-muted-foreground">
                  Digital Church
                </p>
              </div>
            </div>
            {children}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t border-border px-5 py-4 text-[0.7rem] text-muted-foreground">
          <span>© {new Date().getFullYear()} PCEA</span>
          <Link href="/privacy" className="hover:text-royal">Privacy</Link>
          <Link href="/terms" className="hover:text-royal">Terms</Link>
          <Link href="/child-privacy" className="hover:text-royal">Child privacy</Link>
          <Link href="/support" className="hover:text-royal">Support</Link>
        </footer>
      </div>
    </div>
  );
}
