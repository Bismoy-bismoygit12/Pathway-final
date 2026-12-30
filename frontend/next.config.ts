import type { NextConfig } from 'next';

// The old Vite build read VITE_API_BASE_URL. Keep honouring it so the existing
// Vercel environment variable keeps working after the move to Next.js.
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.VITE_API_URL ||
  '';

// PATHWAY_STATIC_EXPORT=1 builds plain files into ./out for cPanel (Apache).
// There the headers and redirects below live in public/.htaccess instead.
const staticExport = process.env.PATHWAY_STATIC_EXPORT === '1';

const nextConfig: NextConfig = staticExport
  ? {
      reactStrictMode: true,
      output: 'export',
      env: { NEXT_PUBLIC_API_BASE_URL: apiBaseUrl, NEXT_PUBLIC_STATIC_EXPORT: '1' },
      images: { unoptimized: true },
    }
  : {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_API_BASE_URL: apiBaseUrl },
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: '/home', destination: '/', permanent: false },
      { source: '/signup', destination: '/register', permanent: false },
      { source: '/admin', destination: '/admin/login', permanent: false },
    ];
  },
};

export default nextConfig;
