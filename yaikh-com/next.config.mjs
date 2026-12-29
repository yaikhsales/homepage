/** @type {import('next').NextConfig} */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Payment-rule checks use a separate cache so they never disturb a running
  // local dev server's .next directory.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // object-hash advertises a browser UMD build which Next's webpack loader
  // treats as a non-callable default export. Tailwind needs its Node entry.
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      "object-hash$": require.resolve("object-hash/index.js"),
    };
    return config;
  },
  // @sparticuz/chromium ships a native Linux binary that must NOT be
  // bundled by Next.js — it has to be loaded from node_modules at runtime
  // (used by /api/pdf for server-side PDF generation in the absorbed
  // yai-plan portal).
  experimental: {
    serverComponentsExternalPackages: ["@sparticuz/chromium", "puppeteer-core", "telegram"],
    // instrumentation.ts warms the first API routes at server start (Payroll Management feed, attendance payroll)
    instrumentationHook: true,
  },
  // pptxgenjs is used client-side by the SlideShow export helper. Its
  // ES bundle contains `import 'node:fs'` / `import 'node:https'` from
  // its Node code path. Webpack 5's `resolve.fallback` doesn't apply to
  // the `node:` URI scheme — those requests need an IgnorePlugin (or the
  // static `import` never runs at runtime anyway because pptxgenjs's
  // browser code path never reaches it). We do BOTH: the IgnorePlugin
  // strips the request at bundle time, and the bare-specifier fallbacks
  // cover the non-schemed variants.
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      config.resolve = config.resolve || {};
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        fs: false,
        https: false,
        os: false,
        path: false,
      };
      config.plugins = config.plugins || [];
      config.plugins.push(
        new webpack.IgnorePlugin({
          resourceRegExp: /^node:(fs|https|os|path|http|url|zlib|stream|util|crypto|buffer|child_process|events|assert)$/,
        }),
      );
    }
    return config;
  },
  async headers() {
    // Portal pages (/plan, /admin) are confidential — strip them from
    // public crawlers and add baseline hardening. The marketing pages at
    // /, /about, /experience are still publicly indexable (handled by
    // their own per-route metadata where needed).
    return [
      {
        source: "/(plan|admin)/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      // Site fonts never change under the same name: let browsers keep them.
      {
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // The pitch deck is embedded in /plan Appendix A4 via an iframe, so it
      // may be framed by our own origin only. Listed last: Next.js lets the
      // last matching rule win for the same header key.
      {
        source: "/plan/pitch-deck",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
  // /experience serves the absorbed CRA dashboard directly — no
  // intermediate /dashboard URL, no redirect chain. The CRA build emits
  // assets prefixed with /experience (set via homepage in
  // yaikh-dashboard/package.json) so URLs like /experience/static/...
  // resolve to the real files in public/experience/.
  // Keep /experience/index.html as an internal rewrite target. Redirecting it
  // back to /experience also redirects the rewrite target and creates a loop.
  async rewrites() {
    // /experience/assets (the dashboard's images, icons and training videos,
    // ~1.3 GB) is served by the yai-media Railway service from the
    // yaikhsales/yai-media repo, not from this repo, because Railway downloads
    // this whole repo on every deploy. MEDIA_ORIGIN is the private URL of
    // yai-media; when it is unset (local dev, the Cloudflare standby) the
    // public/ folder is used as before. beforeFiles, so the /experience
    // catch-all below cannot answer an asset request with index.html.
    const media = process.env.MEDIA_ORIGIN;
    return {
      beforeFiles: media
        ? [{ source: "/experience/assets/:path*", destination: `${media}/:path*` }]
        : [],
      afterFiles: [
        // Short public link for our own events: yaikh.com/event001 is the
        // sign-up page of event number 1. Digits only, so /events (the
        // public list) is never caught by it.
        { source: "/event:no(\\d+)", destination: "/e/:no" },
        // public/strategy/index.html is a standalone page (own fonts, inline
        // CSS, no JS). Next does not resolve a folder to its index.html, so
        // /strategy needs this or it 404s.
        { source: "/strategy", destination: "/strategy/index.html" },
        {
          source: "/experience",
          destination: "/experience/index.html",
        },
        {
          source: "/experience/:path*",
          destination: "/experience/index.html",
        },
      ],
      // The CRA dashboard references its images with root-absolute paths
      // (/assets/ytm/…, /assets/icons/sub-icons/…, /pdf/…) although it is
      // served under /experience, so every such image 404'd on yaikh.com
      // (hub card icons, PR photos, ytm screenshots …). Fallback rewrites run
      // only when nothing at the root matches, so the marketing site's own
      // /assets/about-us and /assets/modules-image keep winning.
      fallback: [
        media
          ? { source: "/assets/:path*", destination: `${media}/:path*` }
          : { source: "/assets/:path*", destination: "/experience/assets/:path*" },
        { source: "/pdf/:path*", destination: "/experience/pdf/:path*" },
      ],
    };
  },
};

export default nextConfig;
