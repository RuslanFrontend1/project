import { test, expect } from "@playwright/test";

const savedProduct = {
  id: "saved-custom", category: "knitwear", name: { ru: "Сохранённый свитер" },
  description: { ru: "Тест" }, price: 9000, sizes: ["M"], stock: { M: 3 },
  availability_status: "available", image: "/images/knit-texture.jpg", rating: 0, reviews: 0,
};

test("saved items survive startup and hydrate from a later catalog page", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    localStorage.setItem("vv-cart-v1", JSON.stringify([{ id: "saved-custom", size: "M", quantity: 1 }]));
    localStorage.setItem("vv-wishlist-v1", JSON.stringify(["saved-custom"]));
    sessionStorage.setItem("seeded", "1");
  });
  await page.route("https://images.unsplash.com/**", route => route.abort());
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/config" ? { configured: true } :
      path === "/api/products" ? { products: [], page: 1, pages: 1 } :
      path === "/api/products/saved-custom" ? savedProduct : path === "/api/reviews" ? [] : {};
    await route.fulfill({ json: data });
  });
  await page.goto("/collection?category=knitwear", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-category="knitwear"]')).toHaveClass(/active/);
  await page.locator("#cartOpen").click();
  await expect(page.locator("#cartItems")).toContainText("Сохранённый свитер");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("vv-wishlist-v1")))).toEqual(["saved-custom"]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("#cartOpen").click();
  await expect(page.locator("#cartItems")).toContainText("Сохранённый свитер");
});

test("direct product pages show the product and allow size selection", async ({ page }) => {
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === "/api/config" ? { configured: true } :
      path === "/api/products" ? { products: [], page: 1, pages: 1 } :
      path === "/api/products/saved-custom" ? savedProduct : [];
    await route.fulfill({ json: data });
  });
  await page.goto("/product/saved-custom", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".product-page h1")).toHaveText("Сохранённый свитер");
  await expect(page.locator(".hero")).toBeHidden();
  const size = page.locator('#productDetail [data-action="size"][data-size="M"]');
  await size.click();
  await expect(size).toHaveAttribute("aria-pressed", "true");
  await page.locator('#productDetail [data-action="add-detail"]').click();
  await expect(page.locator("#cartCount")).toHaveText("1");
});
