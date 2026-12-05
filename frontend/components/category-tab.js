/**
 * CategoryTab component — вкладка категории в каталоге.
 */
export function renderCategoryTab(opts = {}) {
  const { id, label, active = false } = opts;

  return `
    <button
      class="category-tab${active ? ' category-tab--active' : ''}"
      data-category="${id}"
      type="button"
    >
      ${label}
    </button>
  `;
}

export function renderCategoryTabs(categories = [], activeId = 'all') {
  return categories
    .map((cat) => renderCategoryTab({ id: cat.id, label: cat.label, active: cat.id === activeId }))
    .join('');
}