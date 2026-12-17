import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Let a phone on the same network open the dev server (http://<laptop-ip>:3000).
  allowedDevOrigins: ["172.20.10.4", "192.168.*.*", "10.*.*.*"],
  // The landing page is a static Taste Skill page in public/landing; serve it at "/".
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/landing/index.html" }], afterFiles: [], fallback: [] };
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
