/**
 * CartItem component — одна позиция в корзине.
 */
export function renderCartItem(opts = {}) {
  const {
    id,
    name,
    price,
    size,
    quantity,
    image,
    onIncrement,
    onDecrement,
    onRemove,
  } = opts;

  return `
    <div class="cart-line" data-cart-item-id="${id}">
      <img src="${image}" alt="${name}" class="cart-item-image" />
      <div class="cart-item-info">
        <h4 class="cart-item-name">${name}</h4>
        <p class="cart-item-size">Размер: ${size}</p>
        <p class="cart-item-price">${price} сом</p>
      </div>
      <div class="quantity-controls">
        <button class="qty-btn qty-decr" data-action="decr" data-id="${id}" data-size="${size}">−</button>
        <span class="qty-value">${quantity}</span>
        <button class="qty-btn qty-incr" data-action="incr" data-id="${id}" data-size="${size}">+</button>
      </div>
      <button class="remove-item" data-action="remove" data-id="${id}" data-size="${size}" aria-label="Удалить">×</button>
    </div>
  `;
}