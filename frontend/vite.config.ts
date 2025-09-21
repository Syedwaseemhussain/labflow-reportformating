
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  server: {
    host: "::",
    port: 8080,
    fs: { allow: [".."] },
    watch: {
      ignored: ["**/node_modules/**"],
    },
  },
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@labs": path.resolve(__dirname, "./src/modules/labs"),
      "@patients": path.resolve(__dirname, "./src/modules/patients"),
      "@patient-portal": path.resolve(__dirname, "./src/modules/patient-portal"),
      "@sample-collection": path.resolve(__dirname, "./src/modules/sample-collection"),
      "@finances": path.resolve(__dirname, "./src/modules/finances"),
      "@doctor-referrals": path.resolve(__dirname, "./src/modules/staff/referal-doctors"),
      "@inventory": path.resolve(__dirname, "./src/modules/inventory"),
      "@clinic": path.resolve(__dirname, "./src/modules/clinic"),
      "@usermanagement": path.resolve(__dirname, "./src/modules/usermanagement"),
      "@superadmin": path.resolve(__dirname, "./src/labflow-admin/superadmin"),
      "@labflow-inventoryitems": path.resolve(__dirname, "./src/labflow-admin/labflow-inventoryitems"),
       
    },
  },
  // Add these for production routing
  base: "/", // Ensure base path is set correctly
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  preview: {
    host: "::",
    port: 8080,
    historyApiFallback: true, // This is crucial for production routing
  },

});