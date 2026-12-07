/**
 * Demo mode shows the built-in sample churches, ministries and sermons to
 * visitors who are not signed in, plus the role switcher and demo banner.
 *
 * It is on by default so local development keeps working without a backend.
 * Production builds set NEXT_PUBLIC_DEMO_MODE=false, and then every screen
 * reads the API only.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
