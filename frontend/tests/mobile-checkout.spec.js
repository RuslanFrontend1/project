import { test, expect } from "@playwright/test";

const product = {
  id: "test-coat", category: "outerwear", name: { ru: "Тестовое пальто" },
  description: { ru: "Тестовый товар" }, price: 12000,
  image: "/images/neutral-fabrics.jpg", sizes: ["S", "M"], stock: { S: 2, M: 1 },
  availability_status: "available", rating: 0, reviews: 0,
};

for (const width of [320, 390]) {
  test(`cart and checkout fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.route("https://images.unsplash.com/**", route => route.abort());
    let submitted;
    await page.route("**/api/**", async route => {
      const path = new URL(route.request().url()).pathname;
      let body = {};
      if (path === "/api/config") body = {
        configured: true,
        mbankPaymentInstructions: width === 390 ? "MBANK: +996 700 000 000" : "",
      };
      if (path === "/api/products") body = { products: [product], page: 1, pages: 1 };
      if (path === "/api/reviews") body = [];
      if (path === "/api/orders") {
        submitted = route.request().postDataJSON();
        body = { order: { order_number: "TEST-1", subtotal: 12000, shipping: 0, total: 12000 } };
      }
      await route.fulfill({ status: 200, json: body });
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".material-gallery img")).toHaveCount(3);
    await page.locator('[data-action="quick-size"][data-size="S"]').first().click();
    await page.locator("#cartOpen").click();
    await expect(page.locator("#cartDrawer")).toHaveClass(/open/);
    await page.locator("#checkoutOpen").click();
    const modal = page.locator("#checkoutModal");
    await expect(modal).toHaveClass(/open/);
    const mbank = modal.locator('[name="payment"][value="mbank"]');
    if (width === 390) {
      await expect(mbank).toBeVisible();
      await mbank.check();
      await expect(modal.locator("#mbankPaymentInstructions")).toContainText("+996 700 000 000");
    } else {
      await expect(mbank).toBeHidden();
    }
    expect(await modal.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    await modal.locator('[name="name"]').fill("Тест");
    await modal.locator('[name="email"]').fill("test@example.com");
    await modal.locator('[name="phone"]').fill("996700123456");
    await modal.locator('[name="delivery"]').selectOption("pickup");
    await modal.locator('[name="payment"][value="cash"]').check();
    await modal.locator('.checkout-consent input').check();
    await modal.locator('button[type="submit"]').click();
    await expect(page.locator("#receiptModal")).toHaveClass(/open/);
    expect(submitted.items).toEqual([{ id: "test-coat", size: "S", quantity: 1 }]);
    expect(submitted.delivery).toBe("pickup");
  });
}
