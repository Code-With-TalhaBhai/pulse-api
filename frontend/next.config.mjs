/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // during development proxy any /api requests to the backend server
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        // drop the leading /api when forwarding to backend
        destination: (process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001') + '/:path*',
      },
    ];
  },
}

export default nextConfig
