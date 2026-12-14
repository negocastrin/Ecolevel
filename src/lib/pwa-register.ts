import { registerSW } from "virtual:pwa-register";

function refusedContext() {
  const hostname = window.location.hostname.toLowerCase();
  const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
  return !import.meta.env.PROD
    || window.self !== window.top
    || ((hostname.endsWith(".lovable.app") || hostname.endsWith(".gpt-eng.com") || hostname.endsWith(".gptengineer.run")) && previewLabel.test(hostname.split(".")[0] ?? ""))
    || hostname === "project--fd783b74-ef38-44e6-bf89-90bc706d70b4-dev.lovable.app"
    || hostname === "project--fd783b74-ef38-44e6-bf89-90bc706d70b4-dev.gpt-eng.com"
    || hostname === "project--fd783b74-ef38-44e6-bf89-90bc706d70b4-dev.gptengineer.run"
    || hostname === "lovableproject.com" || hostname.endsWith(".lovableproject.com")
    || hostname === "lovableproject-dev.com" || hostname.endsWith(".lovableproject-dev.com")
    || hostname === "beta.lovable.dev" || hostname.endsWith(".beta.lovable.dev")
    || new URLSearchParams(window.location.search).get("sw") === "off";
}

async function unregisterAppWorker() {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(registrations.filter((registration) => registration.active?.scriptURL.endsWith("/sw.js") || registration.installing?.scriptURL.endsWith("/sw.js") || registration.waiting?.scriptURL.endsWith("/sw.js")).map((registration) => registration.unregister()));
}

export async function registerEcoLevelPwa() {
  if (refusedContext()) {
    await unregisterAppWorker();
    return;
  }
  await registerSW({ immediate: true });
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return;
  try {
    const cacheName = `workbox-runtime-${registration.scope}`;
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (!keys.some((request) => new URL(request.url).pathname === location.pathname)) {
      await cache.add(location.pathname);
    }
  } catch {
    // The generated worker still caches navigations it handles after taking control.
  }
}
