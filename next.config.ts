import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces .next/standalone/server.js so the Docker runtime image
  // can be a minimal node + bundled-deps image (no node_modules at runtime).
  output: "standalone",
};

export default nextConfig;
