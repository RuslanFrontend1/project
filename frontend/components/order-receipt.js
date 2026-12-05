/**
 * OrderReceipt component — чек подтверждения заказа.
 */
export function renderOrderReceipt(opts = {}) {
  const { orderNumber = '', itemsHtml = '', total = '', message = 'Спасибо за ваш заказ.' } = opts;

  return `
    <section class="modal receipt-modal" id="receiptModal" aria-hidden="true">
      <button class="modal-close receipt-close" data-close aria-label="Закрыть">×</button>
      <div class="receipt-mark">V<span>&</span>V</div>
      <p class="receipt-eyebrow">Заказ подтверждён</p>
      <h2 class="receipt-title">${message}</h2>
      <p class="receipt-order">Номер заказа: <strong>${orderNumber}</strong></p>
      <div class="receipt-details">${itemsHtml}</div>
      <div class="receipt-total">Итого: <strong>${total}</strong></div>
      <button class="button button-gold button-full" data-close>Продолжить покупки <span>↗</span></button>
    </section>
  `;
}

export function renderReceiptItem(name, size, quantity, price) {
  return `<div class="receipt-item"><span>${name} · ${size} × ${quantity}</span><span>${price} сом</span></div>`;
}