/**
 * CartDrawer component — выезжающая панель корзины.
 */
export function renderCartDrawer(opts = {}) {
  const { title = 'Корзина', itemsHtml = '', footerHtml = '' } = opts;

  return `
    <aside class="drawer cart-drawer" id="cartDrawer" aria-hidden="true">
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">${title} <span id="drawerCartCount">(0)</span></h2>
        </div>
        <button class="drawer-close" data-close aria-label="Закрыть корзину">×</button>
      </div>
      <div class="drawer-content" id="cartItems">${itemsHtml}</div>
      <div class="drawer-footer" id="cartFooter">${footerHtml}</div>
    </aside>
  `;
}

export function renderCartEmpty() {
  return `
    <div class="cart-empty">
      <span class="cart-empty-icon">🛒</span>
      <p class="cart-empty-text">Ваша корзина пуста.</p>
      <button class="button button-full" data-open-catalog>Открыть каталог</button>
    </div>
  `;
}