/**
 * Button component — базовая кнопка с вариантами стилей.
 * @param {Object} opts
 * @param {string} opts.text — текст кнопки
 * @param {string} [opts.variant='primary'] — primary | gold | outline | text | danger
 * @param {string} [opts.size='md'] — sm | md | lg
 * @param {boolean} [opts.full=false] — растянуть на всю ширину
 * @param {boolean} [opts.disabled=false]
 * @param {string} [opts.icon] — иконка справа (например '↗')
 * @param {string} [opts.id] — id элемента
 * @param {Function} [opts.onClick] — обработчик клика
 * @returns {string} HTML строки компонента
 */
export function renderButton(opts = {}) {
  const {
    text = 'Кнопка',
    variant = 'primary',
    size = 'md',
    full = false,
    disabled = false,
    icon,
    id,
    onClick,
  } = opts;

  const disabledAttr = disabled ? 'disabled' : '';
  const onclickAttr = onClick ? `data-onclick` : '';
  const iconHtml = icon ? `<span class="btn-icon">${icon}</span>` : '';

  return `
    <button
      class="btn btn--${variant} btn--${size}${full ? ' btn--full' : ''}"
      id="${id || ''}"
      ${disabledAttr}
      ${onclickAttr}
      type="button"
    >
      <span class="btn-text">${text}</span>
      ${iconHtml}
    </button>
  `;
}

export function initButton() {
  document.querySelectorAll('[data-onclick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const handlerName = btn.dataset.onclickHandler;
      if (handlerName && window[handlerName]) {
        window[handlerName](btn);
      }
    });
  });
}