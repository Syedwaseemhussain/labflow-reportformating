import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: {
    host: "::",
    port: 8080,
    fs: { allow: [".."] },
    watch: { ignored: ["**/node_modules/**"] },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      cleanupOutdatedCaches: true, // ✅ move to root
      includeAssets: ["favicon.ico", "pwa-192x192.png", "pwa-512x512.png"],
      manifest: {
        name: "Labflow360",
        short_name: "Labflow",
        description: "Laboratory Management System",
        theme_color: "#2563eb",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        orientation: "portrait",
        categories: ["business", "productivity"],
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any maskable"
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable"
          }
        ]
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//], // ✅ block fallback on API calls
        runtimeCaching: [
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache-v1",
              expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 }
            }
          },
          {
            urlPattern: /\.(?:js|css)$/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "static-assets-v1" }
          },
          {
            urlPattern: /^https?:\/\/.*\/api\/(?:patients|tests|experiments|inventory)\/(?:list|get|search)/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "read-api-cache-v1",
              networkTimeoutSeconds: 10,
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            urlPattern: /\/api\/(?:auth|export|download|delete|update)/i,
            handler: "NetworkOnly",
            options: { cacheName: "sensitive-api-v1" }
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "general-api-cache-v1",
              networkTimeoutSeconds: 8,
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      },
      devOptions: {
        enabled: false,
        type: "module",
        selfDestroying: true, // ✅ safety guard for dev
      }
    })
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
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
    sourcemap: false, // ✅ safer prod build
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          utils: ['axios', 'date-fns', 'lodash'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu']
        }
      }
    }
  },
  preview: {
    host: "::",
    port: 8080,
  },
});
