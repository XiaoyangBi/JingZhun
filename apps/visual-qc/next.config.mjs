/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@jingzhun/types'],
  experimental: {
    optimizePackageImports: ['@xyflow/react', 'lucide-react'],
  },
}

export default nextConfig
