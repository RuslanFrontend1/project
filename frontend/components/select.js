/**
 * Select component — выпадающий список.
 */
export function renderSelect(opts = {}) {
  const {
    id,
    name,
    label,
    options = [],
    value = '',
    required = false,
    disabled = false,
  } = opts;

  const optionsHtml = options
    .map(
      (opt) =>
        `<option value="${opt.value}" ${opt.value === value ? 'selected' : ''}${
          opt.disabled ? ' disabled' : ''
        }>${opt.text}</option>`
    )
    .join('');

  return `
    <div class="select-group">
      ${label ? `<label class="select-label" for="${id}">${label}</label>` : ''}
      <select id="${id}" name="${name || id}" ${required ? 'required' : ''} ${
    disabled ? 'disabled' : ''
  } class="select">
        ${optionsHtml}
      </select>
    </div>
  `;
}

export function initSelect() {
  document.querySelectorAll('.select').forEach((select) => {
    select.addEventListener('change', () => {
      select.classList.add('select--touched');
    });
  });
}