/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@maidan/types'],
  experimental: {
    optimizePackageImports: ['@xyflow/react', 'lucide-react'],
  },
}

export default nextConfig
