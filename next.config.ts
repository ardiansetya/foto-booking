import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        // Supabase Storage public bucket for this project only.
        protocol: "https",
        hostname: "zugfpbjrfseifsnjwmeu.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    // Some local networks resolve public hostnames to NAT64 addresses
    // (64:ff9b::/96), which Next's SSRF guard treats as private and rejects
    // with a 400. Allowed in development only; production keeps the guard.
    // Safe here because remotePatterns already limits fetches to the single
    // Supabase host above.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
