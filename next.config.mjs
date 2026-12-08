const config = {
  poweredByHeader: false,
  experimental: { serverComponentsExternalPackages: ["@electric-sql/pglite", "pg"], cpus: 1, workerThreads: false },
  async headers() {
    return [{source: "/:path*", headers: [
      {key: "X-Content-Type-Options", value: "nosniff"},
      {key: "X-Frame-Options", value: "DENY"},
      {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
      {key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()"}
    ]}];
  }
};
export default config;
