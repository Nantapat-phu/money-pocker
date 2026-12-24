import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'
/** A second lock: pages load from this site only, and cannot send anything elsewhere without leaving the page. */
const POLICY = [
  "default-src 'self'",
  // Next.js writes small scripts into the page, and the PDF maker is compiled code
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob:${isDev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  // the way to Google
  `form-action 'self' ${new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://accounts.google.com').origin} https://accounts.google.com`,
  "frame-ancestors 'none'",
].join('; ')

const headers = [
  { key: 'Content-Security-Policy', value: POLICY },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  // the build of the tests lives beside the real one, because it carries test settings
  distDir: process.env.BUILD_DIR || '.next',
  // an import sends up to 5,000 entries in one request
  experimental: { globalNotFound: true, authInterrupts: true, agentUpgrade: false, serverActions: { bodySizeLimit: '4mb' } },
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } } },
  redirects: async () => [{ source: '/demo', destination: '/demo/overview', permanent: false }],
  headers: async () => [{ source: '/:path*', headers }],
}

export default config
