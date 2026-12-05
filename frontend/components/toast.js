/**
 * Toast component — уведомления.
 */
export function renderToast(opts = {}) {
  const { message = '', type = 'info', id } = opts;

  return `
    <div class="toast toast--${type}" id="${id || ''}" role="alert" aria-live="polite">
      ${message}
    </div>
  `;
}

export function showToast(message, type = 'info', duration = 3500) {
  const region = document.getElementById('toastRegion');
  if (!region) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'alert');
  toast.textContent = message;
  region.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}