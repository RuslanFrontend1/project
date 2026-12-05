/**
 * SortControl component — селектор сортировки.
 */
export function renderSortControl(opts = {}) {
  const {
    id,
    label = 'Сортировка',
    options = [
      { value: 'newest', text: 'Сначала новинки' },
      { value: 'price-low', text: 'Дешевле' },
      { value: 'price-high', text: 'Дороже' },
      { value: 'popular', text: 'Популярные' },
    ],
    value = 'newest',
  } = opts;

  const optionsHtml = options
    .map((opt) => `<option value="${opt.value}" ${opt.value === value ? 'selected' : ''}>${opt.text}</option>`)
    .join('');

  return `
    <div class="sort-control">
      <span class="sort-label">${label}</span>
      <select id="${id}" class="sort-select">${optionsHtml}</select>
    </div>
  `;
}