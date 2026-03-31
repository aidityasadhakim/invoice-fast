import "@code-fast-example/env/web";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  reactCompiler: true,
  serverExternalPackages: ["@react-pdf/renderer"],
};

export default nextConfig;
