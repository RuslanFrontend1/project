/**
 * CartFooter component — итог и кнопка оформления.
 */
export function renderCartFooter(opts = {}) {
  const { subtotal = 0, shipping = 0, total = 0, shippingMessage = '', checkoutButtonText = 'Оформить заказ' } = opts;

  return `
    <div class="cart-footer">
      <div class="shipping-progress" role="status" aria-live="polite">
        <div class="shipping-progress-track"><span id="shippingProgressBar"></span></div>
        <p id="shippingProgressMessage">${shippingMessage}</p>
      </div>
      <div class="subtotal-row">
        <span>Промежуточный итог</span>
        <strong id="cartSubtotal">${subtotal} сом</strong>
      </div>
      <div class="shipping-row">
        <span>Доставка</span>
        <strong id="cartShipping">${shipping} сом</strong>
      </div>
      <div class="total-row">
        <span>Итого</span>
        <strong id="cartTotal">${total} сом</strong>
      </div>
      <button class="button button-gold button-full" id="checkoutOpen">${checkoutButtonText} <span>↗</span></button>
    </div>
  `;
}