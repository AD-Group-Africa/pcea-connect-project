/**
 * PCEA Connect brand palette — sampled directly from the finalized app icon
 * (the single source of truth for brand color relationships).
 *
 * The finalized icon contains:
 *   - deep icon blue background  (#011958 / #02286C)
 *   - bright arch/primary blue   (#045DCA)
 *   - white artwork (cross, arch, waves, dots)
 *   - RED flame                  (#E92127 — the intentional warm accent)
 *   - gold flame core            (#FEC305 / #FBBF1A)
 *
 * There is deliberately NO green in the finalized identity.
 * Red and gold are flame accents: used intentionally and sparingly,
 * never as large surfaces.
 */
export const PCEA_BRAND = {
  /** Deep icon blue — icon background, hero/dark surfaces */
  navy: "#011958",
  navyDark: "#01133F",
  /** Bright PCEA blue — the arch/primary identity blue */
  blue: "#045DCA",
  blueLight: "#3B82F6",
  /** Flame red — intentional accent for the flame, alerts, brand highlights */
  red: "#E92127",
  /** Flame gold core — sparing warm accent (badges, highlights) */
  gold: "#FBBF1A",
  goldSoft: "#FEC305",
  /** Pure white artwork */
  white: "#FFFFFF",
} as const;

export type PceaBrand = typeof PCEA_BRAND;
