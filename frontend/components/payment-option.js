/**
 * PaymentOption component — один способ оплаты.
 */
export function renderPaymentOption(opts = {}) {
  const { value, label, symbol, hint, checked = false } = opts;

  return `
    <label class="payment-option${checked ? ' payment-option--checked' : ''}">
      <input type="radio" name="payment" value="${value}" ${checked ? 'checked' : ''} />
      <span class="payment-symbol">${symbol}</span>
      <span>
        <strong>${label}</strong>
        <small>${hint}</small>
      </span>
    </label>
  `;
}