import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeProvider, ThemedToaster } from "@/components/theme/theme-provider";
import { PceaSessionProvider } from "@/lib/pcea/session";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker";
import "./globals.css";

// Fonts are served from this repo, not fetched from Google at build time.
// Google Fonts sometimes returns font URLs Turbopack cannot read, which
// failed CI builds at random (vercel/next.js#99114). Latin variable files
// from @fontsource-variable; their OFL licences sit beside them in ./fonts.
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

const serif = localFont({
  src: "./fonts/source-serif-4-latin-wght-normal.woff2",
  variable: "--font-serif",
  weight: "400 700",
  display: "swap",
});

const DESCRIPTION =
  "The digital home of the Presbyterian Church of East Africa: find a church, join worship, give, belong to a fellowship and carry your membership with you.";

export const metadata: Metadata = {
  // Absolute base for link previews (WhatsApp, Facebook). Set NEXT_PUBLIC_SITE_URL per server.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://pcea-connect.com"),
  title: {
    default: "PCEA - Presbyterian Church of East Africa",
    template: "%s · PCEA",
  },
  description: DESCRIPTION,
  applicationName: "PCEA Connect",
  keywords: [
    "PCEA",
    "Presbyterian Church of East Africa",
    "church",
    "worship",
    "fellowship",
    "PCMF",
    "Women's Guild",
  ],
  manifest: "/manifest.webmanifest",
  // The browser-tab icon comes from src/app/favicon.ico and src/app/icon.png.
  icons: {
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PCEA Connect",
  },
  openGraph: {
    type: "website",
    siteName: "PCEA Connect",
    title: "PCEA Connect",
    description: DESCRIPTION,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "PCEA Connect" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PCEA Connect",
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF8F1" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background font-sans text-foreground">
        <ThemeProvider>
          <PceaSessionProvider>{children}</PceaSessionProvider>
          <ThemedToaster />
          <ServiceWorkerRegistration />
        </ThemeProvider>
      </body>
    </html>
  );
}
