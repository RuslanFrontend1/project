/**
 * IconButton component — кнопка только с иконкой.
 */
export function renderIconButton(opts = {}) {
  const {
    label = 'Кнопка',
    icon = '✦',
    id,
    active = false,
    disabled = false,
  } = opts;

  return `
    <button
      class="icon-button${active ? ' icon-button--active' : ''}${disabled ? ' disabled' : ''}"
      id="${id || ''}"
      aria-label="${label}"
      aria-pressed="${active}"
      ${disabled ? 'disabled' : ''}
      type="button"
    >
      <span class="icon-button__icon">${icon}</span>
    </button>
  `;
}

export function initIconButton() {
  document.querySelectorAll('.icon-button:not([data-init])').forEach((btn) => {
    btn.dataset.init = 'true';
    btn.addEventListener('click', (e) => {
      if (btn.disabled) return;
      btn.classList.toggle('icon-button--active');
    });
  });
}