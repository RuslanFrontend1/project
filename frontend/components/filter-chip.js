/**
 * FilterChip component — активный фильтр в виде чипа с кнопкой удаления.
 */
export function renderFilterChip(opts = {}) {
  const { label, key, onRemove } = opts;

  return `
    <button class="filter-chip" data-filter="${key}" type="button">
      <span>${label}</span>
      <span aria-hidden="true">×</span>
    </button>
  `;
}

export function renderFilterChips(filters = []) {
  return filters.map((f) => renderFilterChip(f)).join('');
}