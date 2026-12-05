/**
 * SearchBox component — поле поиска с кнопкой очистки.
 */
export function renderSearchBox(opts = {}) {
  const {
    id,
    placeholder = 'Поиск по коллекции',
    value = '',
    onSearch,
    onClear,
  } = opts;

  return `
    <div class="search-box">
      <span class="search-icon">⌕</span>
      <input id="${id}" type="search" placeholder="${placeholder}" value="${value}" autocomplete="off" />
      <button class="clear-search" data-action="clear-search" aria-label="Очистить поиск">×</button>
    </div>
  `;
}

export function initSearchBox() {
  document.querySelectorAll('.search-box input').forEach((input) => {
    const clearBtn = input.parentElement.querySelector('.clear-search');
    input.addEventListener('input', () => {
      clearBtn.style.display = input.value ? 'block' : 'none';
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.style.display = 'none';
      input.focus();
    });
  });
}