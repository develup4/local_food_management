import type { NextConfig } from "next";

const basePath = "/local_food_management";

const config: NextConfig = {
  output: "export", // GitHub Pages: 정적 파일만 배포
  basePath,
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default config;
