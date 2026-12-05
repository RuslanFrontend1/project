/**
 * AdminOrderTable component — таблица заказов в админке.
 */
export function renderAdminOrderTable(opts = {}) {
  const { orders = [] } = opts;

  const rowsHtml = orders
    .map(
      (o) =>
        `<tr>
          <td>#${o.order_number || o.id}</td>
          <td>${o.customer}</td>
          <td>${o.phone}</td>
          <td>${o.delivery}</td>
          <td>${o.payment}</td>
          <td>${o.total} сом</td>
          <td><select class="admin-status-select" data-order-id="${o.id}"><option ${o.status === 'new' ? 'selected' : ''}>Новый</option><option ${o.status === 'processing' ? 'selected' : ''}>В обработке</option><option ${o.status === 'completed' ? 'selected' : ''}>Завершён</option><option ${o.status === 'cancelled' ? 'selected' : ''}>Отменён</option></select></td>
          <td>${o.created_at}</td>
        </tr>`
    )
    .join('');

  return `
    <div class="admin-card">
      <div class="admin-card-title">Все заказы <span id="adminOrdersCount">${orders.length}</span></div>
      <div class="admin-table-wrap">
        <table>
          <thead>
            <tr><th>Заказ</th><th>Покупатель</th><th>Телефон</th><th>Доставка</th><th>Оплата</th><th>Итого</th><th>Статус</th><th>Дата</th></tr>
          </thead>
          <tbody id="adminOrdersTable">${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderAdminOrderRow(order) {
  return `
    <tr>
      <td>#${order.order_number}</td>
      <td>${order.customer}</td>
      <td>${order.phone}</td>
      <td>${order.total} сом</td>
      <td>${order.status}</td>
      <td>${order.created_at}</td>
    </tr>
  `;
}