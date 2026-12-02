import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/", destination: "/mn", permanent: false }];
  },
};

export default nextConfig;
