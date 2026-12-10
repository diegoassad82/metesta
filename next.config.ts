import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/conexoes", destination: "/trocas", permanent: true }];
  },
};

export default nextConfig;
