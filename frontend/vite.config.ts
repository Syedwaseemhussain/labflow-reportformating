import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    fs: { allow: [".."] },
        watch: {
          ignored: ["**/node_modules/**"],
        },
        // 👇 ensure fallback routing works
        historyApiFallback: true,

  },
  plugins: [
    react(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@labs": path.resolve(__dirname, "./src/modules/labs"),
      "@patients": path.resolve(__dirname, "./src/modules/patients"),
      "@patient-portal": path.resolve(__dirname, "./src/modules/patient-portal"),
      "@finances": path.resolve(__dirname, "./src/modules/finances"),
      "@doctor-referrals": path.resolve(__dirname, "./src/modules/staff/referal-doctors"),
      "@clinic": path.resolve(__dirname, "./src/modules/clinic"),
      "@superadmin": path.resolve(__dirname, "./src/modules/superadmin"),
      "@usermanagement": path.resolve(__dirname, "./src/modules/usermanagement"),




    },
  },
}));
