import type { NextConfig } from 'next';

// The old Vite build read VITE_API_BASE_URL. Keep honouring it so the existing
// Vercel environment variable keeps working after the move to Next.js.
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.VITE_API_URL ||
  '';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_API_BASE_URL: apiBaseUrl },
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: '/home', destination: '/', permanent: false },
      { source: '/signup', destination: '/register', permanent: false },
      { source: '/admin', destination: '/admin/login', permanent: false },
    ];
  },
};

export default nextConfig;
