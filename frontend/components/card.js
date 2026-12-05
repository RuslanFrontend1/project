/**
 * Card component — универсальная карточка.
 */
export function renderCard(opts = {}) {
  const { children = '', className = '', padded = true } = opts;

  return `
    <div class="card${padded ? ' card--padded' : ''}${className ? ' ' + className : ''}">
      ${children}
    </div>
  `;
}