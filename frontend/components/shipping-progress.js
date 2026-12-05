/**
 * ShippingProgress component — индикатор прогресса до бесплатной доставки.
 */
export function renderShippingProgress(opts = {}) {
  const { current = 0, threshold = 20000, message = '' } = opts;
  const percent = Math.min(100, (current / threshold) * 100);

  return `
    <div class="shipping-progress" role="status" aria-live="polite">
      <div class="shipping-progress-track" aria-hidden="true">
        <span class="shipping-progress-bar" style="width:${percent}%"></span>
      </div>
      <p class="shipping-progress-message">${message}</p>
    </div>
  `;
}