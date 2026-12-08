import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { exclude:["**/node_modules/**","**/work/**","**/.next/**","**/outputs/**","tests/e2e/**"],testTimeout:30000,hookTimeout:30000 }
});
