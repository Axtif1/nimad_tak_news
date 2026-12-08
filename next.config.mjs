/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true
  },
  async rewrites() {
    return [
      { source: "/public/:path*", destination: "/:path*" },
      { source: "/index.html", destination: "/" },
      { source: "/about.html", destination: "/about" },
      { source: "/article.html", destination: "/article" },
      { source: "/admin.html", destination: "/admin" }
    ];
  }
};

export default nextConfig;
