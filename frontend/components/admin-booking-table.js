/**
 * AdminBookingTable component — таблица записей в ателье.
 */
export function renderAdminBookingTable(opts = {}) {
  const { bookings = [] } = opts;

  const rowsHtml = bookings
    .map(
      (b) =>
        `<tr>
          <td>${b.name}</td>
          <td>${b.phone}</td>
          <td>${b.visit_date}</td>
          <td>${b.visit_time}</td>
        </tr>`
    )
    .join('');

  return `
    <div class="admin-card">
      <div class="admin-card-title">Записи в ателье <span id="adminBookingsCount">${bookings.length}</span></div>
      <div class="admin-table-wrap">
        <table>
          <thead><tr><th>Имя</th><th>Телефон</th><th>Дата</th><th>Время</th></tr></thead>
          <tbody id="adminBookingsTable">${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}