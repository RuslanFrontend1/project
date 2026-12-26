const PAGE_META = {
  "/": [
    "VELVET & VOID — одежда и ателье в Бишкеке",
    "Авторская одежда небольшими коллекциями. Посмотрите модели VELVET & VOID, узнайте о доставке и запишитесь в ателье в Бишкеке.",
  ],
  "/collection": [
    "Коллекция одежды — VELVET & VOID",
    "Откройте коллекцию одежды VELVET & VOID. Выберите изделие, размер и удобный способ получения в Бишкеке.",
  ],
  "/story": [
    "История бренда — VELVET & VOID",
    "Философия и история VELVET & VOID, локального бренда одежды из Бишкека.",
  ],
  "/reviews": [
    "Отзывы — VELVET & VOID",
    "Отзывы покупателей о коллекциях и изделиях VELVET & VOID.",
  ],
  "/faq": [
    "Вопросы и ответы — VELVET & VOID",
    "Ответы о размерах, доставке, оплате и посещении ателье VELVET & VOID.",
  ],
  "/atelier": [
    "Ателье в Бишкеке — VELVET & VOID",
    "Запишитесь на примерку в ателье VELVET & VOID в Бишкеке.",
  ],
  "/terms": ["Условия магазина — VELVET & VOID", "Условия использования магазина VELVET & VOID."],
  "/delivery": ["Доставка и получение — VELVET & VOID", "Информация о доставке и самовывозе заказов VELVET & VOID."],
  "/returns": ["Возврат и обмен — VELVET & VOID", "Информация об условиях возврата и обмена товаров VELVET & VOID."],
  "/privacy": ["Конфиденциальность — VELVET & VOID", "Информация об обработке персональных данных в магазине VELVET & VOID."],
};

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}[character]));

const plainText = (value) => String(value ?? "")
  .replace(/<[^>]*>/g, " ")
  .replace(/[\u0000-\u001f\u007f]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

function replaceMeta(html, attribute, name, content) {
  const safeName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`<meta\\b[^>]*\\b${attribute}=["']${safeName}["'][^>]*>`, "i");
  const tag = `<meta ${attribute}="${escapeHtml(name)}" content="${escapeHtml(content)}">`;
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function replaceTitle(html, title) {
  const tag = `<title>${escapeHtml(title)}</title>`;
  return /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
    ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, tag)
    : html.replace(/<\/head>/i, `${tag}\n</head>`);
}

function withHtml(response, html, { cacheControl, status = response.status } = {}) {
  const headers = new Headers(response.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  if (cacheControl) headers.set("Cache-Control", cacheControl);
  return new Response(html, { status, headers });
}

function addPageMetadata(html, requestUrl, title, description, image) {
  const canonical = new URL(requestUrl);
  canonical.pathname = canonical.pathname.replace(/\/+$/, "") || "/";
  canonical.search = "";
  canonical.hash = "";
  let result = replaceTitle(html, title);
  result = replaceMeta(result, "name", "description", description);
  result = replaceMeta(result, "property", "og:site_name", "VELVET & VOID");
  result = replaceMeta(result, "property", "og:title", title);
  result = replaceMeta(result, "property", "og:description", description);
  result = replaceMeta(result, "property", "og:url", canonical.href);
  result = replaceMeta(result, "property", "og:type", "website");
  if (image) result = replaceMeta(result, "property", "og:image", image);
  const canonicalTag = `<link rel="canonical" href="${escapeHtml(canonical.href)}">`;
  result = /<link\b[^>]*\brel=["']canonical["'][^>]*>/i.test(result)
    ? result.replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i, canonicalTag)
    : result.replace(/<\/head>/i, `${canonicalTag}\n</head>`);
  return result;
}

function productPage(product, id, canonicalUrl) {
  const name = plainText(product.name?.ru || product.name?.en || id).slice(0, 120);
  const description = plainText(product.description?.ru || product.description?.en || "").slice(0, 1500);
  const image = typeof product.image === "string" && product.image.startsWith("https://") ? product.image : "";
  const price = Number.isSafeInteger(product.price) && product.price > 0 ? product.price : 0;
  const inStock = product.availability_status === "available"
    && (product.inventory_tracked === false
      || Object.values(product.stock || {}).some((quantity) => Number.isInteger(quantity) && quantity > 0));
  const availability = inStock ? "В наличии" : "Нет в наличии";
  const categoryLabels = { outerwear: "Верхняя одежда", suits: "Костюмы", knitwear: "Трикотаж" };
  const category = categoryLabels[product.category] || plainText(product.category).slice(0, 40);
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image: [image, ...(Array.isArray(product.gallery) ? product.gallery : [])]
      .filter((url) => typeof url === "string" && url.startsWith("https://")),
    sku: plainText(product.sku || id).slice(0, 80),
    offers: {
      "@type": "Offer",
      price,
      priceCurrency: "KGS",
      url: canonicalUrl,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
  return `<section class="product-page" data-product-id="${escapeHtml(id)}" aria-labelledby="serverProductTitle">
    <a class="product-page-back" href="/collection">← К коллекции</a>
    <article class="product-detail" data-product-static>
      ${image ? `<img class="product-detail-image" src="${escapeHtml(image)}" alt="${escapeHtml(name)}" fetchpriority="high">` : ""}
      <div class="product-detail-copy">
        <p class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(category)}</p>
        <h1 id="serverProductTitle">${escapeHtml(name)}</h1>
        <span class="detail-price">${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(price)} сом</span>
        <p class="product-availability">${availability}</p>
        <p class="detail-description">${escapeHtml(description)}</p>
      </div>
    </article>
    <script type="application/ld+json">${JSON.stringify(structured).replace(/</g, "\\u003c")}</script>
  </section>`;
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET") return env.ASSETS.fetch(request);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const shell = await env.ASSETS.fetch(request);
    if (!shell.headers.get("content-type")?.includes("text/html")) return shell;
    const shellHtml = await shell.clone().text();

    const productMatch = path.match(/^\/product\/([A-Za-z0-9_-]{1,80})$/);
    if (productMatch) {
      const id = productMatch[1];
      try {
        const apiOrigin = new URL(env.API_ORIGIN || "https://project-bj2y.onrender.com");
        if (apiOrigin.protocol !== "https:") throw new Error("API origin must use HTTPS.");
        const productResponse = await fetch(new URL(`/api/products/${encodeURIComponent(id)}`, apiOrigin), {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(20000),
        });
        if (productResponse.status === 404) {
          let html = shellHtml;
          html = addPageMetadata(html, request.url, "Товар не найден — VELVET & VOID", "Этот товар больше недоступен.");
          const response = withHtml(shell, html, { cacheControl: "no-store", status: 404 });
          response.headers.set("X-Robots-Tag", "noindex, nofollow");
          return response;
        }
        if (!productResponse.ok) throw new Error(`Product API returned ${productResponse.status}.`);
        const product = await productResponse.json();
        let html = shellHtml;
        const name = plainText(product.name?.ru || product.name?.en || id).slice(0, 120);
        const description = plainText(product.description?.ru || product.description?.en || "").slice(0, 160);
        html = addPageMetadata(html, request.url, `${name} — VELVET & VOID`, description, product.image);
        const canonical = new URL(request.url);
        canonical.pathname = canonical.pathname.replace(/\/+$/, "") || "/";
        canonical.search = "";
        canonical.hash = "";
        html = html.replace(/<body\b([^>]*)>/i, (_tag, attributes) => `<body${attributes} class="page-product">`);
        html = html.replace("</main>", `${productPage(product, id, canonical.href)}\n</main>`);
        html = replaceMeta(html, "property", "og:type", "product");
        return withHtml(shell, html, { cacheControl: "public, max-age=60, s-maxage=300, stale-while-revalidate=600" });
      } catch {
        let html = shellHtml;
        html = addPageMetadata(html, request.url, "VELVET & VOID — товар", "Карточка товара VELVET & VOID.");
        return withHtml(shell, html, { cacheControl: "no-store", status: 503 });
      }
    }

    const metadata = PAGE_META[path];
    if (!metadata) return shell;
    const html = addPageMetadata(shellHtml, request.url, ...metadata);
    return withHtml(shell, html, { cacheControl: "public, max-age=60, s-maxage=300" });
  },
};
