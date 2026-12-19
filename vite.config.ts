import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
// Runtime API is also used by the deployable Node server.
import { createApi } from "./server/api.mjs";
export default defineConfig(({ mode }) => {
  const api = createApi({
    ...process.env,
    ...loadEnv(mode, process.cwd(), "GEMINI_"),
  });
  return {
    plugins: [
      react(),
      tailwind(),
      {
        name: "footnotes-api",
        configureServer(s) {
          s.middlewares.use(api);
        },
        configurePreviewServer(s) {
          s.middlewares.use(api);
        },
      },
    ],
    server: { host: "127.0.0.1", cors: false },
    preview: { host: "127.0.0.1", cors: false },
    build: { target: "es2022" },
  };
});
