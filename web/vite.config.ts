import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [solid()],
  server: {
    port: 5173,
    // In development, Vite serves the page with hot reload and passes /api to the Blood server.
    proxy: { "/api": process.env.API_URL ?? "http://127.0.0.1:3000" },
  },
  // Fonts stay as files: the server's Content-Security-Policy refuses fonts inside the CSS.
  build: { target: "es2022", assetsInlineLimit: 0 },
  test: { environment: "happy-dom" },
});
