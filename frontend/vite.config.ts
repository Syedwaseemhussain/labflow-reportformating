import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,

  },
  plugins: [
    react(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@labs": path.resolve(__dirname, "./src/modules/labs"),
      "@patients": path.resolve(__dirname, "./src/modules/patients"),
      "@finances": path.resolve(__dirname, "./src/modules/finances"),
      "@doctor-referrals": path.resolve(__dirname, "./src/modules/staff/referal-doctors"),
      "@clinic": path.resolve(__dirname, "./src/modules/clinic"),
      "@superadmin": path.resolve(__dirname, "./src/modules/superadmin"),
      "@usermanagement": path.resolve(__dirname, "./src/modules/usermanagement"),




    },
  },
}));
