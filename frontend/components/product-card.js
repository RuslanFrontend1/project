/**
 * ProductCard component — карточка товара в каталоге.
 */
export function renderProductCard(opts = {}) {
  const {
    id,
    name,
    price,
    category,
    image,
    badge = '',
    rating = 0,
    reviews = 0,
    sizes = ['XS', 'S', 'M', 'L'],
    inWishlist = false,
  } = opts;

  const sizeButtons = sizes
    .map(
      (size) =>
        `<button class="card-size-btn" data-size="${size}" type="button">${size}</button>`
    )
    .join('');

  return `
    <article class="product-card" data-product-id="${id}">
      <div class="product-image-wrap">
        <img src="${image}" alt="${name}" loading="lazy" />
        ${badge ? `<span class="product-badge badge--${badge}">${badge.toUpperCase()}</span>` : ''}
        <button class="favorite-btn${inWishlist ? ' favorite-btn--active' : ''}" data-action="favorite" data-id="${id}" aria-label="В избранное">${inWishlist ? '♥' : '♡'}</button>
        <button class="quick-view-btn" data-action="details" data-id="${id}">Быстрый просмотр <span>↗</span></button>
      </div>
      <div class="product-info">
        <span class="product-category">${category}</span>
        <h3 class="product-name">${name}</h3>
        <span class="product-price">${price} сом</span>
        <div class="card-size-picker">
          <span class="size-picker-label">Размер</span>
          <div class="card-size-options">${sizeButtons}</div>
        </div>
        <div class="product-meta">
          <span class="product-rating">★ ${rating.toFixed(1)} <span class="review-count">(${reviews})</span></span>
        </div>
      </div>
    </article>
  `;
}

export function renderProductGrid(products = []) {
  return products.map((p) => renderProductCard(p)).join('');
}