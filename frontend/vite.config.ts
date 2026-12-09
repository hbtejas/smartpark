import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Local development talks to the Express API on :5000 through a Vite proxy.
 * Under `vercel dev`, Vercel's own service router owns `/api`, so the proxy
 * must stay out of the way.
 */
const onVercel = Boolean(process.env.VERCEL);
const devApiTarget = process.env.BACKEND_DEV_URL || "http://localhost:5000";
const apiProxy = onVercel
  ? {}
  : {
      "/api": {
        target: devApiTarget,
        changeOrigin: true,
      },
    };

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: apiProxy,
  },
  preview: {
    port: 5173,
    proxy: apiProxy,
  },
});
