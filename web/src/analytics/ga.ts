type GtagArguments =
  | ["js", Date]
  | ["config", string, Record<string, unknown>]
  | ["event", string, Record<string, unknown> | undefined]
  | ["set", Record<string, unknown>];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: GtagArguments) => void;
  }
}

const measurementId = import.meta.env.VITE_GA_ID ?? "";
let initialized = false;

export function initAnalytics(): void {
  if (!measurementId || initialized || typeof document === "undefined") {
    return;
  }
  initialized = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer ?? [];
  window.gtag = (...args: GtagArguments) => {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { send_page_view: false });
}

export function trackPage(page: string): void {
  if (!measurementId) {
    return;
  }
  window.gtag?.("event", "page_view", {
    page_title: document.title,
    page_location: `${window.location.origin}${window.location.pathname}${window.location.search}`,
    page_path: page,
  });
}

export function trackEvent(
  name: string,
  params?: Record<string, unknown>,
): void {
  if (!measurementId) {
    return;
  }
  window.gtag?.("event", name, params);
}
