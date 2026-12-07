import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The official PCEA crest.
 *
 * Vector redraw of the Presbyterian Church of East Africa emblem supplied as
 * the brand reference: the flame of the Holy Spirit, the white-rimmed shield
 * bearing the cross and dove, the PCEA lettering, and the FAITH · LOVE · HOPE
 * plinth with the open Bible.
 *
 * Rendered as inline SVG so it stays crisp from a 20px favicon to a large
 * presentation hero. The artwork is decorative by default; pass a `title`
 * when the crest is the only label for a region.
 */
export function PceaCrest({
  className,
  title,
}: {
  className?: string;
  title?: string;
  priority?: boolean;
}) {
  // Each copy of the crest gets its own gradient ids. With shared ids, a second crest
  // on the page borrows the first one's colours, and renders blank when that first
  // copy is hidden (as the brand panel is on phones).
  const uid = useId().replace(/:/g, "");
  const ref = (name: string) => `${name}-${uid}`;
  return (
    <svg
      viewBox="0 0 220 252"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={cn("shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={ref("pcea-flame")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E23A2E" />
          <stop offset="45%" stopColor="#D0202A" />
          <stop offset="100%" stopColor="#A8141F" />
        </linearGradient>
        <linearGradient id={ref("pcea-shield")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#243BA0" />
          <stop offset="55%" stopColor="#1B2E8C" />
          <stop offset="100%" stopColor="#14236E" />
        </linearGradient>
        <linearGradient id={ref("pcea-gold-grad")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5D45A" />
          <stop offset="100%" stopColor="#E8B71B" />
        </linearGradient>
        <path id={ref("pcea-arc")} d="M 68 118 A 42 50 0 0 1 152 118" fill="none" />
      </defs>

      {/* Flame of the Holy Spirit */}
      <path
        d="M110 2
           C122 24 142 32 138 54
           C154 46 168 58 158 74
           C180 72 190 92 172 104
           C185 122 180 142 168 152
           C174 170 164 186 152 192
           C149 201 143 207 135 211
           L85 211
           C77 207 71 201 68 192
           C56 186 46 170 52 152
           C40 142 35 122 48 104
           C30 92 40 72 62 74
           C52 58 66 46 82 54
           C78 32 98 24 110 2 Z"
        fill={`url(#${ref("pcea-flame")})`}
      />
      {/* Inner flame core */}
      <path
        d="M110 14
           C122 38 134 54 124 72
           C117 63 108 61 104 50
           C108 38 110 27 110 14 Z"
        fill={`url(#${ref("pcea-gold-grad")})`}
      />

      {/* Gold flame tips at the foot of the shield */}
      <path d="M61 187 l15 -10 -4 16 -10 4 z" fill={`url(#${ref("pcea-gold-grad")})`} />
      <path d="M159 187 l-15 -10 4 16 10 4 z" fill={`url(#${ref("pcea-gold-grad")})`} />

      {/* Shield rim */}
      <path
        d="M110 52
           C132 52 154 60 166 64
           L166 118
           C166 160 140 190 110 206
           C80 190 54 160 54 118
           L54 64
           C66 60 88 52 110 52 Z"
        fill="#FFFFFF"
      />

      {/* Shield field */}
      <path
        d="M110 68
           C129 68 145 73 152 76
           L152 118
           C152 152 132 179 110 194
           C88 179 68 152 68 118
           L68 76
           C75 73 91 68 110 68 Z"
        fill={`url(#${ref("pcea-shield")})`}
      />

      {/* Crest lettering around the shield */}
      <text
        fill="#1B2E8C"
        fontSize="5.7"
        fontWeight="700"
        letterSpacing="0.2"
        fontFamily="Georgia, 'Times New Roman', serif"
      >
        <textPath href={`#${ref("pcea-arc")}`} startOffset="3%">
          PRESBYTERIAN CHURCH OF EAST AFRICA
        </textPath>
      </text>

      {/* Dove */}
      <path
        d="M110 76
           c2.7 0 4.7 1.3 5.4 3.4
           l8.1 2.2 -7.3 1.6
           c0.2 2.5 -1.7 4.6 -4.7 4.6
           c-2.7 0 -5 -1.4 -6.2 -3.5
           l-8.9 2.7 6.5 -4.3
           c-0.6 -4.2 1.9 -6.7 7.1 -6.7 z"
        fill="#FFFFFF"
      />

      {/* Cross */}
      <rect x="104.4" y="96" width="11.2" height="70" rx="1.4" fill="#FFFFFF" />
      <rect x="87" y="117" width="46" height="11.2" rx="1.4" fill="#FFFFFF" />

      {/* PCEA lettering */}
      <text
        x="110"
        y="184"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.4"
        fontWeight="700"
        letterSpacing="1.6"
        fontFamily="Georgia, 'Times New Roman', serif"
      >
        PCEA
      </text>

      {/* Plinth */}
      <path d="M34 201 L186 201 L181 211 L39 211 Z" fill="#15264D" />
      <path d="M39 211 L181 211 L170 249 L50 249 Z" fill="#0B1733" />
      <path
        d="M39 211 L181 211 L170 249 L50 249 Z"
        fill="none"
        stroke="#E8B71B"
        strokeOpacity="0.55"
        strokeWidth="1"
      />

      {/* Open Bible */}
      <g>
        <path
          d="M110 202.5 c-4.7 -3.3 -10 -4 -14.6 -3 l0 8.8 c4.6 -1 9.9 -0.3 14.6 3 z"
          fill="#FFFFFF"
        />
        <path
          d="M110 202.5 c4.7 -3.3 10 -4 14.6 -3 l0 8.8 c-4.6 -1 -9.9 -0.3 -14.6 3 z"
          fill="#F1ECE0"
        />
        <path d="M110 202.5 l0 8.8" stroke="#0B1733" strokeWidth="0.7" />
      </g>

      {/* FAITH · LOVE · HOPE */}
      <text
        x="110"
        y="232"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="6.6"
        fontWeight="700"
        letterSpacing="1.5"
        fontFamily="Georgia, 'Times New Roman', serif"
      >
        LOVE
      </text>
      <text
        x="57"
        y="225"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="5.2"
        fontWeight="700"
        letterSpacing="0.7"
        fontFamily="Georgia, 'Times New Roman', serif"
      >
        FAITH
      </text>
      <text
        x="163"
        y="225"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="5.2"
        fontWeight="700"
        letterSpacing="0.7"
        fontFamily="Georgia, 'Times New Roman', serif"
      >
        HOPE
      </text>
    </svg>
  );
}

/** Crest + wordmark lock-up for headers, auth screens and footers. */
export function PceaWordmark({
  className,
  crestClassName = "h-9 w-auto",
  tone = "dark",
  showTagline = false,
}: {
  className?: string;
  crestClassName?: string;
  tone?: "dark" | "light";
  showTagline?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <PceaCrest className={crestClassName} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[1.35rem] font-semibold tracking-tight",
            tone === "light" ? "text-white" : "text-foreground"
          )}
        >
          PCEA
        </span>
        <span
          className={cn(
            "mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.19em]",
            tone === "light" ? "text-white/65" : "text-muted-foreground"
          )}
        >
          {showTagline ? "Presbyterian Church of East Africa" : "Digital Church"}
        </span>
      </span>
    </span>
  );
}
