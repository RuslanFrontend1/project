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
const seoPages = {
  "/": ["VELVET & VOID — одежда и ателье в Бишкеке", "Авторская одежда небольшими коллекциями. Посмотрите модели VELVET & VOID, узнайте о доставке и запишитесь в ателье в Бишкеке."],
  "/collection": ["Коллекция одежды — VELVET & VOID", "Откройте коллекцию одежды VELVET & VOID. Выберите изделие, размер и удобный способ получения в Бишкеке."],
  "/story": ["История бренда — VELVET & VOID", "Философия и история VELVET & VOID, локального бренда одежды из Бишкека."],
  "/reviews": ["Отзывы — VELVET & VOID", "Отзывы покупателей о коллекциях и изделиях VELVET & VOID."],
  "/faq": ["Вопросы и ответы — VELVET & VOID", "Ответы о размерах, доставке, оплате и посещении ателье VELVET & VOID."],
  "/atelier": ["Ателье в Бишкеке — VELVET & VOID", "Запишитесь на примерку в ателье VELVET & VOID в Бишкеке."],
  "/terms": ["Условия магазина — VELVET & VOID", "Условия использования магазина VELVET & VOID."],
  "/delivery": ["Доставка и получение — VELVET & VOID", "Информация о доставке и самовывозе заказов VELVET & VOID."],
  "/returns": ["Возврат и обмен — VELVET & VOID", "Информация об условиях возврата и обмена товаров VELVET & VOID."],
  "/privacy": ["Конфиденциальность — VELVET & VOID", "Информация об обработке персональных данных в магазине VELVET & VOID."],
};
const isProductRoute = /^\/product\/[^/]+$/.test(currentPath);
const isKnownRoute = currentPath === "/" || Boolean(pageRoutes[currentPath] || legalRoutes[currentPath] || isProductRoute);
if (!isKnownRoute) {
  document.title = "Страница не найдена — VELVET & VOID";
  const robots = document.querySelector('meta[name="robots"]') || document.head.appendChild(Object.assign(document.createElement("meta"), { name: "robots" }));
  robots.content = "noindex, nofollow";
  const main = document.querySelector("main");
  if (main) main.innerHTML = '<section class="not-found-page"><p>404</p><h1>Страница не найдена</h1><a class="button button-gold" href="/">Вернуться на главную</a></section>';
  startWebVitals();
} else {
const pageType = currentPath.startsWith("/product/") ? "product" : pageRoutes[currentPath] || "home";
if (currentPath !== "/") document.querySelectorAll('link[rel="preload"][as="image"]').forEach(link => link.remove());
document.body.classList.add(legalRoutes[currentPath] ? "page-legal" : `page-${pageType}`);
if (seoPages[currentPath]) {
  const [title, description] = seoPages[currentPath];
  document.title = title;
  const descriptionTag = document.querySelector('meta[name="description"]');
  if (descriptionTag) descriptionTag.content = description;
}
let canonical = document.querySelector('link[rel="canonical"]');
if (!canonical) {
  canonical = document.createElement("link");
  canonical.rel = "canonical";
  document.head.append(canonical);
}
canonical.href = window.location.origin + currentPath;
for (const [property, content] of Object.entries({ "og:site_name": "VELVET & VOID", "og:title": document.title, "og:url": canonical.href, "og:type": "website" })) {
  let meta = document.querySelector(`meta[property="${property}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("property", property);
    document.head.append(meta);
  }
  meta.content = content;
}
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
}
