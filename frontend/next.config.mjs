/** @type {import('next').NextConfig} */
// The browser always calls the API on its own origin (/api/v1). Next.js forwards
// those requests to the FastAPI backend, so the same build works on the PC, on
// an iPhone/tablet over Wi-Fi, or behind a tunnel without any per-device config.
const backendOrigin = (process.env.BACKEND_ORIGIN || "http://127.0.0.1:8000").replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  images: { remotePatterns: [] },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
