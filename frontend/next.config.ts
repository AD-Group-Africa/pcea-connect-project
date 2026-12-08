import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local previews and the ngrok demonstration tunnel are allowed dev origins.
  allowedDevOrigins: [
    "192.168.1.23",
    "*.ngrok-free.dev",
    "*.ngrok-free.app",
    "*.ngrok.app",
    "*.ngrok.io",
    "localhost",
  ],
  // Hide the floating Next.js dev-tools badge in all environments.
  devIndicators: false,
  async headers() {
    // Phones must always check for a newer service worker, never use a cached copy.
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  async redirects() {
    // The pre-rebrand dashboard URLs are kept working for existing links and
    // bookmarks; the archived implementations live in /archive/legacy-dashboard.
    return [
      { source: "/dashboard", destination: "/", permanent: false },
      { source: "/livestream", destination: "/live", permanent: false },
      { source: "/locator", destination: "/explore", permanent: false },
      { source: "/membership-card", destination: "/smart-card", permanent: false },
      { source: "/sermons", destination: "/live", permanent: false },
    ];
  },
};

export default nextConfig;
