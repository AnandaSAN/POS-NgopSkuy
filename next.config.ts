import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ikonnya menutupi tombol Bayar. Pesan kesalahan tetap muncul.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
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
