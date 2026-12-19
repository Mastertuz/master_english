import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/admin/clips": ["./content/clips/*.txt", "./public/video/empower/unit1/*.vtt"],
    "/api/admin/clips/library": ["./content/clips/archive.json.gz"],
    "/api/admin/clips": ["./content/clips/sintel.mp4"],
  },
  /**
   * Папку сборки можно увести в сторону переменной окружения: рядом с
   * запущенным `next dev` прод-сборка иначе перезаписывает его манифесты,
   * и страницы перестают оживать в браузере.
   */
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
