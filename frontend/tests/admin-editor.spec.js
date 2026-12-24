import { test, expect } from "@playwright/test";

test("admin can reveal password and create a product with size stock", async ({ page }) => {
  let created;
  await page.route("https://images.unsplash.com/**", route => route.abort());
  await page.route("https://example.com/**", route => route.abort());
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    let data = {};
    if (path === "/api/auth/login") data = { accessToken: "test", user: { role: "admin", name: "Тест" } };
    if (path === "/api/admin/orders" || path === "/api/admin/bookings") data = [];
    if (path === "/api/products" && route.request().method() === "GET") data = { products: [], pages: 1 };
    if (path === "/api/products" && route.request().method() === "POST") {
      created = route.request().postDataJSON();
      data = { ...created, id: "test-product" };
    }
    await route.fulfill({ json: data });
  });
  await page.goto("/admin.html", { waitUntil: "domcontentloaded" });
  await page.locator("#togglePassword").click();
  await expect(page.locator("#loginPassword")).toHaveAttribute("type", "text");
  await page.locator("#loginEmail").fill("admin@example.com");
  await page.locator("#loginPassword").fill("test-password");
  await page.locator('#loginForm button[type="submit"]').click();
  await page.locator('[data-section="products"]').click();
  await page.locator("#toggleProductForm").click();
  const form = page.locator("#productForm");
  await form.locator('[name="name"]').fill("Тестовое изделие");
  await form.locator('[name="description"]').fill("Описание");
  await form.locator('[name="price"]').fill("12000");
  await form.locator('[name="image"]').fill("https://example.com/coat.jpg");
  await form.locator('[name="availability_status"]').selectOption("available");
  await form.locator('[name="customSizes"]').fill("36");
  await form.getByLabel("Остаток S", { exact: true }).fill("3");
  await form.getByLabel("Остаток 36", { exact: true }).fill("2");
  await form.locator('button[type="submit"]').click();
  await expect(page.locator("#productsList")).toContainText("Тестовое изделие");
  expect(created.stock.S).toBe(3);
  expect(created.stock["36"]).toBe(2);
  expect(created.sizes).toContain("36");
  expect(created.name.ru).toBe("Тестовое изделие");
  await page.locator('[data-edit-product="test-product"]').click();
  await expect(form.locator('[name="customSizes"]')).toHaveValue("36");
  await expect(form.getByLabel("Остаток 36", { exact: true })).toHaveValue("2");
});
