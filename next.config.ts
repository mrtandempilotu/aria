import path from "node:path";
import type { NextConfig } from "next";

/** Video birleştirme rotalarının sunucuya götürmesi gereken dosyalar (ffmpeg ikilisi, fontlar, müzik). */
const videoAssets = [
  "./node_modules/ffmpeg-static/ffmpeg",
  "./node_modules/ffmpeg-static/package.json",
  "./assets/fonts/**/*",
  "./assets/music/**/*",
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Ana kullanıcı klasöründeki başka bir package-lock.json'u kök sanmasın.
  turbopack: {
    root: path.join(__dirname),
  },
  // ffmpeg-static ikili dosya yolunu çalışma anında çözer; paketlenmemeli.
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/video/[id]": videoAssets,
    "/api/health/video": videoAssets,
  },
};

export default nextConfig;
