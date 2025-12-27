/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_HAS_DATABASE: process.env.DATABASE_URL ? "true" : "false",
  },
}

module.exports = nextConfig
