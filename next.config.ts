import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Ana kullanıcı klasöründeki başka bir package-lock.json'u kök sanmasın.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
