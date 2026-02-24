import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";
import { execSync } from "child_process";
import pkg from './package.json';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  let commit = 'dev';
  let date = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  try {
    commit = execSync('git rev-parse --short HEAD')
      .toString()
      .trim();
  } catch { }

  // Safe URL parsing with warning
  const getSafeOrigin = (url: string): string => {
    try {
      return new URL(url).origin;
    } catch (error) {
      if (mode === 'production') {
        console.warn(`⚠️ Invalid VITE_API_URL: "${url}". Using localhost fallback.`);
      }
      return "http://localhost:3000";
    }
  };

  const apiBase = env.VITE_API_URL || "http://localhost:3000";
  const apiOrigin = getSafeOrigin(apiBase);



  return {

    define: {
      __APP_VERSION__: JSON.stringify(`${pkg.version}-${commit}-${date}`),
      // Result: "1.0.0-a1b2c3d-20240115"
    },

    server: {
      host: "::",
      port: 8080,
      fs: { allow: [".."] },
      watch: { ignored: ["**/node_modules/**"] },
    },

    preview: {
      host: "::",
      port: 8080,
    },

    base: "/",

    plugins: [
      react(),

      VitePWA({
        registerType: "autoUpdate",
        cleanupOutdatedCaches: true,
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
              purpose: "any maskable",
            },
            {
              src: "pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any maskable",
            },
          ],
        },

        workbox: {
          skipWaiting: true,
          clientsClaim: true,

          globPatterns: ["**/*.{js,css,ico,png,svg,woff2}"],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,

          navigateFallback: "/index.html",

          // ✅ TWEAK 1: Added more API-like paths to denylist
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/auth\//,
            /^\/patient-access\//,  // Added
            /^\/invoices\//,         // Added
            /^\/billing\//,          // Added
          ],

          runtimeCaching: [
            // API: never cache
            {
              urlPattern: ({ url }) =>
                url.origin === apiOrigin &&
                (
                  url.pathname.startsWith("/api/") ||
                  url.pathname.startsWith("/auth") ||
                  url.pathname.startsWith("/users") ||
                  url.pathname.startsWith("/patients") ||
                  url.pathname.startsWith("/patient-test") ||
                  url.pathname.startsWith("/test-results") ||
                  url.pathname.startsWith("/invoices") ||
                  url.pathname.startsWith("/billing") ||
                  url.pathname.startsWith("/settings") ||
                  url.pathname.startsWith("/inventory") ||
                  url.pathname.startsWith("/lab-tests") ||
                  url.pathname.startsWith("/patient-access") ||
                  url.pathname.startsWith("/admin") ||
                  url.pathname.startsWith("/export") ||
                  url.pathname.startsWith("/download") ||
                  url.pathname.startsWith("/dashboard") ||  // Added
                  url.pathname.startsWith("/lab/")          // Added
                ),
              handler: "NetworkOnly",
            },

            // 🖼 Images → CacheFirst (30 days)
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|webp|ico)$/,
              handler: "CacheFirst",
              options: {
                cacheName: "images-cache-v1",
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
                },
              },
            },

            // 📦 Static JS/CSS/Fonts → StaleWhileRevalidate (7 days)
            {
              urlPattern: /\.(?:js|css|woff2|woff|ttf)$/,
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "static-assets-v1",
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                },
              },
            },
          ],
        },

        devOptions: {
          enabled: false,
          type: "module",
          selfDestroying: true,
        },
      }),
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

    build: {
      outDir: "dist",
      emptyOutDir: true,
      chunkSizeWarningLimit: 800,
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ["react", "react-dom", "react-router-dom"],
            utils: ["axios", "date-fns", "lodash"],
            ui: [
              "@radix-ui/react-dialog",
              "@radix-ui/react-dropdown-menu",
            ],
          },
        },
      },
    },
  };
});