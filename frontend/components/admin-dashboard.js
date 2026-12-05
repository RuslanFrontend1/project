/**
 * AdminDashboard component — главная страница админки со статистикой.
 */
export function renderAdminDashboard(opts = {}) {
  const { productsCount = 0, ordersCount = 0, revenue = 0 } = opts;

  return `
    <section class="admin-section active" id="sec-dashboard">
      <div class="admin-stats-grid">
        <div class="admin-stat-card">
          <span class="stat-label">Товаров в каталоге</span>
          <strong class="stat-value">${productsCount}</strong>
        </div>
        <div class="admin-stat-card">
          <span class="stat-label">Заказов</span>
          <strong class="stat-value">${ordersCount}</strong>
        </div>
        <div class="admin-stat-card">
          <span class="stat-label">Выручка</span>
          <strong class="stat-value">${revenue} сом</strong>
        </div>
      </div>
      <div class="admin-dashboard-grid">
        <div class="admin-card span-2">
          <div class="admin-card-title">Динамика заказов <span>последние 10</span></div>
          <div class="admin-chart-wrap" id="adminChart"></div>
        </div>
        <div class="admin-card">
          <div class="admin-card-title">Последние заказы</div>
          <div class="admin-table-wrap">
            <table>
              <thead><tr><th>№</th><th>Покупатель</th><th>Сумма</th><th>Статус</th></tr></thead>
              <tbody id="adminRecentOrders"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderAdminStatCard(label, value) {
  return `
    <div class="admin-stat-card">
      <span class="stat-label">${label}</span>
      <strong class="stat-value">${value}</strong>
    </div>
  `;
}