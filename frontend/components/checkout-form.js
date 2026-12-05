/**
 * CheckoutForm component — форма оформления заказа.
 */
export function renderCheckoutForm(opts = {}) {
  const { countries = [], deliveryOptions = [], paymentOptions = [] } = opts;

  const deliveryHtml = deliveryOptions
    .map(
      (opt) =>
        `<label class="payment-option"><input type="radio" name="delivery" value="${opt.value}"><span><strong>${opt.label}</strong><small>${opt.hint || ''}</small></span></label>`
    )
    .join('');

  const paymentHtml = paymentOptions
    .map(
      (opt) =>
        `<label class="payment-option"><input type="radio" name="payment" value="${opt.value}"><span class="payment-symbol">${opt.symbol}</span><span><strong>${opt.label}</strong><small>${opt.hint || ''}</small></span></label>`
    )
    .join('');

  return `
    <form id="checkoutForm" class="checkout-form">
      <div class="checkout-fields">
        <div class="form-group">
          <label>Ваше имя</label>
          <input name="name" type="text" required placeholder="Алина" />
        </div>
        <div class="form-group">
          <label>Email</label>
          <input name="email" type="email" required placeholder="you@example.com" />
        </div>
        <div class="form-group full-field">
          <label>Адрес доставки</label>
          <input name="address" type="text" required placeholder="Город, улица, дом" />
        </div>
        <div class="form-group">
          <label>Телефон</label>
          <input name="phone" type="tel" required placeholder="+996 700 700 700" />
        </div>
      </div>
      <h3>Способ доставки</h3>
      <div class="delivery-options">${deliveryHtml}</div>
      <h3>Способ оплаты</h3>
      <div class="payment-options">${paymentHtml}</div>
      <button class="button button-gold button-full" type="submit">Подтвердить заказ <span>↗</span></button>
    </form>
  `;
}