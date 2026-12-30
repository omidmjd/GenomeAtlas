/** @type {import('next').NextConfig} */
// The browser always calls the API on its own origin (/api/v1). Next.js forwards
// those requests to the FastAPI backend, so the same build works on the PC, on
// an iPhone/tablet over Wi-Fi, or behind a tunnel without any per-device config.
//
// GitHub Pages cannot run Next.js or FastAPI, so the Pages workflow builds a
// fully static export instead (STATIC_EXPORT=1, NEXT_PUBLIC_STATIC_API=1,
// NEXT_PUBLIC_BASE_PATH=/GenomeAtlas). In that mode the frontend answers API
// calls from the bundled JSON snapshot in public/api-snapshot/ and no rewrites
// are emitted. Local development and `npm run build && npm start` keep the
// normal full-stack behaviour.
const backendOrigin = (process.env.BACKEND_ORIGIN || "http://127.0.0.1:8000").replace(/\/+$/, "");
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");
const isStaticExport = process.env.STATIC_EXPORT === "1" || process.env.NEXT_PUBLIC_STATIC_API === "1";

const nextConfig = {
  reactStrictMode: true,
  ...(basePath ? { basePath } : {}),
  ...(isStaticExport
    ? {
        output: "export",
        // Keep the static GitHub Pages export away from the `.next` production
        // build used by the desktop launcher and local `npm start`.
        distDir: ".next-static",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        images: { remotePatterns: [] },
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: `${backendOrigin}/api/:path*`,
            },
          ];
        },
      }),
};

export default nextConfig;
