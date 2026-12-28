
import type { NextConfig } from "next";

const djangoApiUrl = (
  process.env.DJANGO_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },

  async rewrites() {
    return [
      {
        source: "/backend-api/:path*",
        destination: `${djangoApiUrl}/:path*/`,
      },
    ];
  },
};

export default nextConfig;
