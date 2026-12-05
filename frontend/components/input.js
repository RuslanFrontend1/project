/**
 * Input component — поле ввода с label.
 */
export function renderInput(opts = {}) {
  const {
    id,
    name,
    label,
    type = 'text',
    placeholder = '',
    value = '',
    required = false,
    disabled = false,
    error = '',
    helper = '',
  } = opts;

  return `
    <div class="input-group${error ? ' input-group--error' : ''}">
      ${label ? `<label class="input-label" for="${id}">${label}</label>` : ''}
      <input
        id="${id}"
        name="${name || id}"
        type="${type}"
        placeholder="${placeholder}"
        value="${value}"
        ${required ? 'required' : ''}
        ${disabled ? 'disabled' : ''}
        class="input${error ? ' input--error' : ''}"
      />
      ${error ? `<span class="input-error">${error}</span>` : ''}
      ${helper ? `<span class="input-helper">${helper}</span>` : ''}
    </div>
  `;
}

export function initInput() {
  document.querySelectorAll('.input-group input').forEach((input) => {
    input.addEventListener('invalid', (e) => {
      e.target.parentElement.classList.add('input-group--error');
    });
    input.addEventListener('input', () => {
      e.target.parentElement.classList.remove('input-group--error');
    });
  });
}