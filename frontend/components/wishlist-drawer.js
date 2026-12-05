/**
 * WishlistDrawer component — выезжающая панель избранного.
 */
export function renderWishlistDrawer(opts = {}) {
  const { title = 'Избранное', itemsHtml = '' } = opts;

  return `
    <aside class="drawer wishlist-drawer" id="wishlistDrawer" aria-hidden="true">
      <div class="drawer-header">
        <div>
          <h2 class="drawer-title">${title} <span id="drawerWishlistCount">(0)</span></h2>
        </div>
        <button class="drawer-close" data-close aria-label="Закрыть избранное">×</button>
      </div>
      <div class="drawer-content" id="wishlistItems">${itemsHtml}</div>
    </aside>
  `;
}

export function renderWishlistItem(opts = {}) {
  const { id, name, price, image, onRemove } = opts;
  return `
    <div class="wishlist-line" data-wishlist-item-id="${id}">
      <img src="${image}" alt="${name}" class="wishlist-item-image" />
      <div class="wishlist-item-info">
        <h4 class="wishlist-item-name">${name}</h4>
        <p class="wishlist-item-price">${price} сом</p>
      </div>
      <button class="remove-item" data-action="remove-wishlist" data-id="${id}" aria-label="Удалить из избранного">×</button>
    </div>
  `;
}