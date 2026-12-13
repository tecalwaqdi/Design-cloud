import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// متجر سلة — غيّر هذا الرابط عند ربط دومين المتجر (مثل store.mediatrix.sa)
const SALLA_STORE = "https://store.mediatrixglobal.com";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/store", destination: SALLA_STORE, permanent: false },
      { source: "/store/:path*", destination: SALLA_STORE, permanent: false },
      { source: "/:lang(ar|en)/store", destination: SALLA_STORE, permanent: false },
    ];
  },
};

export default nextConfig;

// Gives `next dev` local D1 / R2 bindings (same code path as production).
// Only in development, and never on Vercel (which uses the filesystem fallback).
if (process.env.NODE_ENV === "development" && !process.env.VERCEL) {
  initOpenNextCloudflareForDev();
}
