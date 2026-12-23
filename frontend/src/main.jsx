import "../style.css";
import "./product-page.css";
import "./storefront-polish.css";
import { mountMaterialGallery } from "./material-gallery.js";
import { startWebVitals } from "./web-vitals.js";
import "../components/components.css";
import { mountLegalPage, mountStorefrontViews } from "./react-views.jsx";

const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
const pageRoutes = {
  "/collection": "collection",
  "/story": "story",
  "/reviews": "reviews",
  "/faq": "faq",
  "/atelier": "atelier",
};
const legalRoutes = {
  "/terms": "terms",
  "/delivery": "delivery",
  "/returns": "returns",
  "/privacy": "privacy",
};
const pageType = currentPath.startsWith("/product/") ? "product" : pageRoutes[currentPath] || "home";
document.body.classList.add(legalRoutes[currentPath] ? "page-legal" : `page-${pageType}`);
const copyright = document.querySelector(".footer-meta > span:first-child");
if (copyright) copyright.textContent = `© ${new Date().getFullYear()} VELVET & VOID`;

document.querySelectorAll(".main-nav a").forEach((link) => {
  const linkPath = new URL(link.href).pathname.replace(/\/+$/, "");
  if (linkPath === currentPath) {
    link.setAttribute("aria-current", "page");
  }
});

mountStorefrontViews();
if (currentPath === "/") mountMaterialGallery();
startWebVitals();
if (legalRoutes[currentPath]) mountLegalPage(legalRoutes[currentPath]);
await import("../app.js");
