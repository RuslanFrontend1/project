/**
 * Badge component — piccola метка/бейдж.
 */
export function renderBadge(opts = {}) {
  const {
    text = '',
    variant = 'default', // default | new | sale | out-of-stock
    size = 'sm',
  } = opts;

  return `
    <span class="badge badge--${variant} badge--${size}">${text}</span>
  `;
}