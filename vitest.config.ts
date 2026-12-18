import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(root, "src");

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    include: ["src/**/*.{test,spec}.{ts,tsx}", "tests/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", ".next", "e2e"],
    clearMocks: true,
    restoreMocks: true,
    testTimeout: 15_000,
  },
  resolve: {
    alias: {
      "@": src,
      "@components": path.resolve(src, "components"),
      "@common": path.resolve(src, "components/common"),
      "@ui": path.resolve(src, "components/ui"),
      "@lib": path.resolve(src, "lib"),
      "@hooks": path.resolve(src, "hooks"),
      "@context": path.resolve(src, "context"),
      "@constants": path.resolve(src, "constants"),
      "@utils": path.resolve(src, "utils"),
      "@store": path.resolve(src, "store"),
    },
  },
});
