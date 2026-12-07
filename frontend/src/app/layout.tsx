import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import { Toaster } from "sonner";
import { PceaSessionProvider } from "@/lib/pcea/session";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const serif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PCEA — Presbyterian Church of East Africa",
    template: "%s · PCEA",
  },
  description:
    "The digital home of the Presbyterian Church of East Africa: find a church, join worship, give, belong to a fellowship and carry your membership with you.",
  applicationName: "PCEA",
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
  icons: {
    icon: [{ url: "/pcea-crest.svg", type: "image/svg+xml" }],
    apple: [{ url: "/pcea-crest.svg" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PCEA",
  },
};

export const viewport: Viewport = {
  themeColor: "#1B2E8C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-background font-sans text-foreground">
        <PceaSessionProvider>{children}</PceaSessionProvider>
        <Toaster
          theme="light"
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            style: {
              fontFamily: "var(--font-jakarta), system-ui, sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
