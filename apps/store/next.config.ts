import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Product photos are served by hans-mobile-api from its host root (e.g. /assets/products/...).
const apiOrigin = (() => {
  try {
    return new URL(process.env.API_URL ?? "http://localhost:5656/api");
  } catch {
    return new URL("http://localhost:5656/api");
  }
})();

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    remotePatterns: [
      {
        protocol: apiOrigin.protocol.replace(":", "") as "http" | "https",
        hostname: apiOrigin.hostname,
        port: apiOrigin.port,
        pathname: "/assets/**",
      },
      {
        protocol: apiOrigin.protocol.replace(":", "") as "http" | "https",
        hostname: apiOrigin.hostname,
        port: apiOrigin.port,
        pathname: "/uploads/product-images/**",
      },
      {
        // Promo banners uploaded in the admin.
        protocol: apiOrigin.protocol.replace(":", "") as "http" | "https",
        hostname: apiOrigin.hostname,
        port: apiOrigin.port,
        pathname: "/uploads/ads/**",
      },
    ],
    // Local development serves the API from localhost, which the optimizer refuses by default.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    formats: ["image/avif", "image/webp"],
  },
  partialPrefetching: true,
  experimental: {
    // Professional verification uploads two ID photos of up to 5 MB each.
    serverActions: { bodySizeLimit: "12mb" },
  },
  // Shared types ship as TypeScript source from packages/shared.
  transpilePackages: ["@hans/shared"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
