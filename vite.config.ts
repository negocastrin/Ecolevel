// @lovable.dev/vite-tanstack-config includes the core TanStack, React, Tailwind and Nitro plugins.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        filename: "sw.js",
        outDir: "dist/client",
        manifest: false,
        includeAssets: ["icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png"],
        workbox: {
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }: { request: Request; url: URL }) => request.mode === "navigate" && !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
            },
            {
              urlPattern: ({ request, url }: { request: Request; url: URL }) => url.origin === location.origin && url.pathname.includes("/assets/") && ["script", "style", "font", "image"].includes(request.destination),
              handler: "CacheFirst",
            },
          ],
        },
      }),
    ],
  },
});
