const securityHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];
/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  env: { BUILD_TIME: new Date().toISOString() },
  images: { remotePatterns: [{ protocol: 'https', hostname: '**.supabase.co' }] },
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  serverExternalPackages: ['mysql2', 'nodemailer'],
  async headers() { return [{ source: '/:path*', headers: securityHeaders }]; },
};
export default nextConfig;
