/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    // Next.js 16 only allows quality 75 unless other values are listed here.
    qualities: [75, 95],
  },
};

module.exports = nextConfig;
