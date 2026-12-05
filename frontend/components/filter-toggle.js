/**
 * FilterToggle component — переключатель фильтра (например «Только избранное»).
 */
export function renderFilterToggle(opts = {}) {
  const {
    id,
    label = 'Избранное',
    icon = '♡',
    active = false,
  } = opts;

  return `
    <button
      class="filter-toggle${active ? ' filter-toggle--active' : ''}"
      id="${id}"
      type="button"
      aria-pressed="${active}"
    >
      ${icon} <span>${label}</span>
    </button>
  `;
}