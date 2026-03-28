import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable React 19 strict mode
  reactStrictMode: true,

  // Allow images from airline logo sources
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.airlinecodes.net",
      },
      {
        protocol: "https",
        hostname: "**.githubusercontent.com",
      },
      // Add logo CDN domains as needed
    ],
  },

  // Reduce bundle size by removing source maps in production
  productionBrowserSourceMaps: false,

  // Security headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },

  // Redirect /home → /
  async redirects() {
    return [
      {
        source: "/home",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
