import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { visualizer } from "rollup-plugin-visualizer";
import viteCompression from "vite-plugin-compression";

export default defineConfig({
  base: process.env.NODE_ENV === "production" ? "/web" : "/",
  server: {
    host: "0.0.0.0", // 모든 네트워크 주소에서 접근 가능
    port: 1212,
    strictPort: true,
  },
  plugins: [
    react(),
    visualizer({
      open: !process.env.CI,
    }),
  ],
  resolve: {
    alias: [{ find: "@", replacement: "/src" }],
  },
});
