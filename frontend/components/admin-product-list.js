/**
 * AdminProductList component — список товаров в админке.
 */
export function renderAdminProductList(opts = {}) {
  const { products = [] } = opts;

  const rowsHtml = products
    .map(
      (p) =>
        `<div class="admin-product-row">
          <img src="${p.image}" alt="${p.name}" />
          <div>
            <div class="admin-product-name">${p.name}</div>
            <div class="admin-product-meta">${p.category} · ${p.price} сом</div>
          </div>
          <div class="admin-product-actions">
            <button class="admin-product-edit" data-action="edit-product" data-id="${p.id}">✎</button>
            <button class="admin-product-delete" data-action="delete-product" data-id="${p.id}">×</button>
          </div>
        </div>`
    )
    .join('');

  return `<div class="admin-product-list">${rowsHtml}</div>`;
}