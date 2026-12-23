import { onCLS, onINP, onLCP, onFCP, onTTFB } from "web-vitals";

export function startWebVitals() {
  if (navigator.webdriver || navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  const path = location.pathname;
  const page = path.startsWith("/product/") ? "product" :
    ["/", "/collection", "/story", "/reviews", "/faq", "/atelier", "/terms", "/delivery", "/returns", "/privacy"].includes(path) ? path : "other";
  const base = window.VV_CONFIG?.apiBaseUrl?.replace(/\/$/, "") || "";
  const report = ({ name, value }) => {
    const body = JSON.stringify({ name, value, page });
    fetch(`${base}/api/metrics/web-vitals`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body, credentials: "omit", keepalive: true,
    }).catch(() => {});
  };
  [onCLS, onINP, onLCP, onFCP, onTTFB].forEach(register => register(report));
}
