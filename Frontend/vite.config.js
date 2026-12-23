import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// While developing, calls to /api go to the server in the Backend folder.
export default defineConfig({
  plugins: [react()],
  server: { port: 5174, proxy: { "/api": "http://localhost:5001" } },
});
