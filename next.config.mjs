/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["bcryptjs", "@prisma/client", "xlsx"],
};

export default nextConfig;
