import type { NextConfig } from 'next'

const headers = [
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
