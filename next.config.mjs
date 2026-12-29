/** @type {import('next').NextConfig} */

/*
 * Content-Security-Policy.
 *
 * The app had no security headers at all, so a page served from here could be
 * framed, could load a script from anywhere, and could post a form to any
 * origin. None of that is needed by a console that talks only to itself, and
 * refusing it costs nothing.
 *
 * `connect-src 'self'` is the one doing the most work. Every request this app
 * makes is same-origin -- secureFetch, the SSE deploy log, all of it -- so
 * locking it down means that even if script ever did run here, it could not
 * post a result set of Aadhaar numbers to an address it chose.
 *
 * WHY script-src STILL CARRIES 'unsafe-inline'
 *
 * app/layout.js ships one inline script, the theme bootstrap that has to run
 * before first paint to avoid a flash, and Next emits its own inline
 * hydration bootstrap. Removing 'unsafe-inline' needs a per-request nonce
 * generated in middleware and threaded into both, which is a real change with
 * real breakage risk and should be made and verified in a browser rather than
 * assumed. Until then this blocks EXTERNAL script, which is the delivery
 * route for almost everything, and the XSS surface behind it is small: React
 * escapes every value, and there is exactly one dangerouslySetInnerHTML in
 * the codebase holding a constant.
 */
const csp = [
  "default-src 'self'",
  // 'unsafe-eval' is needed by the dev-mode React refresh runtime only, and is
  // omitted from production builds.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}`,
  // CodeMirror sets inline styles on its own elements as it renders.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // No third party to talk to. A CSV export is a blob: URL, which is not a
  // connect-src, so this does not need widening for it.
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  // Clickjacking: nothing may frame this console. X-Frame-Options below says
  // the same thing for anything too old to read this.
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  // Stop a browser from deciding a .json response is really HTML and running
  // it -- the classic way an API response becomes an XSS.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Row ids and table names end up in the path. Nothing outside should ever
  // receive one in a Referer header.
  { key: 'Referrer-Policy', value: 'no-referrer' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  // Isolate this origin from anything that opens it, so a window it opened --
  // or that opened it -- cannot reach into it through window.opener.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

const nextConfig = {
  reactStrictMode: true,
  // oracle-nosqldb must not be bundled by webpack; it is required at runtime
  // from node_modules like it is in ubi-backend.
  experimental: {
    serverComponentsExternalPackages: ['oracle-nosqldb'],
  },
  // Deploy uploads are capped at 200MB in the route handler itself (§5.2.4).
  // Route handlers with request.formData() are not subject to the 1MB Server
  // Action body limit, so nothing extra is needed here.
  poweredByHeader: false,

  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        /*
         * HSTS only when the browser actually arrived over HTTPS.
         *
         * Sent unconditionally it would be harmless on localhost (browsers
         * ignore it there) but would be a genuine foot-gun if this were ever
         * reached by IP over plain HTTP: the browser would pin that host to
         * HTTPS for a year and the operator would have no obvious way back.
         * The proxy sets X-Forwarded-Proto, so keying off it sends the header
         * exactly where it means something.
         */
        source: '/:path*',
        has: [{ type: 'header', key: 'x-forwarded-proto', value: 'https' }],
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
